# Heir Protocol - Prepaid Credits System

A sustainable gas sponsorship model where users prepay for relayer services through a credit-based system.

## Overview

Instead of absorbing gas costs, users purchase credits that fund their smart contract interactions. This creates a sustainable business model while maintaining the seamless user experience.

## Value Proposition

### Traditional Estate Planning Costs
- **Basic Will**: $300-600 (one-time)
- **Living Trust**: $1,500-3,000 (setup)
- **Estate Attorney**: $200-400/hour
- **Annual Updates**: $500-1,000/year
- **Total First Year**: $2,000-5,000+

### Heir Protocol Pricing
- **Pay As You Go**: $0/month + ~$15/month usage
- **Basic Plan**: $49.99/month (covers 2 trusts)
- **Family Plan**: $149.99/month (covers typical family)
- **Estate Plan**: $1,999.99/month (complex estates)
- **Total First Year**: $0-24,000 (based on needs)

### Key Advantages
✅ **No Attorney Fees** - Self-service platform
✅ **Always Current** - Updates included in subscription
✅ **24/7 Access** - Manage anytime, anywhere
✅ **Gas Included** - No surprise blockchain fees
✅ **Immutable Record** - Blockchain-secured documents

## Business Models

### Trust-Based Pricing Model 🏛️
**Each trust represents one complete estate contract with beneficiaries**

Our pricing is based on the number of trusts (smart contracts) you need to manage, not individual transactions. Each trust includes:
- Unlimited timer resets for that trust
- Beneficiary management
- Gas sponsorship for essential operations
- Secure document storage

### Why Trust-Based Pricing?
- **Predictable Costs**: Fixed monthly/annual pricing per trust
- **Unlimited Usage**: No per-transaction fees for your active trusts
- **Scalable**: Add more trusts as your estate planning needs grow
- **Fair Value**: Price scales with actual estate complexity

## Recommended Implementation: Hybrid System

### Credit Types

#### 1. **Timer Credits** 
- **Purpose**: Standard timer resets via SMS/API
- **PAYG Price**: $4.99 per credit (no subscription)
- **Included**: 50-Unlimited/month based on plan
- **Covers**: Up to 0.005 ETH in gas costs
- **Validity**: 2 years from purchase (PAYG only)

#### 2. **Gas Credits**
- **Purpose**: Contract deployment, beneficiary changes, complex operations
- **Price**: Dynamic based on ETH price + 30% platform fee
- **Included**: $100-$5,000/month based on plan
- **Covers**: Exact gas cost + buffer
- **Validity**: Resets monthly with subscription

#### 3. **Trust Slots** 
- **Purpose**: Number of active estate contracts you can manage
- **PAYG**: 1 trust included
- **Basic**: 2 trusts included
- **Family**: 5 trusts included
- **Estate**: 20 trusts included
- **Additional**: $29.99/month per extra trust

### Subscription Tiers

| Plan | Monthly Price | Annual Price | Annual Savings | Trusts Included | Timer Credits/Month | Gas Credits/Month | Features |
|------|--------------|--------------|----------------|-----------------|-------------------|------------------|----------|
| **Pay As You Go** | $0 | $0 | - | 1 Trust | Pay per reset ($4.99) | Pay per transaction | Basic features, self-service |
| **Basic** | $49.99 | $537.49/year | Save $62.39 | 2 Trusts | 50 | $100 worth | Email support, document storage |
| **Family** | $149.99 | $1,612.49/year | Save $187.39 | 5 Trusts | 200 | $500 worth | Priority support, SMS notifications, family dashboard |
| **Estate** | $1,999.99 | $21,499.49/year | Save $2,499.39 | 20 Trusts | Unlimited | $5,000 worth | White-glove support, legal integrations, API access |

**Annual Discount**: Pay for 10.75 months, get 12 months (10.4% off monthly pricing)

### Plan Comparison

