import Stripe from 'stripe';
import { createLogger } from '../utils/logger.js';
import ProfessionalProfile from '../models/ProfessionalProfile.js';
import Commission from '../models/Commission.js';

const logger = createLogger('StripeConnect');
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

/**
 * Create or retrieve Stripe Connect account for a professional
 * @param {Object} professionalData - Professional profile data
 * @param {string} userId - User ID
 * @returns {Promise<Object>} Stripe account object
 */
export async function createConnectAccount(professionalData, userId) {
  try {
    const account = await stripe.accounts.create({
      type: 'express',
      country: 'US',
      email: professionalData.email,
      capabilities: {
        card_payments: { requested: true },
        transfers: { requested: true }
      },
      business_type: 'individual',
      individual: {
        first_name: professionalData.firstName,
        last_name: professionalData.lastName,
        email: professionalData.email,
        phone: professionalData.phone,
        address: professionalData.address ? {
          line1: professionalData.address.street,
          city: professionalData.address.city,
          state: professionalData.address.state,
          postal_code: professionalData.address.zipCode,
          country: 'US'
        } : undefined
      },
      business_profile: {
        name: `${professionalData.firstName} ${professionalData.lastName}`,
        product_description: 'Legal and estate planning services',
        support_email: professionalData.email,
        url: professionalData.website
      },
      metadata: {
        userId: userId,
        professionalType: professionalData.professionalType,
        platform: 'heir-professional'
      }
    });

    logger.info('Stripe Connect account created', { 
      accountId: account.id, 
      userId,
      email: professionalData.email 
    });

    return account;
  } catch (error) {
    logger.error('Failed to create Stripe Connect account', { 
      error: error.message, 
      userId,
      email: professionalData.email 
    });
    throw error;
  }
}

/**
 * Create account link for onboarding
 * @param {string} accountId - Stripe Connect account ID
 * @param {string} refreshUrl - URL to redirect if refresh is needed
 * @param {string} returnUrl - URL to redirect after completion
 * @returns {Promise<Object>} Account link object
 */
export async function createAccountLink(accountId, refreshUrl, returnUrl) {
  try {
    const accountLink = await stripe.accountLinks.create({
      account: accountId,
      refresh_url: refreshUrl,
      return_url: returnUrl,
      type: 'account_onboarding'
    });

    logger.info('Account link created', { accountId });
    return accountLink;
  } catch (error) {
    logger.error('Failed to create account link', { error: error.message, accountId });
    throw error;
  }
}

/**
 * Get Stripe Connect account status
 * @param {string} accountId - Stripe Connect account ID
 * @returns {Promise<Object>} Account status and capabilities
 */
export async function getAccountStatus(accountId) {
  try {
    const account = await stripe.accounts.retrieve(accountId);
    
    return {
      id: account.id,
      charges_enabled: account.charges_enabled,
      payouts_enabled: account.payouts_enabled,
      details_submitted: account.details_submitted,
      requirements: account.requirements,
      capabilities: account.capabilities,
      business_profile: account.business_profile,
      individual: account.individual ? {
        first_name: account.individual.first_name,
        last_name: account.individual.last_name,
        email: account.individual.email
      } : null
    };
  } catch (error) {
    logger.error('Failed to get account status', { error: error.message, accountId });
    throw error;
  }
}

/**
 * Create transfer to professional's Stripe Connect account
 * @param {Object} commission - Commission object
 * @returns {Promise<Object>} Transfer result
 */
export async function createTransfer(commission) {
  try {
    const professional = await ProfessionalProfile.findById(commission.professionalId);
    
    if (!professional?.financial.stripeConnectAccountId) {
      throw new Error('Professional does not have Stripe Connect account');
    }

    // Check if account can receive transfers
    const accountStatus = await getAccountStatus(professional.financial.stripeConnectAccountId);
    if (!accountStatus.charges_enabled || !accountStatus.payouts_enabled) {
      throw new Error('Stripe Connect account not ready for transfers');
    }

    const transfer = await stripe.transfers.create({
      amount: Math.round(commission.financial.netAmount * 100), // Convert to cents
      currency: 'usd',
      destination: professional.financial.stripeConnectAccountId,
      description: `Commission payment: ${commission.transaction.description}`,
      metadata: {
        commissionId: commission._id.toString(),
        professionalId: professional._id.toString(),
        type: 'commission_payout'
      }
    });

    // Update commission with transfer details
    commission.payment.stripeTransferId = transfer.id;
    commission.payment.processedAt = new Date();
    commission.status = 'processing';
    await commission.save();

    logger.info('Transfer created', { 
      transferId: transfer.id, 
      amount: commission.financial.netAmount,
      commissionId: commission._id 
    });

    return transfer;
  } catch (error) {
    logger.error('Failed to create transfer', { 
      error: error.message, 
      commissionId: commission._id 
    });
    throw error;
  }
}

/**
 * Process batch of commission payouts
 * @param {Array} commissionIds - Array of commission IDs to pay out
 * @returns {Promise<Object>} Batch processing results
 */
