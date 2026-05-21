# Heir Protocol - Smart Contract Relayer Service

A gas sponsorship service that allows users to reset their Dead Man's Switch timers without paying gas fees.

## Overview

The Relayer Service sponsors gas costs for legitimate smart contract interactions, specifically:
- **Reset Timer** - When users verify proof of life via SMS
- **Emergency Actions** - Critical contract operations for beneficiaries

## Features

✅ **Gas Sponsorship** - Pays transaction fees on behalf of users  
✅ **Queue Management** - Handles transaction ordering and retries  
✅ **Multi-Network Support** - Works on Ethereum, Polygon, Base, etc.  
✅ **Rate Limiting** - Prevents abuse with configurable limits  
✅ **Monitoring Dashboard** - Real-time status and transaction tracking  
✅ **Security** - Validates requests and prevents unauthorized usage  

## Setup

### 1. Environment Configuration

Copy the example environment file:
```bash
cp .env.relayer.example .env
```

Configure these required variables:
```env
# Enable the service
ENABLE_RELAYER=true

# Relayer wallet private key (funds this wallet with ETH for gas)
RELAYER_PRIVATE_KEY=your_private_key_here

# Network RPC endpoint
RPC_URL=https://ethereum-sepolia-rpc.publicnode.com

# Optional: Gas price limits
MAX_GAS_PRICE=50
MAX_PRIORITY_FEE=2
```

### 2. Fund the Relayer Wallet

The relayer wallet needs ETH to pay for gas:

```bash
# Check relayer address
node -e "
import { ethers } from 'ethers';
const wallet = new ethers.Wallet(process.env.RELAYER_PRIVATE_KEY);
console.log('Relayer address:', wallet.address);
"

# Fund with ETH (minimum 0.1 ETH recommended for testing)
# Send ETH to the address from step above
```

### 3. Install Dependencies

The relayer uses these packages (already in package.json):
```bash
npm install ethers
```

### 4. Start the Service

The relayer initializes automatically when the server starts:
```bash
npm start
```

Check initialization logs:
```bash
# Look for these log messages
[Server] Relayer initialized - address: 0x..., balance: 0.1 ETH
```

## API Endpoints

### Status
```http
GET /api/relayer/status
```
Returns relayer configuration and balance.

### Submit Transaction
```http
POST /api/relayer/reset-timer
Content-Type: application/json
Authorization: Bearer <jwt_token>

{
  "contractAddress": "0x...",
  "ownerAddress": "0x..." // optional
}
```

### Transaction History
```http
GET /api/relayer/transactions?limit=10&status=confirmed
Authorization: Bearer <jwt_token>
```

### Gas Estimation
```http
POST /api/relayer/estimate
Authorization: Bearer <jwt_token>

{
  "contractAddress": "0x...",
  "ownerAddress": "0x..."
}
```

## Monitoring

### Real-time Dashboard
```bash
node scripts/monitor-relayer.js
```

Shows:
- Relayer balance and status
- Transaction queue and history
- Gas costs and success rates
- Recent activity

### Manual Checks
```bash
# Check database for pending transactions
mongosh your_db_url -e "db.relayertransactions.find({status: 'pending'})"

# View recent transactions
mongosh your_db_url -e "db.relayertransactions.find().sort({createdAt: -1}).limit(5)"
```

## Integration

### SMS Integration (Automatic)

When users send valid SMS proof of life:
1. **Validation** - PIN checked against database
2. **Database Update** - Local timer reset
3. **Relayer Call** - Automatic smart contract reset
4. **Confirmation** - SMS sent with on-chain status

### Manual Integration

```javascript
import relayerService from './services/relayerService.js';

// Reset timer for a user
const txId = await relayerService.resetTimer(
  contractAddress,
  ownerAddress,
  { source: 'manual', userId: '...' }
);

console.log('Transaction queued:', txId);
```

## Contract Requirements

Your Heir contracts must implement one of these function signatures:

```solidity
// Option 1: Reset for specific owner
function resetTimer(address owner) external;

// Option 2: Reset for msg.sender
function resetTimer() external;

// Option 3: Check-in pattern
function checkIn() external;
```

The relayer will try these in order and use the first successful call.

## Security Features

### Access Control
- **JWT Authentication** - All API calls require valid tokens
- **Rate Limiting** - Max 10 transactions per hour per user
- **Contract Validation** - Only resets timers for known contracts
- **Owner Verification** - Validates caller owns the contract

### Gas Protection
- **Maximum Gas Price** - Configurable limit prevents high gas costs
- **Gas Estimation** - Pre-validates transactions before sending
- **Balance Monitoring** - Alerts when relayer balance is low
- **Retry Logic** - Max 3 retries with exponential backoff

## Cost Management

### Gas Optimization
- **Gas Estimation** - Calculates exact gas needed + 20% buffer
- **EIP-1559 Support** - Uses optimal fee structure when available
- **Batching** - Queues transactions to avoid network congestion

### Budget Control
```env
# Set maximum gas price (in gwei)
MAX_GAS_PRICE=50

# Set maximum transactions per day
MAX_DAILY_TRANSACTIONS=100

# Set minimum balance threshold
MIN_BALANCE_WARNING=0.01
```

### Cost Tracking
All transactions are logged with:
- Gas used
- Gas price paid
- Total cost in ETH
- USD equivalent (via price oracle)

## Troubleshooting

### Common Issues

**Relayer Not Initializing**
```bash
# Check environment variables
echo $RELAYER_PRIVATE_KEY
echo $RPC_URL

# Test RPC connection
curl -X POST $RPC_URL -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","method":"eth_blockNumber","params":[],"id":1}'
```

**Low Balance Warning**
```bash
# Check current balance
node scripts/monitor-relayer.js

# Fund the relayer wallet
# Send ETH to the relayer address
```

**Transaction Failures**
```bash
# Check recent failed transactions
mongosh your_db_url -e "
db.relayertransactions.find({
  status: 'failed',
  createdAt: { \$gte: new Date(Date.now() - 24*60*60*1000) }
}).pretty()
"
```

### Debug Mode

Enable detailed logging:
```env
LOG_LEVEL=DEBUG
```

Then check server logs for detailed transaction flow.

## Production Deployment

### Security Checklist
- [ ] Relayer private key stored securely (not in code)
- [ ] RPC endpoint is reliable (consider paid services)
- [ ] Rate limiting configured appropriately
- [ ] Monitoring alerts set up for low balance
- [ ] Contract addresses are validated
- [ ] Gas price limits set to prevent overspend

### Recommended Setup
- **Monitoring** - Set up alerts for low balance and failed transactions
- **Backup** - Configure multiple RPC endpoints for failover
- **Scaling** - Use queue workers for high transaction volume
- **Security** - Rotate relayer keys periodically

### Network Configurations

**Ethereum Mainnet**
```env
RPC_URL=https://eth.llamarpc.com
CHAIN_ID=1
MAX_GAS_PRICE=50
```

**Polygon**
```env
RPC_URL=https://polygon-rpc.com
CHAIN_ID=137
MAX_GAS_PRICE=100
```

**Base**
```env
RPC_URL=https://mainnet.base.org
CHAIN_ID=8453
MAX_GAS_PRICE=20
```

## Support

For issues with the relayer service:
1. Check the monitor dashboard
2. Review server logs
3. Verify contract ABI matches expectations
4. Test with small amounts first

The relayer is designed to fail gracefully - if on-chain resets fail, local database updates still occur to maintain service continuity.