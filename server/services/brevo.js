import axios from 'axios';
import { createLogger } from '../utils/logger.js';
import { formatToolResultsForEmail } from './swarmToolExecutor.js';

const logger = createLogger('BrevoService');

const getBrevoClient = () => {
  const apiKey = process.env.BREVO_API_KEY;
  if (!apiKey) {
    logger.warn('Brevo API key not configured');
    return null;
  }
  return axios.create({
    baseURL: 'https://api.brevo.com/v3',
    headers: {
      'api-key': apiKey,
      'Content-Type': 'application/json',
      'Accept': 'application/json',
    },
  });
};

const getSender = () => ({
  email: process.env.BREVO_SENDER_EMAIL || 'legacy@heir.es',
  name: process.env.BREVO_SENDER_NAME || 'HEIR Legacy',
});

const getSwarmSender = (agentName) => ({
  email: process.env.BREVO_SWARM_SENDER_EMAIL || 'advisors@heir.es',
  name: agentName || process.env.BREVO_SWARM_SENDER_NAME || 'HEIR Advisor',
});

export async function sendBrevoTemplate({ toEmail, toName, templateId, params }) {
  const client = getBrevoClient();
  if (!client) {
    return { success: false, error: 'Brevo not configured' };
  }
  try {
    const response = await client.post('/smtp/email', {
      sender: getSender(),
      to: [{ email: toEmail, name: toName || undefined }],
      templateId,
      params,
    });
    return { success: true, messageId: response.data?.messageId || null };
  } catch (error) {
    logger.error('Brevo send failed', { error: error.message, toEmail, templateId });
    return { success: false, error: error.message };
  }
}

/**
 * Send a swarm agent response via email
 */
export async function sendSwarmResponse({ 
  toEmail, 
  toName, 
  agentName,
  responseContent, 
  calculatorResults,
  checkoutUrl,
  subject = 'Your HEIR Advisor Response'
}) {
  const client = getBrevoClient();
  if (!client) {
    logger.warn('Brevo not configured, skipping swarm response email');
    return { success: false, error: 'Brevo not configured' };
  }

  // Check if we have a template ID configured
  const templateId = process.env.BREVO_SWARM_RESPONSE_TEMPLATE_ID;
  
  if (templateId) {
    // Use template
    return sendBrevoTemplate({
      toEmail,
      toName,
      templateId: parseInt(templateId),
      params: {
        recipientName: toName || toEmail.split('@')[0],
        agentName: formatAgentName(agentName),
        responseContent: formatResponseContent(responseContent),
        calculatorResults: calculatorResults ? formatToolResultsForEmail(calculatorResults) : '',
        checkoutUrl: checkoutUrl || '',
        hasCheckout: !!checkoutUrl,
        subject
      }
    });
  }

  // Fallback to direct HTML email
  try {
    const htmlContent = buildSwarmResponseHtml({
      recipientName: toName || toEmail.split('@')[0],
      agentName: formatAgentName(agentName),
      responseContent,
      calculatorResults,
      checkoutUrl
    });

    const response = await client.post('/smtp/email', {
      sender: getSwarmSender(formatAgentName(agentName)),
      to: [{ email: toEmail, name: toName || undefined }],
      subject,
      htmlContent,
      textContent: stripHtml(responseContent)
    });

    logger.info('Swarm response email sent', { toEmail, agentName, messageId: response.data?.messageId });
    return { success: true, messageId: response.data?.messageId || null };
  } catch (error) {
    logger.error('Swarm response email failed', { error: error.message, toEmail });
    return { success: false, error: error.message };
  }
}

/**
 * Send a proposal email with pricing and checkout link
 */