export async function processBatchPayouts(commissionIds) {
  const results = {
    successful: [],
    failed: [],
    total: commissionIds.length
  };

  for (const commissionId of commissionIds) {
    try {
      const commission = await Commission.findById(commissionId)
        .populate('professionalId');
      
      if (!commission) {
        results.failed.push({ commissionId, error: 'Commission not found' });
        continue;
      }

      if (commission.status !== 'approved') {
        results.failed.push({ commissionId, error: 'Commission not approved' });
        continue;
      }

      const transfer = await createTransfer(commission);
      results.successful.push({ 
        commissionId, 
        transferId: transfer.id,
        amount: commission.financial.netAmount
      });
      
    } catch (error) {
      results.failed.push({ commissionId, error: error.message });
      logger.error('Batch payout failed for commission', { commissionId, error: error.message });
    }
  }

  logger.info('Batch payout processed', { 
    total: results.total,
    successful: results.successful.length,
    failed: results.failed.length 
  });

  return results;
}

/**
 * Handle Stripe webhook events
 * @param {Object} event - Stripe webhook event
 * @returns {Promise<void>}
 */
export async function handleWebhookEvent(event) {
  const { type, id, data } = event;
  logger.info('Processing Stripe webhook', { type, id });

  const eventHandlers = {
    'account.updated': handleAccountUpdated,
    'transfer.created': handleTransferCreated,
    'transfer.paid': handleTransferPaid,
    'transfer.failed': handleTransferFailed,
    'payout.paid': handlePayoutPaid,
    'payout.failed': handlePayoutFailed
  };

  const handler = eventHandlers[type];
  if (!handler) {
    logger.debug('Unhandled webhook event type', { type });
    return;
  }

  try {
    await handler(data.object);
  } catch (error) {
    logger.error('Webhook processing failed', { error: error.message, type, id });
    throw error;
  }
}

// Webhook event handlers with improved error handling
const handleAccountUpdated = async (account) => {
  const professional = await ProfessionalProfile.findOne({
    'financial.stripeConnectAccountId': account.id
  });

  if (!professional) return;

  if (account.charges_enabled && account.payouts_enabled) {
    professional.status.lastActive = new Date();
    await professional.save();
    
    logger.info('Professional account status updated', { 
      professionalId: professional._id,
      accountId: account.id,
      chargesEnabled: account.charges_enabled,
      payoutsEnabled: account.payouts_enabled
    });
  }
};

// Commission update helper
const updateCommissionStatus = async (transferId, updates) => {
  const commission = await Commission.findOne({ 'payment.stripeTransferId': transferId });
  if (!commission) return null;
  
  Object.assign(commission, updates);
  await commission.save();
  return commission;
};

const handleTransferCreated = async (transfer) => {
  const commission = await updateCommissionStatus(transfer.id, { status: 'processing' });
  if (commission) {
    logger.info('Transfer created for commission', { 
      commissionId: commission._id,
      transferId: transfer.id 
    });
  }
};

const handleTransferPaid = async (transfer) => {
  const commission = await updateCommissionStatus(transfer.id, {
    status: 'paid',
    'payment.paidAt': new Date(),
    actualPayoutDate: new Date()
  });
  if (commission) {
    logger.info('Transfer paid for commission', { 
      commissionId: commission._id,
      transferId: transfer.id 
    });
  }
};

const handleTransferFailed = async (transfer) => {
  const commission = await updateCommissionStatus(transfer.id, {
    status: 'failed',
    'payment.failedAt': new Date(),
    'payment.failureReason': transfer.failure_message,
    $inc: { 'payment.retryCount': 1 }
  });
  if (commission) {
    logger.error('Transfer failed for commission', { 
      commissionId: commission._id,
      transferId: transfer.id,
      reason: transfer.failure_message 
    });
  }
};

const handlePayoutPaid = async (payout) => {
  logger.info('Payout completed', { 
    payoutId: payout.id,
    amount: payout.amount / 100,
    accountId: payout.destination 
  });
};

const handlePayoutFailed = async (payout) => {
  logger.error('Payout failed', { 
    payoutId: payout.id,
    amount: payout.amount / 100,
    reason: payout.failure_message,
    accountId: payout.destination 
  });
};

/**
 * Get professional's balance from Stripe Connect account
 * @param {string} accountId - Stripe Connect account ID
 * @returns {Promise<Object>} Balance information
 */
export async function getAccountBalance(accountId) {
  try {
    const balance = await stripe.balance.retrieve({
      stripeAccount: accountId
    });

    return {
      available: balance.available,
      pending: balance.pending,
      connect_reserved: balance.connect_reserved
    };
  } catch (error) {
    logger.error('Failed to get account balance', { error: error.message, accountId });
    throw error;
  }
}

export default {
  createConnectAccount,
  createAccountLink,
  getAccountStatus,
  createTransfer,
  processBatchPayouts,
  handleWebhookEvent,
  getAccountBalance
};