| Feature | PAYG | Basic | Family | Estate |
|---------|------|-------|--------|--------|
| Monthly Cost | $0 | $49.99 | $149.99 | $1,999.99 |
| Annual Cost | $0 | $537.49 | $1,612.49 | $21,499.49 |
| Number of Trusts | 1 | 2 | 5 | 20 |
| Timer Resets | $4.99 each | 50/month | 200/month | Unlimited |
| Gas Credits | Pay-as-needed | $100/month | $500/month | $5,000/month |
| Document Storage | 1GB | 10GB | 50GB | Unlimited |
| Beneficiaries | 3 | 10 | 25 | Unlimited |
| SMS Notifications | ❌ | ✅ | ✅ | ✅ |
| Email Support | ❌ | ✅ | Priority | White-glove |
| Legal Templates | Basic | Standard | Premium | Custom |
| API Access | ❌ | ❌ | Limited | Full |
| Family Dashboard | ❌ | ❌ | ✅ | ✅ |
| Estate Reports | ❌ | Monthly | Weekly | Real-time |
| Audit Trail | 30 days | 1 year | 5 years | Forever |

## Technical Architecture

### Database Schema

#### Credits Table
```javascript
{
  _id: ObjectId,
  userId: ObjectId, // Reference to User
  creditType: String, // 'timer', 'gas', 'premium'
  balance: Number, // Remaining credits
  totalPurchased: Number, // Lifetime credits bought
  totalUsed: Number, // Lifetime credits spent
  expiresAt: Date, // Credit expiration
  createdAt: Date,
  updatedAt: Date
}
```

#### Credit Transactions
```javascript
{
  _id: ObjectId,
  userId: ObjectId,
  type: String, // 'purchase', 'usage', 'refund', 'transfer'
  creditType: String,
  amount: Number, // Credits added/removed
  pricePerCredit: Number, // USD price at time of purchase
  totalUSD: Number, // Total USD value
  relayerTxId: String, // Link to actual gas transaction
  paymentIntentId: String, // Stripe payment ID
  description: String,
  metadata: Object, // Additional data
  createdAt: Date
}
```

#### Subscription Plans
```javascript
{
  _id: ObjectId,
  userId: ObjectId,
  planType: String, // 'basic', 'family', 'estate', 'enterprise'
  status: String, // 'active', 'cancelled', 'past_due'
  stripeSubscriptionId: String,
  currentPeriodStart: Date,
  currentPeriodEnd: Date,
  creditsAllocated: {
    timer: Number,
    gas: Number,
    premium: Number
  },
  creditsUsed: {
    timer: Number,
    gas: Number,
    premium: Number
  },
  autoRenew: Boolean,
  createdAt: Date
}
```

## API Endpoints

### Credit Management

#### Check Credit Balance
```http
GET /api/credits/balance
Authorization: Bearer <jwt>

Response:
{
  "timer": 5,
  "gas": 2.5,
  "premium": 1,
  "usdValue": 23.45,
  "expires": "2025-12-26T00:00:00Z"
}
```

#### Purchase Credits
```http
POST /api/credits/purchase
Authorization: Bearer <jwt>
Content-Type: application/json

{
  "creditType": "timer",
  "quantity": 10,
  "paymentMethodId": "pm_..."
}

Response:
{
  "success": true,
  "credits": 10,
  "totalCost": 29.90,
  "newBalance": 15,
  "transactionId": "ctx_..."
}
```

#### Credit History
```http
GET /api/credits/history?limit=20&type=usage
Authorization: Bearer <jwt>

Response:
{
  "transactions": [
    {
      "id": "ctx_123",
      "type": "usage",
      "amount": -1,
      "description": "Timer reset via SMS",
      "createdAt": "2024-12-26T10:30:00Z",
      "relayerTxId": "rtx_456"
    }
  ]
}
```

### Subscription Management

#### Subscribe to Plan
```http
POST /api/subscriptions/subscribe
Authorization: Bearer <jwt>

{
  "planType": "family",
  "paymentMethodId": "pm_...",
  "autoRenew": true
}
```

#### Manage Subscription
```http
PUT /api/subscriptions/manage
Authorization: Bearer <jwt>

{
  "action": "upgrade", // "upgrade", "downgrade", "cancel"
  "newPlan": "estate"
}
```

### Credit Gifting/Transfers

#### Transfer Credits
```http
POST /api/credits/transfer
Authorization: Bearer <jwt>

{
  "recipientEmail": "user@example.com",
  "creditType": "timer",
  "amount": 3,
  "message": "For your peace of mind"
}
```

## Payment Integration

### Stripe Integration

#### Products & Prices
```javascript
// Stripe Product Setup
const products = [
  {
    name: "Timer Credits",
    description: "Credits for Dead Man's Switch timer resets",
    prices: [
      { amount: 299, credits: 1 },     // $2.99 per credit
      { amount: 1499, credits: 6 },    // $14.99 for 6 (bulk discount)
      { amount: 2899, credits: 12 }    // $28.99 for 12 (better discount)
    ]
  },
  {
    name: "Family Plan",
    description: "Monthly plan for families",
    recurring: { interval: "month" },
    amount: 1499
  }
];
```

