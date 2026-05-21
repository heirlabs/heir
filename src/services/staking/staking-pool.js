import { EstateStakingService } from '../estate-staking.js';
import { HEIR_STAKING_ABI, ERC20_ABI } from '../contracts/baseContracts.js';
import { analytics } from '../analytics.js';
import { FeatureFlags } from '../../config/featureFlags.js';
import { BN } from '@coral-xyz/anchor';
import { ethers } from 'ethers';
import { Connection, PublicKey } from '@solana/web3.js';

const SECONDS_PER_YEAR = 31_536_000;
const BASIS_POINTS = 10_000;

const STAKING_TIERS = {
  bronze: {
    id: 'bronze',
    name: 'Bronze',
    minStake: 1000,
    maxStake: 9999,
    apyBps: 300,
    apyPercent: 3,
    color: '#CD7F32',
    lockupDays: 30,
    earlyUnstakePenaltyBps: 500,
  },
  silver: {
    id: 'silver',
    name: 'Silver',
    minStake: 10000,
    maxStake: 99999,
    apyBps: 500,
    apyPercent: 5,
    color: '#C0C0C0',
    lockupDays: 60,
    earlyUnstakePenaltyBps: 300,
  },
  gold: {
    id: 'gold',
    name: 'Gold',
    minStake: 100000,
    maxStake: Infinity,
    apyBps: 800,
    apyPercent: 8,
    color: '#FFD700',
    lockupDays: 90,
    earlyUnstakePenaltyBps: 200,
  },
};

function determineTier(amount) {
  const numAmount = typeof amount === 'string' ? parseFloat(amount) : Number(amount);
  if (numAmount >= STAKING_TIERS.gold.minStake) return STAKING_TIERS.gold;
  if (numAmount >= STAKING_TIERS.silver.minStake) return STAKING_TIERS.silver;
  if (numAmount >= STAKING_TIERS.bronze.minStake) return STAKING_TIERS.bronze;
  return null;
}

function calculateRewards(principal, apyBps, durationSeconds) {
  return (principal * apyBps * durationSeconds) / (BASIS_POINTS * SECONDS_PER_YEAR);
}

function calculateCompoundedRewards(principal, apyBps, durationSeconds, compoundIntervals) {
  const rate = apyBps / BASIS_POINTS;
  const periodsPerYear = SECONDS_PER_YEAR / compoundIntervals;
  const periods = durationSeconds / compoundIntervals;
  return principal * Math.pow(1 + rate / periodsPerYear, periods) - principal;
}

export class StakingPool {
  constructor({ solanaConnection, solanaWallet, solanaProvider, evmProvider, evmSigner, chainId }) {
    this.positions = new Map();
    this.chainId = chainId || 8453;

    if (solanaConnection && solanaWallet && solanaProvider) {
      this.solanaService = new EstateStakingService(solanaConnection, solanaWallet, solanaProvider);
      this.solanaEnabled = true;
    } else {
      this.solanaEnabled = false;
    }

    if (evmProvider && evmSigner) {
      this.evmProvider = evmProvider;
      this.evmSigner = evmSigner;
      this.evmEnabled = true;
    } else {
      this.evmEnabled = false;
    }
  }

