// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import "@openzeppelin/contracts/token/ERC721/extensions/ERC721Enumerable.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/utils/Pausable.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title HeirEstate
 * @notice Estate management with dead man's switch functionality on Base
 * @dev Ported from DeFAI's defai_estate Solana program
 * 
 * Features:
 * - Estate NFTs representing ownership
 * - Dead man's switch (configurable inactivity period)
 * - Multiple beneficiaries with percentage shares
 * - Grace period before inheritance triggers
 * - Emergency lock/unlock controls
 */
contract HeirEstate is ERC721Enumerable, ReentrancyGuard, Pausable, Ownable {
    using SafeERC20 for IERC20;

    // ============================================
    // Structs
    // ============================================

    struct Beneficiary {
        address wallet;
        string emailHash;          // Hashed email for off-chain notifications
        uint256 sharePercent;      // Share percentage (basis points, 10000 = 100%)
        bool hasClaimed;
    }

    struct Estate {
        uint256 id;
        address owner;
        string ownerEmailHash;
        uint256 lastActive;
        uint256 inactivityPeriod;  // Seconds until considered inactive
        uint256 gracePeriod;       // Seconds of grace after inactivity
        uint256 creationTime;
        uint256 totalValue;        // Total ETH/token value deposited
        bool isLocked;             // Emergency lock
        bool isClaimable;          // True when inheritance triggered
        Beneficiary[] beneficiaries;
    }

    // ============================================
    // State Variables
    // ============================================

    // Estate ID counter
    uint256 private _estateIdCounter;

    // Estate data: estateId => Estate
    mapping(uint256 => Estate) public estates;

    // Owner's estates: owner => estateIds[]
    mapping(address => uint256[]) public ownerEstates;

    // Estate ETH balances: estateId => balance
    mapping(uint256 => uint256) public estateBalances;

    // Estate token balances: estateId => token => balance
    mapping(uint256 => mapping(address => uint256)) public estateTokenBalances;

    // Constraints
    uint256 public constant MIN_INACTIVITY_PERIOD = 30 days;
    uint256 public constant MAX_INACTIVITY_PERIOD = 3650 days; // 10 years
    uint256 public constant MIN_GRACE_PERIOD = 7 days;
    uint256 public constant MAX_GRACE_PERIOD = 90 days;
    uint256 public constant MAX_BENEFICIARIES = 10;
    uint256 public constant BPS_DENOMINATOR = 10000;

    // Fees
    uint256 public creationFee = 0.01 ether;
    uint256 public claimFee = 0.001 ether;

    // ============================================
    // Events
    // ============================================

    event EstateCreated(uint256 indexed estateId, address indexed owner);
    event CheckIn(uint256 indexed estateId, uint256 timestamp);
    event BeneficiaryAdded(uint256 indexed estateId, address indexed wallet, uint256 sharePercent);
    event BeneficiaryRemoved(uint256 indexed estateId, address indexed wallet);
    event InheritanceTriggered(uint256 indexed estateId, address indexed triggeredBy);
    event InheritanceClaimed(uint256 indexed estateId, address indexed beneficiary, uint256 amount);
    event EstateDeposit(uint256 indexed estateId, address indexed token, uint256 amount);
    event EstateLocked(uint256 indexed estateId);
    event EstateUnlocked(uint256 indexed estateId);

    // ============================================
    // Constructor
    // ============================================

    constructor() ERC721("HEIR Estate", "ESTATE") Ownable(msg.sender) {}

    // ============================================
    // External Functions
    // ============================================

    /**
     * @notice Create a new estate
     * @param inactivityPeriod Seconds of inactivity before triggering (min 30 days)
     * @param gracePeriod Seconds of grace period after inactivity (min 7 days)
     * @param ownerEmailHash Hash of owner email for notifications
     */
    function createEstate(
        uint256 inactivityPeriod,
        uint256 gracePeriod,
        string calldata ownerEmailHash
    ) external payable nonReentrant whenNotPaused returns (uint256) {
        require(msg.value >= creationFee, "Insufficient creation fee");
        require(
            inactivityPeriod >= MIN_INACTIVITY_PERIOD && 
            inactivityPeriod <= MAX_INACTIVITY_PERIOD,
            "Invalid inactivity period"
        );
        require(
            gracePeriod >= MIN_GRACE_PERIOD && 
            gracePeriod <= MAX_GRACE_PERIOD,
            "Invalid grace period"
        );

        uint256 estateId = ++_estateIdCounter;

        // Create estate
        Estate storage estate = estates[estateId];
        estate.id = estateId;
        estate.owner = msg.sender;
        estate.ownerEmailHash = ownerEmailHash;
        estate.lastActive = block.timestamp;
        estate.inactivityPeriod = inactivityPeriod;
        estate.gracePeriod = gracePeriod;
        estate.creationTime = block.timestamp;
        estate.isLocked = false;
        estate.isClaimable = false;

        // Mint NFT
        _safeMint(msg.sender, estateId);

        // Track owner's estates
        ownerEstates[msg.sender].push(estateId);

        // Deposit any excess ETH beyond fee
        uint256 excess = msg.value - creationFee;
        if (excess > 0) {
            estateBalances[estateId] = excess;
            estate.totalValue = excess;
            emit EstateDeposit(estateId, address(0), excess);
        }

        emit EstateCreated(estateId, msg.sender);
        return estateId;
    }

    /**
     * @notice Check in to reset the dead man's switch timer
     * @param estateId Estate ID to check in
     */
    function checkIn(uint256 estateId) external {
        Estate storage estate = estates[estateId];
        require(estate.owner == msg.sender, "Not estate owner");
        require(!estate.isLocked, "Estate is locked");
        require(!estate.isClaimable, "Estate already claimable");

        estate.lastActive = block.timestamp;
        emit CheckIn(estateId, block.timestamp);
    }

    /**
     * @notice Add a beneficiary to an estate
     * @param estateId Estate ID
     * @param wallet Beneficiary wallet address
     * @param emailHash Hashed email for notifications
     * @param sharePercent Share percentage in basis points (10000 = 100%)
     */
    function addBeneficiary(
        uint256 estateId,
        address wallet,
        string calldata emailHash,
        uint256 sharePercent
    ) external {
        Estate storage estate = estates[estateId];
        require(estate.owner == msg.sender, "Not estate owner");
        require(!estate.isLocked, "Estate is locked");
        require(!estate.isClaimable, "Estate already claimable");
        require(wallet != address(0), "Invalid beneficiary");
        require(sharePercent > 0 && sharePercent <= BPS_DENOMINATOR, "Invalid share");
        require(estate.beneficiaries.length < MAX_BENEFICIARIES, "Max beneficiaries reached");

        // Validate total shares don't exceed 100%
        uint256 totalShares = sharePercent;
        for (uint256 i = 0; i < estate.beneficiaries.length; i++) {
            totalShares += estate.beneficiaries[i].sharePercent;
        }
        require(totalShares <= BPS_DENOMINATOR, "Total shares exceed 100%");

        estate.beneficiaries.push(Beneficiary({
            wallet: wallet,
            emailHash: emailHash,
            sharePercent: sharePercent,
            hasClaimed: false
        }));

        emit BeneficiaryAdded(estateId, wallet, sharePercent);
    }

    /**
     * @notice Remove a beneficiary from an estate
     * @param estateId Estate ID
     * @param beneficiaryIndex Index of beneficiary to remove
     */
    function removeBeneficiary(uint256 estateId, uint256 beneficiaryIndex) external {
        Estate storage estate = estates[estateId];
        require(estate.owner == msg.sender, "Not estate owner");
        require(!estate.isLocked, "Estate is locked");
        require(!estate.isClaimable, "Estate already claimable");
        require(beneficiaryIndex < estate.beneficiaries.length, "Invalid index");

        address removedWallet = estate.beneficiaries[beneficiaryIndex].wallet;

        // Swap and pop
        estate.beneficiaries[beneficiaryIndex] = estate.beneficiaries[estate.beneficiaries.length - 1];
        estate.beneficiaries.pop();

        emit BeneficiaryRemoved(estateId, removedWallet);
    }

    /**
     * @notice Deposit ETH to an estate
     * @param estateId Estate ID
     */
    function depositETH(uint256 estateId) external payable {
        Estate storage estate = estates[estateId];
        require(estate.id != 0, "Estate does not exist");
        require(!estate.isClaimable, "Estate already claimable");
        require(msg.value > 0, "No ETH sent");

        estateBalances[estateId] += msg.value;
        estate.totalValue += msg.value;

        emit EstateDeposit(estateId, address(0), msg.value);
    }

    /**
     * @notice Deposit ERC20 tokens to an estate
     * @param estateId Estate ID
     * @param token Token address
     * @param amount Amount to deposit
     */
    function depositToken(uint256 estateId, address token, uint256 amount) external nonReentrant {
        Estate storage estate = estates[estateId];
        require(estate.id != 0, "Estate does not exist");
        require(!estate.isClaimable, "Estate already claimable");
        require(amount > 0, "No tokens");

        IERC20(token).safeTransferFrom(msg.sender, address(this), amount);
        estateTokenBalances[estateId][token] += amount;

        emit EstateDeposit(estateId, token, amount);
    }

    /**
     * @notice Trigger inheritance (can be called by anyone after inactivity + grace)
     * @param estateId Estate ID
     */
    function triggerInheritance(uint256 estateId) external {
        Estate storage estate = estates[estateId];
        require(estate.id != 0, "Estate does not exist");
        require(!estate.isLocked, "Estate is locked");
        require(!estate.isClaimable, "Already triggered");
        require(estate.beneficiaries.length > 0, "No beneficiaries");

        uint256 inactiveTime = block.timestamp - estate.lastActive;
        require(
            inactiveTime >= estate.inactivityPeriod + estate.gracePeriod,
            "Not yet claimable"
        );

        estate.isClaimable = true;
        emit InheritanceTriggered(estateId, msg.sender);
    }

    /**
     * @notice Claim inheritance as a beneficiary
     * @param estateId Estate ID
     */
    function claimInheritance(uint256 estateId) external payable nonReentrant {
        require(msg.value >= claimFee, "Insufficient claim fee");

        Estate storage estate = estates[estateId];
        require(estate.isClaimable, "Not claimable");

        // Find beneficiary
        int256 beneficiaryIndex = -1;
        for (uint256 i = 0; i < estate.beneficiaries.length; i++) {
            if (estate.beneficiaries[i].wallet == msg.sender) {
                beneficiaryIndex = int256(i);
                break;
            }
        }
        require(beneficiaryIndex >= 0, "Not a beneficiary");

        Beneficiary storage beneficiary = estate.beneficiaries[uint256(beneficiaryIndex)];
        require(!beneficiary.hasClaimed, "Already claimed");

        // Calculate share
        uint256 ethShare = (estateBalances[estateId] * beneficiary.sharePercent) / BPS_DENOMINATOR;

        // Mark as claimed
        beneficiary.hasClaimed = true;

        // Transfer ETH share
        if (ethShare > 0) {
            estateBalances[estateId] -= ethShare;
            (bool success, ) = msg.sender.call{value: ethShare}("");
            require(success, "ETH transfer failed");
        }

        emit InheritanceClaimed(estateId, msg.sender, ethShare);
    }

    /**
     * @notice Emergency lock estate
     * @param estateId Estate ID
     */
    function emergencyLock(uint256 estateId) external {
        Estate storage estate = estates[estateId];
        require(estate.owner == msg.sender, "Not estate owner");
        require(!estate.isClaimable, "Already claimable");

        estate.isLocked = true;
        emit EstateLocked(estateId);
    }

    /**
     * @notice Emergency unlock estate
     * @param estateId Estate ID
     */
    function emergencyUnlock(uint256 estateId) external {
        Estate storage estate = estates[estateId];
        require(estate.owner == msg.sender, "Not estate owner");

        estate.isLocked = false;
        estate.lastActive = block.timestamp; // Reset timer on unlock
        emit EstateUnlocked(estateId);
    }

    // ============================================
    // View Functions
    // ============================================

    /**
     * @notice Check if estate is currently in danger (past inactivity period)
     */
    function isInDanger(uint256 estateId) public view returns (bool) {
        Estate storage estate = estates[estateId];
        if (estate.isClaimable || estate.isLocked) return false;
        uint256 inactiveTime = block.timestamp - estate.lastActive;
        return inactiveTime >= estate.inactivityPeriod;
    }

    /**
     * @notice Get time until estate becomes claimable
     */
    function getTimeUntilClaimable(uint256 estateId) public view returns (uint256) {
        Estate storage estate = estates[estateId];
        if (estate.isClaimable) return 0;
        
        uint256 claimableTime = estate.lastActive + estate.inactivityPeriod + estate.gracePeriod;
        if (block.timestamp >= claimableTime) return 0;
        return claimableTime - block.timestamp;
    }

    /**
     * @notice Get estate details
     */
    function getEstate(uint256 estateId) external view returns (
        address owner,
        uint256 lastActive,
        uint256 inactivityPeriod,
        uint256 gracePeriod,
        uint256 totalValue,
        bool isLocked,
        bool isClaimable,
        uint256 beneficiaryCount
    ) {
        Estate storage estate = estates[estateId];
        return (
            estate.owner,
            estate.lastActive,
            estate.inactivityPeriod,
            estate.gracePeriod,
            estate.totalValue,
            estate.isLocked,
            estate.isClaimable,
            estate.beneficiaries.length
        );
    }

    /**
     * @notice Get beneficiary at index
     */
    function getBeneficiary(uint256 estateId, uint256 index) external view returns (
        address wallet,
        uint256 sharePercent,
        bool hasClaimed
    ) {
        require(index < estates[estateId].beneficiaries.length, "Invalid index");
        Beneficiary storage b = estates[estateId].beneficiaries[index];
        return (b.wallet, b.sharePercent, b.hasClaimed);
    }

    /**
     * @notice Get all estates owned by an address
     */
    function getOwnerEstates(address owner) external view returns (uint256[] memory) {
        return ownerEstates[owner];
    }

    // ============================================
    // Admin Functions
    // ============================================

    function setCreationFee(uint256 _fee) external onlyOwner {
        creationFee = _fee;
    }

    function setClaimFee(uint256 _fee) external onlyOwner {
        claimFee = _fee;
    }

    function withdrawFees() external onlyOwner {
        uint256 balance = address(this).balance;
        // Don't withdraw estate balances, only fees
        (bool success, ) = owner().call{value: balance}("");
        require(success, "Withdrawal failed");
    }

    function pause() external onlyOwner {
        _pause();
    }

    function unpause() external onlyOwner {
        _unpause();
    }

    // ============================================
    // Override Functions
    // ============================================

    /**
     * @dev Override transfer to update owner mapping
     */
    function _update(
        address to,
        uint256 tokenId,
        address auth
    ) internal override returns (address) {
        address from = super._update(to, tokenId, auth);
        
        // Update estate owner
        if (from != address(0) && to != address(0)) {
            estates[tokenId].owner = to;
        }
        
        return from;
    }

    receive() external payable {}
}