#### Payment Flow
1. **User selects credits** → Frontend shows pricing
2. **Payment Intent created** → Stripe handles payment
3. **Webhook confirms payment** → Credits added to balance
4. **User notified** → Email confirmation + updated dashboard

### Payment Processor Integration
```javascript
// Credit Purchase Handler
export async function purchaseCredits(userId, creditType, quantity, paymentMethodId) {
  try {
    // 1. Calculate pricing
    const pricing = await calculateCreditPrice(creditType, quantity);
    
    // 2. Create Stripe Payment Intent
    const paymentIntent = await stripe.paymentIntents.create({
      amount: pricing.totalCents,
      currency: 'usd',
      payment_method: paymentMethodId,
      confirm: true,
      metadata: {
        userId,
        creditType,
        quantity: quantity.toString(),
        pricePerCredit: pricing.pricePerCredit.toString()
      }
    });
    
    // 3. Add credits to user balance (via webhook after confirmation)
    return {
      success: true,
      paymentIntentId: paymentIntent.id,
      clientSecret: paymentIntent.client_secret
    };
  } catch (error) {
    logger.error('Credit purchase failed', error);
    throw error;
  }
}
```

## Credit Usage Logic

### Relayer Integration

#### Modified Transaction Flow
```javascript
// Before relayer submission
async function submitRelayerTransaction(userId, contractAddress, ownerAddress) {
  // 1. Check credit balance
  const hasCredits = await checkCredits(userId, 'timer', 1);
  if (!hasCredits) {
    throw new Error('Insufficient credits. Please purchase more.');
  }
  
  // 2. Reserve credit (pending state)
  const reservation = await reserveCredit(userId, 'timer', 1);
  
  try {
    // 3. Submit transaction to relayer
    const txId = await relayerService.resetTimer(contractAddress, ownerAddress, {
      userId,
      creditReservationId: reservation.id
    });
    
    // 4. Mark credit as used (when transaction confirms)
    return txId;
  } catch (error) {
    // 5. Release reserved credit on failure
    await releaseCredit(reservation.id);
    throw error;
  }
}
```

#### Credit Deduction Timing
- **Reserve on submission** - Prevent double-spending
- **Deduct on confirmation** - Final gas costs known
- **Refund difference** - If actual cost < credit value
- **Release on failure** - Return credits if transaction fails

### Dynamic Pricing for Gas Credits

#### Gas Cost Calculator
```javascript
async function calculateGasCredit(estimatedGas, gasPrice) {
  // Current ETH price from oracle
  const ethPriceUSD = await PriceOracle.getETHPrice('usd');
  
  // Calculate gas cost in USD
  const gasCostETH = (estimatedGas * gasPrice) / 1e18;
  const gasCostUSD = gasCostETH * ethPriceUSD;
  
  // Add 20% markup
  const creditPrice = gasCostUSD * 1.2;
  
  // Minimum credit value
  const minimumCredit = 1.00;
  
  return Math.max(creditPrice, minimumCredit);
}
```

## Pricing Strategy

### Launch Strategy
1. **Free Tier**: 2 timer resets for new users
2. **Promotional Pricing**: 50% off first credit purchase
3. **Bulk Discounts**: 10% off 10+ credits, 20% off 25+ credits
4. **Referral Bonuses**: 1 free credit for each referral

### Dynamic Adjustments
- **Gas Cost Tracking**: Adjust fixed credit coverage based on actual costs
- **Usage Analytics**: Optimize pricing based on user behavior
- **Competitive Analysis**: Monitor market pricing for similar services
- **Seasonal Promotions**: Holiday discounts, annual plan savings

### Refund Policy
- **Unused Credits**: Full refund within 30 days of purchase
- **Subscription Cancellation**: Prorated refund for unused period
- **Service Outages**: Credit compensation for downtime
- **Failed Transactions**: Automatic credit refund

## Implementation Phases

### Phase 1: Basic Credits (2 weeks)
- [ ] Credit balance tracking
- [ ] Fixed-price timer credits
- [ ] Purchase via Stripe
- [ ] Basic usage deduction
- [ ] Credit history