  async stake(estate, tierName) {
    if (!FeatureFlags.isEnabled('DEFI_INTEGRATION')) {
      throw new Error(FeatureFlags.getMessage('DEFI_INTEGRATION') || 'Staking is not enabled');
    }

    const tier = STAKING_TIERS[tierName];
    if (!tier) throw new Error(`Invalid tier: ${tierName}`);

    const amount = typeof estate.amount === 'string' ? parseFloat(estate.amount) : estate.amount;
    if (amount < tier.minStake) {
      throw new Error(`Minimum stake for ${tier.name} tier is ${tier.minStake}. Got: ${amount}`);
    }
    if (tier.maxStake !== Infinity && amount > tier.maxStake) {
      throw new Error(`Maximum stake for ${tier.name} tier is ${tier.maxStake}. Got: ${amount}`);
    }

    const chain = estate.chain || 'evm';
    const now = Math.floor(Date.now() / 1000);

    if (chain === 'solana' && this.solanaEnabled) {
      const solanaAmount = new BN(Math.floor(amount * 1e6).toString());
      const result = await this.solanaService.stakeForEstate({
        amount: solanaAmount,
        estateId: estate.id,
      });

      const receipt = {
        id: `stake-${estate.id}-${now}`,
        chain: 'solana',
        estateId: estate.id,
        amount,
        tier: tierName,
        apyBps: tier.apyBps,
        stakeTime: now,
        lockupEnd: now + tier.lockupDays * 86400,
        lastRewardTime: now,
        totalRewardsClaimed: 0,
        status: 'active',
        transaction: result.transaction,
      };

      this.positions.set(receipt.id, receipt);

      await analytics.track('staking_pool_stake', {
        estateId: estate.id,
        chain,
        tier: tierName,
        amount,
        apyBps: tier.apyBps,
      });

      return receipt;
    }

    if (chain === 'evm' && this.evmEnabled) {
      const stakingAddress = this._getStakingContract();
      const tokenAddress = this._getTokenContract();

      const tokenContract = new ethers.Contract(tokenAddress, ERC20_ABI, this.evmSigner);
      const stakingContract = new ethers.Contract(stakingAddress, HEIR_STAKING_ABI, this.evmSigner);

      const weiAmount = ethers.parseEther(amount.toString());

      const allowance = await tokenContract.allowance(
        await this.evmSigner.getAddress(),
        stakingAddress
      );
      if (allowance < weiAmount) {
        const approveTx = await tokenContract.approve(stakingAddress, weiAmount);
        await approveTx.wait();
      }

      const stakeTx = await stakingContract.stake(weiAmount);
      const stakeReceipt = await stakeTx.wait();

      const receipt = {
        id: `stake-${estate.id}-${now}`,
        chain: 'evm',
        chainId: this.chainId,
        estateId: estate.id,
        amount,
        tier: tierName,
        apyBps: tier.apyBps,
        stakeTime: now,
        lockupEnd: now + tier.lockupDays * 86400,
        lastRewardTime: now,
        totalRewardsClaimed: 0,
        status: 'active',
        transaction: stakeReceipt.hash,
      };

      this.positions.set(receipt.id, receipt);

      await analytics.track('staking_pool_stake', {
        estateId: estate.id,
        chain: 'evm',
        chainId: this.chainId,
        tier: tierName,
        amount,
        transaction: stakeReceipt.hash,
      });

      return receipt;
    }

    throw new Error(`No provider available for chain: ${chain}`);
  }

  async unstake(receipt) {
    if (!FeatureFlags.isEnabled('DEFI_INTEGRATION')) {
      throw new Error(FeatureFlags.getMessage('DEFI_INTEGRATION') || 'Staking is not enabled');
    }

    const position = typeof receipt === 'string' ? this.positions.get(receipt) : receipt;
    if (!position) throw new Error('Staking position not found');
    if (position.status !== 'active') throw new Error('Position is not active');

    const now = Math.floor(Date.now() / 1000);
    const tier = STAKING_TIERS[position.tier];
    const isEarlyUnstake = now < position.lockupEnd;
    const penaltyBps = isEarlyUnstake ? tier.earlyUnstakePenaltyBps : 0;
    const penaltyAmount = (position.amount * penaltyBps) / BASIS_POINTS;
    const netAmount = position.amount - penaltyAmount;

    const accrued = calculateRewards(
      position.amount,
      position.apyBps,
      now - position.lastRewardTime
    );

    if (position.chain === 'solana' && this.solanaEnabled) {
      const solanaAmount = new BN(Math.floor(position.amount * 1e6).toString());
      const result = await this.solanaService.unstakeFromEstate({
        amount: solanaAmount,
        estateId: position.estateId,
      });

      position.status = 'unstaked';
      position.unstakeTime = now;
      position.penaltyAmount = penaltyAmount;
      position.netAmount = netAmount;
      position.finalRewards = accrued;
      this.positions.set(position.id, position);

      await analytics.track('staking_pool_unstake', {
        estateId: position.estateId,
        chain: 'solana',
        amount: position.amount,
        penalty: penaltyAmount,
        earlyUnstake: isEarlyUnstake,
      });

      return {
        ...position,
        transaction: result.transaction,
        unstakedRewards: accrued,
      };
    }

    if (position.chain === 'evm' && this.evmEnabled) {
      const stakingAddress = this._getStakingContract();
      const stakingContract = new ethers.Contract(stakingAddress, HEIR_STAKING_ABI, this.evmSigner);
      const weiAmount = ethers.parseEther(position.amount.toString());

      const unstakeTx = await stakingContract.unstake(weiAmount);
      const unstakeReceipt = await unstakeTx.wait();

      position.status = 'unstaked';
      position.unstakeTime = now;
      position.penaltyAmount = penaltyAmount;
      position.netAmount = netAmount;
      position.finalRewards = accrued;
      this.positions.set(position.id, position);

      await analytics.track('staking_pool_unstake', {
        estateId: position.estateId,
        chain: 'evm',
        amount: position.amount,
        penalty: penaltyAmount,
        transaction: unstakeReceipt.hash,
      });

      return {
        ...position,
        transaction: unstakeReceipt.hash,
        unstakedRewards: accrued,
      };
    }

    throw new Error(`No provider available for chain: ${position.chain}`);
  }