export async function sendProposal({
  toEmail,
  lead,
  plan,
  pricing,
  checkoutUrl
}) {
  const client = getBrevoClient();
  if (!client) {
    logger.warn('Brevo not configured, skipping proposal email');
    return { success: false, error: 'Brevo not configured' };
  }

  const templateId = process.env.BREVO_SWARM_PROPOSAL_TEMPLATE_ID;
  
  if (templateId) {
    return sendBrevoTemplate({
      toEmail,
      toName: lead?.name,
      templateId: parseInt(templateId),
      params: {
        recipientName: lead?.name || toEmail.split('@')[0],
        planName: pricing?.name || plan,
        planPrice: pricing?.price || '',
        planFeatures: pricing?.summary || '',
        checkoutUrl: checkoutUrl || `https://heir.es/pricing?lead=${lead?._id}`,
        urgency: lead?.urgency || 'normal'
      }
    });
  }

  // Fallback to direct HTML email
  try {
    const htmlContent = buildProposalHtml({
      recipientName: lead?.name || toEmail.split('@')[0],
      planName: pricing?.name || plan,
      planPrice: pricing?.price || '',
      planFeatures: pricing?.summary || '',
      checkoutUrl: checkoutUrl || `https://heir.es/pricing?lead=${lead?._id}`
    });

    const response = await client.post('/smtp/email', {
      sender: getSwarmSender('HEIR Advisor'),
      to: [{ email: toEmail, name: lead?.name || undefined }],
      subject: 'Your Personalized HEIR Plan',
      htmlContent,
      textContent: `Your personalized plan: ${pricing?.name || plan} - ${pricing?.price || ''}. Visit ${checkoutUrl || 'https://heir.es/pricing'} to get started.`
    });

    logger.info('Proposal email sent', { toEmail, plan, messageId: response.data?.messageId });
    return { success: true, messageId: response.data?.messageId || null };
  } catch (error) {
    logger.error('Proposal email failed', { error: error.message, toEmail });
    return { success: false, error: error.message };
  }
}

/**
 * Send a follow-up email (for sequences)
 */
export async function sendFollowUp({
  toEmail,
  toName,
  type,
  subject,
  content,
  ctaUrl,
  ctaText
}) {
  const client = getBrevoClient();
  if (!client) {
    logger.warn('Brevo not configured, skipping follow-up email');
    return { success: false, error: 'Brevo not configured' };
  }

  const templateId = process.env.BREVO_SWARM_FOLLOWUP_TEMPLATE_ID;
  
  if (templateId) {
    return sendBrevoTemplate({
      toEmail,
      toName,
      templateId: parseInt(templateId),
      params: {
        recipientName: toName || toEmail.split('@')[0],
        subject,
        content: formatResponseContent(content),
        ctaUrl: ctaUrl || '',
        ctaText: ctaText || 'Learn More',
        hasCta: !!ctaUrl,
        followUpType: type
      }
    });
  }

  // Fallback to direct HTML email
  try {
    const htmlContent = buildFollowUpHtml({
      recipientName: toName || toEmail.split('@')[0],
      content,
      ctaUrl,
      ctaText
    });

    const response = await client.post('/smtp/email', {
      sender: getSwarmSender('HEIR Advisor'),
      to: [{ email: toEmail, name: toName || undefined }],
      subject,
      htmlContent,
      textContent: content
    });

    logger.info('Follow-up email sent', { toEmail, type, messageId: response.data?.messageId });
    return { success: true, messageId: response.data?.messageId || null };
  } catch (error) {
    logger.error('Follow-up email failed', { error: error.message, toEmail, type });
    return { success: false, error: error.message };
  }
}

/**
 * Format agent name for display
 */
function formatAgentName(agentId) {
  if (!agentId) return 'HEIR Advisor';
  
  const displayNames = {
    lead_wealth_advisor: 'Lead Wealth Advisor',
    estate_attorney: 'Estate Planning Attorney',
    tax_specialist: 'Tax Specialist',
    islamic_scholar: 'Islamic Finance Scholar',
    jewish_scholar: 'Jewish Law Scholar',
    hindu_advisor: 'Hindu Law Advisor',
    christian_advisor: 'Christian Stewardship Advisor',
    digital_assets_specialist: 'Digital Assets Specialist',
    trust_officer: 'Trust Officer',
    lead_accounting_advisor: 'Lead Accounting Advisor',
  };
  
  return displayNames[agentId] || agentId.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
}

/**
 * Format response content (convert markdown-like formatting to HTML)
 */
function formatResponseContent(content) {
  if (!content) return '';
  
  return content
    // Convert line breaks
    .replace(/\n\n/g, '</p><p>')
    .replace(/\n/g, '<br>')
    // Bold
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    // Lists
    .replace(/^- (.*?)$/gm, '<li>$1</li>')
    .replace(/(<li>.*<\/li>)/gs, '<ul>$1</ul>')
    // Wrap in paragraphs
    .replace(/^(.+)$/gm, (match) => {
      if (match.startsWith('<')) return match;
      return `<p>${match}</p>`;
    });
}