### Phase 2: Advanced Features (3 weeks)
- [ ] Dynamic gas credits
- [ ] Subscription plans
- [ ] Bulk purchase discounts
- [ ] Credit expiration handling
- [ ] Usage analytics

### Phase 3: Social Features (2 weeks)
- [ ] Credit gifting/transfers
- [ ] Family plan sharing
- [ ] Referral system
- [ ] Usage notifications
- [ ] Account management

### Phase 4: Enterprise Features (3 weeks)
- [ ] API access with credits
- [ ] White-label credit system
- [ ] Bulk enterprise pricing
- [ ] Custom credit packages
- [ ] Advanced reporting

## User Experience Flow

### New User Journey
1. **Sign Up** → Get 2 free timer credits
2. **SMS Setup** → Use 1 credit to test timer reset
3. **Contract Deploy** → Purchase credits before deployment
4. **Ongoing Usage** → Automatic notifications when low
5. **Renewal** → Subscription or bulk purchase prompts

### Credit Purchase UX
```
Low Credit Warning:
┌─────────────────────────────────────┐
│ ⚠️ Only 1 timer credit remaining    │
│                                     │
│ Purchase more credits to continue:  │
│ • 5 credits - $12.99 (Save $2)     │
│ • 10 credits - $24.99 (Save $5)    │
│ • 25 credits - $59.99 (Save $15)   │
│                                     │
│ [Buy Credits] [Subscribe Monthly]   │
└─────────────────────────────────────┘
```

### Dashboard Integration
```
Credits Overview:
┌─────────────────────────────────────┐
│ Timer Credits: ████████░░ 8/10      │
│ Gas Credits: ███░░░░░░░ $3.50/$10   │
│ Premium: ██░░░░░░░░░░ 2/10          │
│                                     │
│ Next expiration: Jan 15, 2026       │
│ Total value: $45.67                 │
│                                     │
│ [Buy More] [Gift Credits] [History] │
└─────────────────────────────────────┘
```

## Business Analytics

### Key Metrics to Track
- **Revenue per User**: Average credit purchases
- **Credit Utilization**: Used vs purchased ratio
- **Churn Rate**: Users who stop purchasing
- **Gas Cost vs Revenue**: Profitability per transaction
- **Plan Conversion**: Free → Paid user rate

### Cost Analysis
```javascript
// Monthly cost structure
const costs = {
  // Average gas costs (varies by network)
  gasPerReset: 0.001, // ETH
  ethPrice: 3000, // USD
  gasCostPerReset: 3.00, // USD
  
  // Revenue per credit
  creditPrice: 2.99, // USD
  stripeFee: 0.10, // USD (3.5% + 30¢)
  netRevenue: 2.89, // USD
  
  // Profit margin
  grossMargin: -0.11, // USD (need optimization)
  breakEvenPrice: 3.50, // USD
}
```

### Optimization Strategies
1. **Dynamic Pricing**: Adjust based on gas costs
2. **Subscription Push**: Higher margins on monthly plans
3. **Bulk Incentives**: Encourage larger purchases
4. **Gas Efficiency**: Optimize contract calls
5. **Network Selection**: Route to cheaper networks

## Risk Management

### Financial Risks
- **Gas Price Spikes**: Monitor and adjust pricing
- **ETH Volatility**: Hedge with stablecoins
- **Failed Transactions**: Clear refund policy
- **Fraud Prevention**: Payment method validation

### Technical Risks
- **Credit Double-Spend**: Atomic transactions with reservations
- **Balance Sync Issues**: Reconciliation processes
- **Payment Failures**: Graceful error handling
- **Subscription Edge Cases**: Clear state management

### Compliance
- **Refund Regulations**: Honor consumer protection laws
- **Tax Implications**: Track revenue and credits as virtual currency
- **Data Protection**: Secure payment and usage data
- **Terms of Service**: Clear credit usage policies

## Future Enhancements

### Advanced Features
- **Smart Contracts**: On-chain credit tokens (ERC-20)
- **DeFi Integration**: Earn yield on credit balances
- **Cross-Platform**: Use credits across multiple dApps
- **NFT Rewards**: Special credits for long-term users

### Market Expansion
- **B2B Sales**: Enterprise credit management
- **White-Label**: Credits-as-a-Service for other platforms
- **Global Pricing**: Local currency support
- **Carbon Offsets**: Eco-friendly credit options

This credits system transforms the relayer from a cost center into a sustainable revenue stream while maintaining the seamless user experience that makes Dead Man's Switch accessible to everyone.