// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/utils/Pausable.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title HeirStaking
 * @notice Tiered staking contract for $HEIR token on Base
 * @dev Ported from DeFAI's defai_staking Solana program
 * 
 * Tiers:
 * - Gold: 1K-9.9K HEIR, 0.4% APY
 * - Titanium: 10K-99K HEIR, 0.6% APY  
 * - Infinite: 100K+ HEIR, 0.8% APY
 */
contract HeirStaking is ReentrancyGuard, Pausable, Ownable {
    using SafeERC20 for IERC20;

    // ============================================
    // Enums & Structs
    // ============================================

    enum Tier { Gold, Titanium, Infinite }

    struct StakePosition {
        uint256 amount;
        Tier tier;
        uint256 startTime;
        uint256 lastClaimTime;
        uint256 accruedRewards;
    }

    struct TierConfig {
        uint256 minStake;     // Minimum stake for tier (in wei)
        uint256 maxStake;     // Maximum stake for tier (0 = unlimited)
        uint256 apyBps;       // APY in basis points (100 = 1%)
        string name;
    }

    // ============================================
    // State Variables
    // ============================================

    IERC20 public immutable heirToken;
    
    // Tier configurations
    mapping(Tier => TierConfig) public tierConfigs;
    
    // User stakes: user => StakePosition
    mapping(address => StakePosition) public stakes;
    
    // Pool stats
    uint256 public totalStaked;
    uint256 public totalStakers;
    uint256 public totalRewardsPaid;
    
    // Reward pool (admin deposits rewards here)
    uint256 public rewardPool;
    
    // Constants
    uint256 public constant SECONDS_PER_YEAR = 365 days;
    uint256 public constant BPS_DENOMINATOR = 10000;
    uint256 public constant MIN_STAKE_DURATION = 1 days;

    // ============================================
    // Events
    // ============================================

    event Staked(address indexed user, uint256 amount, Tier tier);
    event Unstaked(address indexed user, uint256 amount);
    event RewardsClaimed(address indexed user, uint256 amount);
    event TierUpgraded(address indexed user, Tier oldTier, Tier newTier);
    event RewardPoolFunded(address indexed funder, uint256 amount);
    event TierConfigUpdated(Tier tier, uint256 minStake, uint256 maxStake, uint256 apyBps);

    // ============================================
    // Constructor
    // ============================================

    constructor(address _heirToken) Ownable(msg.sender) {
        require(_heirToken != address(0), "Invalid token address");
        heirToken = IERC20(_heirToken);
        
        // Initialize tier configs (Base testnet values - lower thresholds for testing)
        tierConfigs[Tier.Gold] = TierConfig({
            minStake: 1_000 * 1e18,      // 1K HEIR
            maxStake: 9_999 * 1e18,      // 9.9K HEIR
            apyBps: 40,                   // 0.4% APY
            name: "Gold"
        });
        
        tierConfigs[Tier.Titanium] = TierConfig({
            minStake: 10_000 * 1e18,     // 10K HEIR
            maxStake: 99_999 * 1e18,     // 99K HEIR
            apyBps: 60,                   // 0.6% APY
            name: "Titanium"
        });
        
        tierConfigs[Tier.Infinite] = TierConfig({
            minStake: 100_000 * 1e18,    // 100K HEIR
            maxStake: 0,                  // Unlimited
            apyBps: 80,                   // 0.8% APY
            name: "Infinite"
        });
    }

    // ============================================
    // External Functions
    // ============================================

    /**
     * @notice Stake HEIR tokens
     * @param amount Amount of HEIR to stake
     */
    function stake(uint256 amount) external nonReentrant whenNotPaused {
        require(amount > 0, "Cannot stake 0");
        
        StakePosition storage position = stakes[msg.sender];
        
        // If user has existing stake, claim pending rewards first
        if (position.amount > 0) {
            _claimRewards(msg.sender);
        } else {
            // New staker
            totalStakers++;
            position.startTime = block.timestamp;
        }
        
        // Calculate new total and tier
        uint256 newTotal = position.amount + amount;
        Tier newTier = _calculateTier(newTotal);
        
        // Validate tier requirements
        TierConfig memory config = tierConfigs[newTier];
        require(newTotal >= config.minStake, "Below minimum stake for tier");
        
        // Check tier upgrade
        if (position.amount > 0 && newTier != position.tier) {
            emit TierUpgraded(msg.sender, position.tier, newTier);
        }
        
        // Transfer tokens
        heirToken.safeTransferFrom(msg.sender, address(this), amount);
        
        // Update position
        position.amount = newTotal;
        position.tier = newTier;
        position.lastClaimTime = block.timestamp;
        
        // Update global stats
        totalStaked += amount;
        
        emit Staked(msg.sender, amount, newTier);
    }

    /**
     * @notice Unstake HEIR tokens
     * @param amount Amount of HEIR to unstake
     */
    function unstake(uint256 amount) external nonReentrant {
        StakePosition storage position = stakes[msg.sender];
        require(position.amount > 0, "No stake found");
        require(amount > 0 && amount <= position.amount, "Invalid amount");
        require(
            block.timestamp >= position.startTime + MIN_STAKE_DURATION,
            "Stake duration not met"
        );
        
        // Claim pending rewards first
        _claimRewards(msg.sender);
        
        // Calculate new amount
        uint256 newAmount = position.amount - amount;
        
        // If partial unstake, verify still meets minimum
        if (newAmount > 0) {
            Tier newTier = _calculateTier(newAmount);
            TierConfig memory config = tierConfigs[newTier];
            require(newAmount >= config.minStake, "Remaining below minimum stake");
            
            if (newTier != position.tier) {
                emit TierUpgraded(msg.sender, position.tier, newTier);
                position.tier = newTier;
            }
        } else {
            // Full unstake
            totalStakers--;
            position.startTime = 0;
        }
        
        // Update position
        position.amount = newAmount;
        position.lastClaimTime = block.timestamp;
        
        // Update global stats
        totalStaked -= amount;
        
        // Transfer tokens back
        heirToken.safeTransfer(msg.sender, amount);
        
        emit Unstaked(msg.sender, amount);
    }

    /**
     * @notice Claim pending staking rewards
     */
    function claimRewards() external nonReentrant {
        _claimRewards(msg.sender);
    }

    /**
     * @notice Fund the reward pool (admin or anyone can fund)
     * @param amount Amount of HEIR to add to reward pool
     */
    function fundRewardPool(uint256 amount) external {
        require(amount > 0, "Cannot fund 0");
        heirToken.safeTransferFrom(msg.sender, address(this), amount);
        rewardPool += amount;
        emit RewardPoolFunded(msg.sender, amount);
    }

    // ============================================
    // View Functions
    // ============================================

    /**
     * @notice Get pending rewards for a user
     * @param user User address
     * @return Pending reward amount
     */
    function getPendingRewards(address user) public view returns (uint256) {
        StakePosition memory position = stakes[user];
        if (position.amount == 0) return 0;
        
        uint256 timeDelta = block.timestamp - position.lastClaimTime;
        TierConfig memory config = tierConfigs[position.tier];
        
        // rewards = principal * apy * time / (year * bps_denominator)
        uint256 rewards = (position.amount * config.apyBps * timeDelta) / 
                         (SECONDS_PER_YEAR * BPS_DENOMINATOR);
        
        return rewards + position.accruedRewards;
    }

    /**
     * @notice Get the tier for a given stake amount
     * @param amount Stake amount
     * @return Tier enum value
     */
    function getTierForAmount(uint256 amount) public view returns (Tier) {
        return _calculateTier(amount);
    }

    /**
     * @notice Get APY for a tier in basis points
     * @param tier Tier enum value
     * @return APY in basis points
     */
    function getTierAPY(Tier tier) external view returns (uint256) {
        return tierConfigs[tier].apyBps;
    }

    /**
     * @notice Get full stake position for a user
     * @param user User address
     * @return StakePosition struct
     */
    function getStakePosition(address user) external view returns (StakePosition memory) {
        return stakes[user];
    }

    /**
     * @notice Get pool statistics
     */
    function getPoolStats() external view returns (
        uint256 _totalStaked,
        uint256 _totalStakers,
        uint256 _totalRewardsPaid,
        uint256 _rewardPool
    ) {
        return (totalStaked, totalStakers, totalRewardsPaid, rewardPool);
    }

    // ============================================
    // Admin Functions
    // ============================================

    /**
     * @notice Update tier configuration
     * @param tier Tier to update
     * @param minStake Minimum stake amount
     * @param maxStake Maximum stake amount (0 = unlimited)
     * @param apyBps APY in basis points
     */
    function updateTierConfig(
        Tier tier,
        uint256 minStake,
        uint256 maxStake,
        uint256 apyBps
    ) external onlyOwner {
        require(apyBps <= 1000, "APY too high"); // Max 10%
        tierConfigs[tier] = TierConfig({
            minStake: minStake,
            maxStake: maxStake,
            apyBps: apyBps,
            name: tierConfigs[tier].name
        });
        emit TierConfigUpdated(tier, minStake, maxStake, apyBps);
    }

    /**
     * @notice Pause staking (emergency)
     */
    function pause() external onlyOwner {
        _pause();
    }

    /**
     * @notice Unpause staking
     */
    function unpause() external onlyOwner {
        _unpause();
    }

    /**
     * @notice Withdraw excess tokens from reward pool (emergency)
     * @param amount Amount to withdraw
     */
    function withdrawRewardPool(uint256 amount) external onlyOwner {
        require(amount <= rewardPool, "Insufficient reward pool");
        rewardPool -= amount;
        heirToken.safeTransfer(owner(), amount);
    }

    // ============================================
    // Internal Functions
    // ============================================

    function _calculateTier(uint256 amount) internal view returns (Tier) {
        if (amount >= tierConfigs[Tier.Infinite].minStake) {
            return Tier.Infinite;
        } else if (amount >= tierConfigs[Tier.Titanium].minStake) {
            return Tier.Titanium;
        } else {
            return Tier.Gold;
        }
    }

    function _claimRewards(address user) internal {
        uint256 pending = getPendingRewards(user);
        if (pending == 0) return;
        
        StakePosition storage position = stakes[user];
        
        // Check reward pool has enough
        require(rewardPool >= pending, "Insufficient reward pool");
        
        // Update state
        position.lastClaimTime = block.timestamp;
        position.accruedRewards = 0;
        rewardPool -= pending;
        totalRewardsPaid += pending;
        
        // Transfer rewards
        heirToken.safeTransfer(user, pending);
        
        emit RewardsClaimed(user, pending);
    }
}