  async claimRewards(estate) {
    if (!FeatureFlags.isEnabled('DEFI_INTEGRATION')) {
      throw new Error(FeatureFlags.getMessage('DEFI_INTEGRATION') || 'Staking is not enabled');
    }

    const chain = estate.chain || 'evm';
    const now = Math.floor(Date.now() / 1000);

    if (chain === 'solana' && this.solanaEnabled) {
      const result = await this.solanaService.claimEstateRewards(estate.id);

      for (const [id, pos] of this.positions) {
        if (pos.estateId === estate.id && pos.chain === 'solana' && pos.status === 'active') {
          pos.lastRewardTime = now;
          pos.totalRewardsClaimed += parseFloat(result.claimedAmount || '0');
          this.positions.set(id, pos);
        }
      }

      await analytics.track('staking_pool_claim', {
        estateId: estate.id,
        chain: 'solana',
        claimedAmount: result.claimedAmount,
      });

      return result;
    }

    if (chain === 'evm' && this.evmEnabled) {
      const stakingAddress = this._getStakingContract();
      const stakingContract = new ethers.Contract(stakingAddress, HEIR_STAKING_ABI, this.evmSigner);

      const claimTx = await stakingContract.claimRewards();
      const claimReceipt = await claimTx.wait();

      for (const [id, pos] of this.positions) {
        if (pos.estateId === estate.id && pos.chain === 'evm' && pos.status === 'active') {
          const accrued = calculateRewards(pos.amount, pos.apyBps, now - pos.lastRewardTime);
          pos.lastRewardTime = now;
          pos.totalRewardsClaimed += accrued;
          this.positions.set(id, pos);
        }
      }

      await analytics.track('staking_pool_claim', {
        estateId: estate.id,
        chain: 'evm',
        transaction: claimReceipt.hash,
      });

      return {
        success: true,
        transaction: claimReceipt.hash,
        chain: 'evm',
      };
    }

    throw new Error(`No provider available for chain: ${chain}`);
  }

  getAPY(tierName) {
    const tier = STAKING_TIERS[tierName];
    if (!tier) throw new Error(`Invalid tier: ${tierName}`);
    return {
      tierName: tier.name,
      apyBps: tier.apyBps,
      apyPercent: tier.apyPercent,
      minStake: tier.minStake,
      maxStake: tier.maxStake === Infinity ? 'Unlimited' : tier.maxStake,
      lockupDays: tier.lockupDays,
      earlyUnstakePenaltyPercent: tier.earlyUnstakePenaltyBps / 100,
    };
  }

  getStakedBalance(address) {
    let totalStaked = 0;
    const positions = [];

    for (const [id, pos] of this.positions) {
      if (pos.status === 'active') {
        totalStaked += pos.amount;
        positions.push({
          id: pos.id,
          chain: pos.chain,
          tier: pos.tier,
          amount: pos.amount,
          stakeTime: pos.stakeTime,
          lockupEnd: pos.lockupEnd,
        });
      }
    }

    return { address, totalStaked, positions, positionCount: positions.length };
  }

  getRewardsAccrued(address) {
    const now = Math.floor(Date.now() / 1000);
    let totalAccrued = 0;
    let totalClaimed = 0;
    const breakdown = [];

    for (const [id, pos] of this.positions) {
      if (pos.status === 'active') {
        const elapsed = now - pos.lastRewardTime;
        const accrued = calculateRewards(pos.amount, pos.apyBps, elapsed);
        totalAccrued += accrued;
        totalClaimed += pos.totalRewardsClaimed;
        breakdown.push({
          positionId: pos.id,
          chain: pos.chain,
          tier: pos.tier,
          principal: pos.amount,
          accrued,
          claimed: pos.totalRewardsClaimed,
          elapsedSeconds: elapsed,
        });
      }
    }

    return { address, totalAccrued, totalClaimed, breakdown };
  }

