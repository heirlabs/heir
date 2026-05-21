# HEIR Protocol - Solidity Contracts (Base)

Solidity smart contracts for HEIR Protocol, ported from the DeFAI Solana programs for deployment on Base (Coinbase L2).

## Quick Start

```bash
cd contracts
npm install
npm run compile      # Compile contracts
npm run test         # Run tests (when available)
```

## Contracts

### HeirStaking.sol (`src/HeirStaking.sol`)
Tiered staking contract for $HEIR tokens with the following tiers:
- **Gold**: 1K-9.9K HEIR (0.4% APY)
- **Titanium**: 10K-99K HEIR (0.6% APY)
- **Infinite**: 100K+ HEIR (0.8% APY)

Key functions:
- `stake(uint256 amount)` - Stake HEIR tokens
- `unstake(uint256 amount)` - Unstake HEIR tokens
- `claimRewards()` - Claim pending rewards
- `getPendingRewards(address)` - View pending rewards
- `getStakePosition(address)` - View stake details

### HeirEstate.sol (`src/HeirEstate.sol`)
Estate management NFT contract with dead man's switch:
- Configurable inactivity period (30 days - 10 years)
- Grace period (7-90 days)
- Up to 10 beneficiaries with percentage shares
- ETH and ERC20 token deposits
- Emergency lock/unlock

Key functions:
- `createEstate(inactivityPeriod, gracePeriod, emailHash)` - Create new estate
- `checkIn(estateId)` - Reset dead man's switch timer
- `addBeneficiary(estateId, wallet, emailHash, sharePercent)` - Add beneficiary
- `triggerInheritance(estateId)` - Trigger inheritance after timeout
- `claimInheritance(estateId)` - Claim as beneficiary

### MockHeirToken.sol (`src/MockHeirToken.sol`)
Test ERC20 token for Base Sepolia testing:
- Faucet function for free test tokens
- Only for testnet use

## Deployment

### Local Testing

```bash
npx hardhat run scripts/deploy.js --network hardhat
```

### Base Sepolia (Testnet)

1. Create `.env` file (copy from `.env.example`):
```env
DEPLOYER_PRIVATE_KEY=your_private_key_here
BASE_SEPOLIA_RPC_URL=https://sepolia.base.org
BASESCAN_API_KEY=your_basescan_api_key
```

2. Get Base Sepolia ETH from faucet: https://www.alchemy.com/faucets/base-sepolia

3. Deploy:
```bash
npm run deploy:sepolia
```

4. Verify contracts:
```bash
npm run verify:sepolia <STAKING_ADDRESS> "<TOKEN_ADDRESS>"
npm run verify:sepolia <ESTATE_ADDRESS>
```

### Base Mainnet

```bash
npm run deploy:base
```

**Note:** Mainnet requires `BASE_HEIR_TOKEN_ADDRESS` set to the Wormhole-bridged $HEIR token.

## Contract Addresses

### Base Sepolia (Testnet)
| Contract | Address |
|----------|---------|
| MockHeirToken | `TBD - Deploy and update` |
| HeirStaking | `TBD - Deploy and update` |
| HeirEstate | `TBD - Deploy and update` |

### Base Mainnet
| Contract | Address |
|----------|---------|
| HeirToken (Bridged) | `TBD - Wormhole bridge` |
| HeirStaking | `TBD - After audit` |
| HeirEstate | `TBD - After audit` |

## Frontend Integration

After deployment, update the frontend config:

1. Copy ABIs from `artifacts/src/*.sol/*.json`
2. Update `src/config/contracts.js` with deployed addresses
3. Use Wagmi hooks to interact with contracts

Example:
```javascript
import { useReadContract, useWriteContract } from 'wagmi';
import HeirStakingABI from './abis/HeirStaking.json';

const { data: position } = useReadContract({
  address: STAKING_ADDRESS,
  abi: HeirStakingABI.abi,
  functionName: 'getStakePosition',
  args: [userAddress],
});
```

## Security Considerations

- Contracts ported from audited DeFAI Solana programs
- Uses OpenZeppelin v5 security patterns (ReentrancyGuard, Pausable, SafeERC20)
- **Audit recommended before mainnet deployment**
- Owner functions protected with Ownable
- Emergency pause functionality available

## Architecture

```
contracts/
├── src/
│   ├── HeirStaking.sol     # Tiered staking
│   ├── HeirEstate.sol      # Estate NFT with dead man's switch
│   ├── MockHeirToken.sol   # Test token
│   └── interfaces/
│       └── IHeirToken.sol  # Token interface
├── scripts/
│   └── deploy.js           # Deployment script
├── deployments/            # Deployment records
├── artifacts/              # Compiled ABIs
└── hardhat.config.js       # Hardhat config
```

## License

MIT