/**
 * Strip HTML for plain text
 */
function stripHtml(html) {
  if (!html) return '';
  return html.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
}

/**
 * Build HTML for swarm response email
 */
function buildSwarmResponseHtml({ recipientName, agentName, responseContent, calculatorResults, checkoutUrl }) {
  const toolResultsHtml = calculatorResults ? formatToolResultsForEmail(calculatorResults) : '';
  
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; line-height: 1.6; color: #1f2937; margin: 0; padding: 0; background: #f3f4f6; }
    .container { max-width: 600px; margin: 0 auto; background: white; }
    .header { background: linear-gradient(135deg, #4F46E5 0%, #7C3AED 100%); color: white; padding: 30px; text-align: center; }
    .header h1 { margin: 0; font-size: 24px; }
    .header p { margin: 10px 0 0; opacity: 0.9; }
    .content { padding: 30px; }
    .content p { margin: 0 0 15px; }
    .signature { margin-top: 30px; padding-top: 20px; border-top: 1px solid #e5e7eb; }
    .signature strong { color: #4F46E5; }
    .cta-button { display: inline-block; padding: 14px 28px; background: #4F46E5; color: white; text-decoration: none; border-radius: 8px; font-weight: 600; margin: 20px 0; }
    .footer { background: #f9fafb; padding: 20px 30px; text-align: center; font-size: 12px; color: #6b7280; }
    .footer a { color: #4F46E5; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>HEIR</h1>
      <p>Your Estate Planning Partner</p>
    </div>
    <div class="content">
      <p>Hi ${recipientName},</p>
      
      <div style="white-space: pre-wrap;">${formatResponseContent(responseContent)}</div>
      
      ${toolResultsHtml}
      
      ${checkoutUrl ? `
      <center>
        <a href="${checkoutUrl}" class="cta-button">Get Started Now</a>
      </center>
      ` : ''}
      
      <div class="signature">
        <p>Best regards,</p>
        <p><strong>${agentName}</strong><br>HEIR Advisor Team</p>
      </div>
    </div>
    <div class="footer">
      <p>© ${new Date().getFullYear()} HEIR. All rights reserved.</p>
      <p><a href="https://heir.es">heir.es</a> | <a href="https://heir.es/privacy">Privacy</a></p>
    </div>
  </div>
</body>
</html>`;
}

/**
 * Build HTML for proposal email
 */
function buildProposalHtml({ recipientName, planName, planPrice, planFeatures, checkoutUrl }) {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; line-height: 1.6; color: #1f2937; margin: 0; padding: 0; background: #f3f4f6; }
    .container { max-width: 600px; margin: 0 auto; background: white; }
    .header { background: linear-gradient(135deg, #4F46E5 0%, #7C3AED 100%); color: white; padding: 30px; text-align: center; }
    .content { padding: 30px; }
    .plan-card { background: #f9fafb; border: 2px solid #4F46E5; border-radius: 12px; padding: 25px; margin: 20px 0; text-align: center; }
    .plan-name { font-size: 24px; font-weight: bold; color: #4F46E5; margin: 0; }
    .plan-price { font-size: 36px; font-weight: bold; color: #1f2937; margin: 10px 0; }
    .plan-features { color: #6b7280; }
    .cta-button { display: inline-block; padding: 16px 32px; background: #4F46E5; color: white; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 18px; margin: 20px 0; }
    .footer { background: #f9fafb; padding: 20px 30px; text-align: center; font-size: 12px; color: #6b7280; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>Your Personalized HEIR Plan</h1>
    </div>
    <div class="content">
      <p>Hi ${recipientName},</p>
      <p>Based on your estate planning needs, I've prepared a personalized recommendation for you:</p>
      
      <div class="plan-card">
        <p class="plan-name">${planName} Plan</p>
        <p class="plan-price">${planPrice}</p>
        <p class="plan-features">${planFeatures}</p>
      </div>
      
      <center>
        <a href="${checkoutUrl}" class="cta-button">Get Started</a>
      </center>
      
      <p style="margin-top: 30px;">Have questions? Simply reply to this email and I'll be happy to help.</p>
      
      <p>Best regards,<br><strong>Your HEIR Advisor</strong></p>
    </div>
    <div class="footer">
      <p>© ${new Date().getFullYear()} HEIR. All rights reserved.</p>
    </div>
  </div>
</body>
</html>`;
}

/**
 * Build HTML for follow-up email
 */
function buildFollowUpHtml({ recipientName, content, ctaUrl, ctaText }) {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; line-height: 1.6; color: #1f2937; margin: 0; padding: 0; background: #f3f4f6; }
    .container { max-width: 600px; margin: 0 auto; background: white; }
    .header { background: linear-gradient(135deg, #4F46E5 0%, #7C3AED 100%); color: white; padding: 20px 30px; }
    .content { padding: 30px; }
    .cta-button { display: inline-block; padding: 14px 28px; background: #4F46E5; color: white; text-decoration: none; border-radius: 8px; font-weight: 600; margin: 20px 0; }
    .footer { background: #f9fafb; padding: 20px 30px; text-align: center; font-size: 12px; color: #6b7280; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h2 style="margin: 0;">HEIR</h2>
    </div>
    <div class="content">
      <div style="white-space: pre-wrap;">${formatResponseContent(content)}</div>
      
      ${ctaUrl ? `
      <center>
        <a href="${ctaUrl}" class="cta-button">${ctaText || 'Learn More'}</a>
      </center>
      ` : ''}
    </div>
    <div class="footer">
      <p>© ${new Date().getFullYear()} HEIR. All rights reserved.</p>
    </div>
  </div>
</body>
</html>`;
}

/**
 * Send referral program reminder to inactive users
 */
export async function sendReferralReminder({
  toEmail,
  toName,
  username,
  referralCode,
  currentPoints,
  daysInactive
}) {
  const client = getBrevoClient();
  if (!client) {
    logger.warn('Brevo not configured, skipping referral reminder');
    return { success: false, error: 'Brevo not configured' };
  }

  const templateId = process.env.BREVO_REFERRAL_REMINDER_TEMPLATE_ID;
  
  if (templateId) {
    return sendBrevoTemplate({
      toEmail,
      toName,
      templateId: parseInt(templateId),
      params: {
        recipientName: toName || username || toEmail.split('@')[0],
        username: username || toEmail.split('@')[0],
        referralCode: referralCode || username,
        referralLink: `https://heir.es/?ref=${referralCode || username}`,
        currentPoints: currentPoints || 0,
        daysInactive: daysInactive || 3
      }
    });
  }

  // Fallback to direct HTML email
  try {
    const htmlContent = buildReferralReminderHtml({
      recipientName: toName || username || toEmail.split('@')[0],
      username: username || toEmail.split('@')[0],
      referralCode: referralCode || username,
      currentPoints: currentPoints || 0,
      daysInactive: daysInactive || 3
    });

    const response = await client.post('/smtp/email', {
      sender: getSender(),
      to: [{ email: toEmail, name: toName || undefined }],
      subject: '🎁 Don\'t forget: Earn rewards with your HEIR referral link!',
      htmlContent,
      textContent: `Hey ${toName || username || 'there'}! It's been a few days since you visited HEIR. Don't miss out on earning points! Share your referral link: https://heir.es/?ref=${referralCode || username}`
    });

    logger.info('Referral reminder sent', { toEmail, username, messageId: response.data?.messageId });
    return { success: true, messageId: response.data?.messageId || null };
  } catch (error) {
    logger.error('Referral reminder failed', { error: error.message, toEmail });
    return { success: false, error: error.message };
  }
}

/**
 * Build HTML for referral reminder email
 */
function buildReferralReminderHtml({ recipientName, username, referralCode, currentPoints, daysInactive }) {
  const referralLink = `https://heir.es/?ref=${referralCode || username}`;
  
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; line-height: 1.6; color: #1f2937; margin: 0; padding: 0; background: #f3f4f6; }
    .container { max-width: 600px; margin: 0 auto; background: white; }
    .header { background: linear-gradient(135deg, #4F46E5 0%, #7C3AED 100%); color: white; padding: 30px; text-align: center; }
    .header h1 { margin: 0; font-size: 24px; }
    .content { padding: 30px; }
    .stats-card { background: linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%); border-radius: 12px; padding: 20px; margin: 20px 0; text-align: center; }
    .points { font-size: 48px; font-weight: bold; color: #4F46E5; }
    .points-label { color: #6b7280; font-size: 14px; }
    .referral-box { background: #f9fafb; border: 2px dashed #4F46E5; border-radius: 12px; padding: 20px; margin: 20px 0; text-align: center; }
    .referral-link { font-family: monospace; background: white; padding: 10px 15px; border-radius: 6px; display: inline-block; margin: 10px 0; word-break: break-all; color: #4F46E5; font-weight: 600; }
    .cta-button { display: inline-block; padding: 16px 32px; background: #4F46E5; color: white; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 16px; margin: 20px 0; }
    .benefits { text-align: left; margin: 20px 0; }
    .benefit { display: flex; align-items: center; margin: 10px 0; }
    .benefit-icon { font-size: 20px; margin-right: 10px; }
    .footer { background: #f9fafb; padding: 20px 30px; text-align: center; font-size: 12px; color: #6b7280; }
    .footer a { color: #4F46E5; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>🎁 Your Rewards Are Waiting!</h1>
    </div>
    <div class="content">
      <p>Hey ${recipientName}!</p>
      
      <p>We noticed you haven't visited in ${daysInactive} days. While you were away, your referral link has been patiently waiting to earn you rewards!</p>
      
      <div class="stats-card">
        <div class="points">${currentPoints}</div>
        <div class="points-label">Your Current Points</div>
      </div>
      
      <div class="referral-box">
        <p style="margin: 0 0 10px; font-weight: 600;">Your Personal Referral Link:</p>
        <div class="referral-link">${referralLink}</div>
        <p style="margin: 10px 0 0; color: #6b7280; font-size: 14px;">Share this link and earn <strong>100 points</strong> for each friend who signs up!</p>
      </div>
      
      <div class="benefits">
        <p style="font-weight: 600; margin-bottom: 15px;">Why refer friends to HEIR?</p>
        <div class="benefit">
          <span class="benefit-icon">💰</span>
          <span><strong>100 points</strong> per successful referral</span>
        </div>
        <div class="benefit">
          <span class="benefit-icon">🎯</span>
          <span>Climb the leaderboard and unlock exclusive rewards</span>
        </div>
        <div class="benefit">
          <span class="benefit-icon">🚀</span>
          <span>Early access to premium features</span>
        </div>
        <div class="benefit">
          <span class="benefit-icon">🤝</span>
          <span>Help friends protect their digital legacy</span>
        </div>
      </div>
      
      <center>
        <a href="${referralLink}" class="cta-button">Share Your Link Now</a>
      </center>
      
      <p style="margin-top: 30px; color: #6b7280; font-size: 14px;">
        Pro tip: Share your link on social media, with family, or in your group chats. The more people you invite, the more rewards you earn!
      </p>
    </div>
    <div class="footer">
      <p>© ${new Date().getFullYear()} HEIR. All rights reserved.</p>
      <p><a href="https://heir.es">heir.es</a> | <a href="https://heir.es/privacy">Privacy</a></p>
      <p style="margin-top: 10px; color: #9ca3af; font-size: 11px;">
        You're receiving this because you signed up for HEIR. 
        <a href="https://heir.es/unsubscribe?email=${encodeURIComponent(referralCode)}" style="color: #9ca3af;">Unsubscribe</a>
      </p>
    </div>
  </div>
</body>
</html>`;
}

/**
 * Send a custom HTML email via Brevo
 * Used by notification system for check-in reminders
 */
export async function sendCustomEmail({
  toEmail,
  toName,
  subject,
  htmlContent,
  textContent,
  senderEmail,
  senderName
}) {
  const client = getBrevoClient();
  if (!client) {
    logger.warn('Brevo not configured, skipping custom email');
    return { success: false, error: 'Brevo not configured' };
  }

  try {
    const sender = senderEmail ? { email: senderEmail, name: senderName || senderEmail } : getSender();

    const response = await client.post('/smtp/email', {
      sender,
      to: [{ email: toEmail, name: toName || undefined }],
      subject,
      htmlContent,
      textContent: textContent || subject
    });

    logger.info('Custom email sent', { toEmail, subject, messageId: response.data?.messageId });
    return { success: true, messageId: response.data?.messageId || null };
  } catch (error) {
    logger.error('Custom email failed', { error: error.message, toEmail, subject });
    return { success: false, error: error.message };
  }
}

export default {
  sendBrevoTemplate,
  sendSwarmResponse,
  sendProposal,
  sendFollowUp,
  sendReferralReminder,
  sendCustomEmail,
};