  async compoundRewards(address) {
    if (!FeatureFlags.isEnabled('DEFI_INTEGRATION')) {
      throw new Error(FeatureFlags.getMessage('DEFI_INTEGRATION') || 'Staking is not enabled');
    }

    const now = Math.floor(Date.now() / 1000);
    const results = [];

    for (const [id, pos] of this.positions) {
      if (pos.status !== 'active') continue;

      const elapsed = now - pos.lastRewardTime;
      const accrued = calculateRewards(pos.amount, pos.apyBps, elapsed);
      if (accrued <= 0) continue;

      if (pos.chain === 'solana' && this.solanaEnabled) {
        const result = await this.solanaService.compoundEstateRewards(pos.estateId);
        pos.amount += accrued;
        pos.lastRewardTime = now;

        const newTier = determineTier(pos.amount);
        if (newTier && newTier.id !== pos.tier) {
          pos.tier = newTier.id;
          pos.apyBps = newTier.apyBps;
        }

        this.positions.set(id, pos);

        results.push({
          positionId: id,
          chain: 'solana',
          compoundedAmount: accrued,
          newPrincipal: pos.amount,
          newTier: pos.tier,
          transaction: result.transaction,
        });
      }

      if (pos.chain === 'evm' && this.evmEnabled) {
        const stakingAddress = this._getStakingContract();
        const stakingContract = new ethers.Contract(stakingAddress, HEIR_STAKING_ABI, this.evmSigner);

        const claimTx = await stakingContract.claimRewards();
        await claimTx.wait();

        const weiReward = ethers.parseEther(accrued.toString());
        const stakeTx = await stakingContract.stake(weiReward);
        const stakeReceipt = await stakeTx.wait();

        pos.amount += accrued;
        pos.lastRewardTime = now;

        const newTier = determineTier(pos.amount);
        if (newTier && newTier.id !== pos.tier) {
          pos.tier = newTier.id;
          pos.apyBps = newTier.apyBps;
        }

        this.positions.set(id, pos);

        results.push({
          positionId: id,
          chain: 'evm',
          compoundedAmount: accrued,
          newPrincipal: pos.amount,
          newTier: pos.tier,
          transaction: stakeReceipt.hash,
        });
      }
    }

    await analytics.track('staking_pool_compound', { address, compoundedPositions: results.length });

    return { address, results, totalCompounded: results.length };
  }

  getAllTiers() {
    return Object.entries(STAKING_TIERS).map(([id, tier]) => ({
      id,
      name: tier.name,
      minStake: tier.minStake,
      maxStake: tier.maxStake === Infinity ? 'Unlimited' : tier.maxStake,
      apyPercent: tier.apyPercent,
      apyBps: tier.apyBps,
      lockupDays: tier.lockupDays,
      earlyUnstakePenaltyPercent: tier.earlyUnstakePenaltyBps / 100,
      color: tier.color,
    }));
  }

  getPosition(positionId) {
    return this.positions.get(positionId) || null;
  }

  getActivePositions(estateId) {
    const active = [];
    for (const [, pos] of this.positions) {
      if (pos.status === 'active' && (!estateId || pos.estateId === estateId)) {
        const now = Math.floor(Date.now() / 1000);
        const elapsed = now - pos.lastRewardTime;
        const accrued = calculateRewards(pos.amount, pos.apyBps, elapsed);
        active.push({ ...pos, pendingRewards: accrued });
      }
    }
    return active;
  }

  _getStakingContract() {
    const isMainnet = this.chainId === 8453;
    return isMainnet
      ? (process.env.VITE_BASE_MAINNET_STAKING || '0x0000000000000000000000000000000000000000')
      : (process.env.VITE_BASE_SEPOLIA_STAKING || '0x0000000000000000000000000000000000000000');
  }

  _getTokenContract() {
    const isMainnet = this.chainId === 8453;
    return isMainnet
      ? (process.env.VITE_BASE_MAINNET_TOKEN || '0x0000000000000000000000000000000000000000')
      : (process.env.VITE_BASE_SEPOLIA_TOKEN || '0x0000000000000000000000000000000000000000');
  }
}

export { STAKING_TIERS, determineTier, calculateRewards, calculateCompoundedRewards };

export function createStakingPool(config) {
  return new StakingPool(config);
}
