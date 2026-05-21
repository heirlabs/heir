import { calculateIslamicShares } from '../templates/islamicLaw.js';
import { calculateJewishShares } from '../templates/jewishLaw.js';
import { calculateChristianShares } from '../templates/christianLaw.js';
import { calculateHinduShares } from '../templates/hinduLaw.js';
import { calculateChineseShares } from '../templates/chineseLaw.js';
import { calculateJapaneseShares } from '../templates/japaneseLaw.js';
import { calculateAfricanShares } from '../templates/africanLaw.js';
import { calculateIndigenousShares } from '../templates/indigenousLaw.js';
import { calculateCommonLawDistribution } from '../templates/commonLaw.js';
import { calculateCivilLawDistribution } from '../templates/civilLaw.js';
import { calculateBrazilShares } from '../templates/jurisdictions/brazil.js';
import { calculateFranceShares } from '../templates/jurisdictions/france.js';
import { calculateUSAShares } from '../templates/jurisdictions/usa.js';
import { loadJurisdictionRules, extractForcedHeirship, getLegalSystemFromRules } from '../services/jurisdictionLoader.js';
import { calculateMultiReligionDistribution, validateMultiReligionTemplate } from '../services/multiReligionDistributor.js';
import jsSha3 from 'js-sha3';
const { keccak256 } = jsSha3;
import { readFileSync } from 'fs';
import path, { join } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load legal systems map
let countryLegalSystems = {};
try {
  const data = readFileSync(join(__dirname, '../data/country_legal_systems.json'), 'utf8');
  countryLegalSystems = JSON.parse(data);
} catch (e) {
  console.warn("Warning: Could not load country_legal_systems.json", e.message);
}

function getJurisdictionType(jurisdictionId) {
  if (!jurisdictionId) return 'common'; // Default
  
  // Direct match
  if (countryLegalSystems[jurisdictionId]) return countryLegalSystems[jurisdictionId];
  
  // USA states fallback
  if (jurisdictionId.startsWith('usa')) return 'common';
  
  return countryLegalSystems['default'] || 'civil';
}

import { 
  generateSecurityReport, 
  validateInputSecurity, 
  generateContractHash,
  analyzeEntryPoints,
  checkSpecificationCompliance 
} from '../services/contractSecurityValidator.js';

export function generateSolidityContract(input) {
  const { blockchain, ownerAddress, beneficiaries, assets, inheritanceTemplate, deadMansSwitch, useOracle, jurisdiction, ownership } = input;

  // #region agent log
  console.log('[DEBUG][C,D] solidity-entry:', JSON.stringify({templateType:inheritanceTemplate?.type,templateParams:inheritanceTemplate?.params,beneficiaryAddresses:beneficiaries?.map(b=>b.address),jurisdiction,ownershipMode:ownership?.mode}));
  // #endregion
  
  // Validate input security before generation
  const securityIssues = validateInputSecurity(input);
  if (securityIssues.length > 0) {
    console.warn('[Security] Input validation issues:', securityIssues);
  }
  
  // Determine ownership mode (default to single if not specified)
  const isMultisig = ownership?.mode === 'multisig' && ownership?.signers?.length > 0;
  const signers = isMultisig ? ownership.signers : [ownerAddress];
  const threshold = isMultisig ? (ownership.threshold || 1) : 1;

  // Check if multi-religion / combined mode
  const isCombinedMode = inheritanceTemplate?.combinedMode === true;
  let distribution;
  let distributionPools = [];
  
  if (isCombinedMode) {
    // Validate multi-religion template
    const validation = validateMultiReligionTemplate(inheritanceTemplate);
    if (!validation.isValid) {
      console.warn('[Solidity] Multi-religion template validation errors:', validation.errors);
    }
    
    // Calculate combined distribution using multi-religion service
    const multiResult = calculateMultiReligionDistribution(beneficiaries, inheritanceTemplate, jurisdiction);
    distribution = multiResult.combined;
    distributionPools = multiResult.pools || [];
    
    console.log('[DEBUG][C] multi-religion-distribution:', JSON.stringify({
      combinedMode: true,
      poolCount: distributionPools.length,
      pools: distributionPools.map(p => ({ type: p.ruleType, allocation: p.allocationBps }))
    }));
  } else {
    // Single template mode - use existing calculation
    distribution = calculateDistribution(beneficiaries, inheritanceTemplate, jurisdiction);
  }
  
  // #region agent log
  console.log('[DEBUG][C] distribution-calculated:', JSON.stringify({distribution,distributionKeys:Object.keys(distribution||{}),distributionValues:Object.values(distribution||{})}));

  const lockupPeriod = deadMansSwitch?.lockupPeriod || 31536000; // Default 1 year

  // Determine which parts to inject based on useOracle flag
  const imports = useOracle 
    ? `import "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";` 
    : ``;
    
  const oracleVariables = useOracle
    ? `    // Oracle configuration for email-based inheritance
    address public oracleAddress;
    mapping(bytes32 => bool) public oracleClaimed; // Prevents replay of claims
    event OracleAddressUpdated(address indexed newOracle);`
    : ``;

  const oracleConstructor = useOracle
    ? `        oracleAddress = msg.sender; // Deployer is initially the oracle, can be changed`
    : ``;

  // Generate oracle functions based on ownership mode
  const oracleFunctionsGenerator = (isMultisigMode) => {
    if (!useOracle) return '';
    
    const setOracleFunction = isMultisigMode ? `    /**
     * @notice Propose oracle address update (multisig)
     */
    function proposeSetOracle(address _newOracle) external onlyOwners returns (uint256) {
        require(_newOracle != address(0), "Invalid oracle address");
        bytes32 actionHash = keccak256(abi.encodePacked("setOracle", _newOracle));
        return createProposal(actionHash);
    }
    
    /**
     * @notice Execute oracle address update after threshold is met
     */
    function executeSetOracle(uint256 proposalId, address _newOracle) external onlyOwners {
        require(isProposalReady(proposalId), "Not enough confirmations");
        bytes32 actionHash = keccak256(abi.encodePacked("setOracle", _newOracle));
        require(proposals[proposalId].actionHash == actionHash, "Action mismatch");
        
        proposals[proposalId].executed = true;
        emit ProposalExecuted(proposalId);
        
        oracleAddress = _newOracle;
        emit OracleAddressUpdated(_newOracle);
    }` : `    /**
     * @notice Update the authorized oracle address
     * @param _newOracle The new oracle address
     */
    function setOracle(address _newOracle) external onlyOwner {
        require(_newOracle != address(0), "Invalid oracle address");
        oracleAddress = _newOracle;
        emit OracleAddressUpdated(_newOracle);
    }`;

    return `${setOracleFunction}

    /**
     * @notice Claim inheritance using an email-verified signature from the oracle
     * @dev Verifies that the oracle has authorized msg.sender to claim on behalf of the email hash
     * @param emailHash Keccak256 hash of the beneficiary's email
     * @param signature Signature from the oracle authorizing this claim
     */
    function claimByEmail(bytes32 emailHash, bytes calldata signature) external nonReentrant onlyWhenActive onlyAfterLockup {`;
  };

  const oracleFunctions = useOracle
    ? oracleFunctionsGenerator(isMultisig) + `
        require(oracleAddress != address(0), "Oracle not set");
        require(!oracleClaimed[emailHash], "Already claimed via oracle");
        
        // Verify signature: signed(emailHash + msg.sender + address(this))
        bytes32 message = keccak256(abi.encodePacked(emailHash, msg.sender, address(this)));
        bytes32 ethSignedMessageHash = ECDSA.toEthSignedMessageHash(message);
        
        address signer = ECDSA.recover(ethSignedMessageHash, signature);
        require(signer == oracleAddress, "Invalid oracle signature");
        
        // Mark as claimed to prevent replay
        oracleClaimed[emailHash] = true;
        
        // Execute Claim
        uint256 share = emailNativeShares[emailHash];
        require(share > 0, "No share allocated for this email");

        uint256 balance = address(this).balance;
        uint256 amount = (balance * share) / 10000; // Basis points
        
        if (amount > 0) {
            (bool success, ) = payable(msg.sender).call{value: amount}("");
            require(success, "Native transfer failed");
            emit ClaimExecuted(msg.sender, address(0), amount);
        }
    }` 
    : ``;


  // Generate multisig storage and functions if needed
  const multisigStorage = isMultisig ? `
    // Multisig configuration
    address[] public owners;
    mapping(address => bool) public isOwner;
    uint256 public threshold;
    
    // Proposal tracking for admin actions
    uint256 public proposalCount;
    
    struct Proposal {
        bytes32 actionHash;
        uint256 confirmations;
        bool executed;
        mapping(address => bool) hasConfirmed;
    }
    
    mapping(uint256 => Proposal) public proposals;
    
    event ProposalCreated(uint256 indexed proposalId, bytes32 actionHash, address indexed proposer);
    event ProposalConfirmed(uint256 indexed proposalId, address indexed confirmer);
    event ProposalExecuted(uint256 indexed proposalId);` : '';

  const multisigModifier = isMultisig ? `
    modifier onlyOwners() {
        require(isOwner[msg.sender], "Not an owner");
        _;
    }` : '';

  const multisigFunctions = isMultisig ? `
    /**
     * @notice Create a proposal for an admin action (multisig)
     * @param actionHash Hash of the action to be executed
     * @return proposalId The ID of the created proposal
     */
    function createProposal(bytes32 actionHash) internal returns (uint256) {
        uint256 proposalId = proposalCount++;
        Proposal storage proposal = proposals[proposalId];
        proposal.actionHash = actionHash;
        proposal.confirmations = 1; // Proposer auto-confirms
        proposal.hasConfirmed[msg.sender] = true;
        
        emit ProposalCreated(proposalId, actionHash, msg.sender);
        emit ProposalConfirmed(proposalId, msg.sender);
        
        return proposalId;
    }
    
    /**
     * @notice Confirm a pending proposal
     * @param proposalId The ID of the proposal to confirm
     */
    function confirmProposal(uint256 proposalId) external onlyOwners {
        Proposal storage proposal = proposals[proposalId];
        require(!proposal.executed, "Already executed");
        require(!proposal.hasConfirmed[msg.sender], "Already confirmed");
        
        proposal.hasConfirmed[msg.sender] = true;
        proposal.confirmations++;
        
        emit ProposalConfirmed(proposalId, msg.sender);
    }
    
    /**
     * @notice Check if a proposal has reached threshold
     * @param proposalId The ID of the proposal
     */
    function isProposalReady(uint256 proposalId) public view returns (bool) {
        return proposals[proposalId].confirmations >= threshold && !proposals[proposalId].executed;
    }
    
    /**
     * @notice Get proposal details
     * @param proposalId The ID of the proposal
     */
    function getProposal(uint256 proposalId) external view returns (bytes32 actionHash, uint256 confirmations, bool executed) {
        Proposal storage p = proposals[proposalId];
        return (p.actionHash, p.confirmations, p.executed);
    }` : '';

  // Generate contract inheritance clause based on ownership mode
  const contractInheritance = isMultisig 
    ? 'contract InheritanceContract is ReentrancyGuard {'
    : 'contract InheritanceContract is Ownable, ReentrancyGuard {';

  const ownableImport = isMultisig ? '' : `import "@openzeppelin/contracts/access/Ownable.sol";`;

  // Generate template description for contract comments
  const templateDescription = isCombinedMode
    ? `${inheritanceTemplate.primary?.type} (${inheritanceTemplate.primary?.allocation}%) + ${inheritanceTemplate.secondary?.type} (${inheritanceTemplate.secondary?.allocation}%)`
    : inheritanceTemplate.type;

  // Generate distribution pools storage for multi-religion mode
  const distributionPoolsStorage = isCombinedMode && distributionPools.length > 0 ? `
    // Multi-Religion Distribution Pools
    struct DistributionPool {
        string ruleType;           // e.g., "islamic-faraid", "jewish-halacha"
        uint256 allocationBps;     // Allocation in basis points (e.g., 6700 = 67%)
    }
    
    DistributionPool[] public distributionPools;
    mapping(uint256 => mapping(address => uint256)) public poolShares; // poolIndex => address => share
    
    event PoolDistributionClaimed(address indexed beneficiary, uint256 indexed poolIndex, uint256 amount);` : '';

  // Generate distribution pools initialization for constructor
  const distributionPoolsInit = isCombinedMode && distributionPools.length > 0 
    ? distributionPools.map((pool, idx) => `
        // Initialize pool ${idx}: ${pool.ruleType} (${pool.allocationBps / 100}%)
        distributionPools.push(DistributionPool({ ruleType: "${pool.ruleType}", allocationBps: ${pool.allocationBps} }));`).join('\n')
    : '';

  // Generate contract code following h3irs/protocol patterns
  const contractCode = `// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

${ownableImport}
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC721/IERC721.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
${imports}

/**
 * @title Inheritance Smart Contract
 * @notice This contract manages the distribution of digital assets according to ${templateDescription} inheritance rules (${jurisdiction || 'Global'})
 * @dev Generated by Inheritance Contract Builder - No-Code Platform
 * @dev Following h3irs/protocol patterns for ERC6551 module support and timer-based inheritance
 *${isCombinedMode ? `
 * @dev MULTI-RELIGION MODE: Distribution split across ${distributionPools.length} pools` : ''}${isMultisig ? `
 * @dev MULTISIG ENABLED: ${threshold}-of-${signers.length} approvals required for admin actions` : ''}
 * 
 * User Flow:
 * 1. Owner approves this contract (approveForAll = true) for ERC721 NFTs/ERC6551 modules
 * 2. Owner calls setModule() to set beneficiary and timer for each NFT/module
 * 3. Owner must call resetModule() before timer expires to reset the timer
 * 4. If timer expires, beneficiary or anyone can call claimModule() to transfer the NFT/module
 * 
 * Limitations:
 * - Owner can revoke approval (approveForAll = false) making contract ineffective
 * - Owner can transfer NFT to someone else, making contract ineffective for that NFT
 * - New owner must setModule() or claimModule() to use contract with their settings
 */
${contractInheritance}
    // Following h3irs/protocol pattern: Module configuration per NFT tokenId
    struct ModuleConfig {
        address beneficiary;      // Beneficiary address
        uint256 timer;            // Timer duration in seconds
        uint256 lastReset;        // Timestamp of last reset
        bool isActive;            // Whether module is active
    }

    // Mapping: NFT contract address => tokenId => ModuleConfig
    mapping(address => mapping(uint256 => ModuleConfig)) public modules;
    
    // Traditional contract-based inheritance (for non-NFT assets)
    struct Beneficiary {
        address beneficiaryAddress;
        bytes32 emailHash;   // Added for Oracle-based claims
        uint256 nativeShare; // Share of native currency (ETH, MATIC, etc.) in basis points
        mapping(address => uint256) tokenShares; // ERC-20 token shares in basis points
        bool hasClaimed;
    }

    mapping(address => Beneficiary) public beneficiaries;
    // Additional mapping for email lookups if Oracle mode is enabled
    mapping(bytes32 => address) public emailToAddress; 
    mapping(bytes32 => uint256) public emailNativeShares;
    
    address[] public beneficiaryAddresses;
    
    ${oracleVariables}
    ${multisigStorage}
    ${distributionPoolsStorage}
    
    uint256 public defaultLockupPeriod; // Default timer for traditional inheritance
    uint256 public lastOwnerActivity;   // Timestamp of last owner activity
    bool public isActive;
    bool public isTerminated;

    // Events following h3irs/protocol pattern
    event ModuleSet(
        address indexed nftContract,
        uint256 indexed tokenId,
        address indexed beneficiary,
        uint256 timer
    );
    
    event ModuleReset(
        address indexed nftContract,
        uint256 indexed tokenId,
        uint256 newTimer,
        uint256 timestamp
    );
    
    event ModuleClaimed(
        address indexed nftContract,
        uint256 indexed tokenId,
        address indexed beneficiary,
        address claimer
    );
    
    event BeneficiaryAdded(address indexed beneficiary, uint256 nativeShare);
    event AssetDeposited(address indexed asset, uint256 amount, uint256 tokenId, bool isNFT);
    event ClaimExecuted(address indexed beneficiary, address indexed asset, uint256 amount);
    event ContractTerminated();
    event OwnerActivityUpdated(uint256 timestamp);

    modifier onlyWhenActive() {
        require(isActive && !isTerminated, "Contract is not active");
        _;
    }

    modifier onlyAfterLockup() {
        require(
            block.timestamp >= lastOwnerActivity + defaultLockupPeriod,
            "Lockup period has not elapsed"
        );
        _;
    }
    ${multisigModifier}

    /**
     * @notice Constructor initializes the inheritance contract
     * @param _lockupPeriod Default time in seconds before beneficiaries can claim (dead man's switch timeout)${isMultisig ? '' : `
     * @param _owner The address that will own this contract`}
     */
    ${isMultisig ? `constructor(uint256 _lockupPeriod, address[] memory _owners, uint256 _threshold) {
        require(_owners.length > 0, "Owners required");
        require(_threshold > 0 && _threshold <= _owners.length, "Invalid threshold");
        
        for (uint256 i = 0; i < _owners.length; i++) {
            address o = _owners[i];
            require(o != address(0), "Invalid owner");
            require(!isOwner[o], "Duplicate owner");
            isOwner[o] = true;
            owners.push(o);
        }
        threshold = _threshold;` : `constructor(uint256 _lockupPeriod, address _owner) Ownable(_owner) {`}
        defaultLockupPeriod = _lockupPeriod;
        lastOwnerActivity = block.timestamp;
        isActive = true;
        isTerminated = false;

        // Initialize beneficiaries for traditional inheritance
        ${generateBeneficiaryInitialization(beneficiaries, distribution, useOracle)}
        ${distributionPoolsInit}
        ${oracleConstructor}
    }
    ${multisigFunctions}

    /**
     * @notice Set module configuration for an ERC721 NFT/ERC6551 module
     * @dev Following h3irs/protocol setModule pattern
     * @dev Owner must have approved this contract (approveForAll = true)
     * @param nftContract Address of the ERC721 NFT contract (or ERC6551 module)
     * @param tokenId Token ID of the NFT/module
     * @param beneficiary Address of the beneficiary who will receive the NFT
     * @param timer Timer duration in seconds (owner must reset before this expires)
     */
    function setModule(
        address nftContract,
        uint256 tokenId,
        address beneficiary,
        uint256 timer
    ) external onlyWhenActive {
        require(beneficiary != address(0), "Invalid beneficiary");
        require(timer > 0, "Timer must be greater than 0");
        
        IERC721 nft = IERC721(nftContract);
        require(nft.ownerOf(tokenId) == msg.sender, "Not the owner of this NFT");
        require(
            nft.isApprovedForAll(msg.sender, address(this)),
            "Contract not approved for this NFT"
        );
        
        // Check if timer has expired - if so, cannot set new module
        ModuleConfig storage config = modules[nftContract][tokenId];
        if (config.isActive && config.lastReset > 0) {
            require(
                block.timestamp < config.lastReset + config.timer,
                "Previous timer expired - must claim first"
            );
        }
        
        config.beneficiary = beneficiary;
        config.timer = timer;
        config.lastReset = block.timestamp;
        config.isActive = true;
        
        emit ModuleSet(nftContract, tokenId, beneficiary, timer);
    }

    /**
     * @notice Reset the timer for a module (check-in function)
     * @dev Following h3irs/protocol resetModule pattern
     * @dev Owner can optionally change the timer duration
     * @param nftContract Address of the ERC721 NFT contract
     * @param tokenId Token ID of the NFT/module
     * @param newTimer Optional new timer duration (0 to keep current timer)
     */
    function resetModule(
        address nftContract,
        uint256 tokenId,
        uint256 newTimer
    ) external onlyWhenActive {
        ModuleConfig storage config = modules[nftContract][tokenId];
        require(config.isActive, "Module not set");
        
        IERC721 nft = IERC721(nftContract);
        require(nft.ownerOf(tokenId) == msg.sender, "Not the owner of this NFT");
        
        // Update timer if new timer is provided
        if (newTimer > 0) {
            config.timer = newTimer;
        }
        
        config.lastReset = block.timestamp;
        
        emit ModuleReset(nftContract, tokenId, config.timer, block.timestamp);
    }

    /**
     * @notice Claim module after timer expires
     * @dev Following h3irs/protocol claimModule pattern
     * @dev Anyone can call this (allows bots to claim on behalf of beneficiary)
     * @param nftContract Address of the ERC721 NFT contract
     * @param tokenId Token ID of the NFT/module
     * @param beneficiary Address of the beneficiary (must match module config)
     */
    function claimModule(
        address nftContract,
        uint256 tokenId,
        address beneficiary
    ) external nonReentrant onlyWhenActive {
        ModuleConfig storage config = modules[nftContract][tokenId];
        require(config.isActive, "Module not set");
        require(config.beneficiary == beneficiary, "Beneficiary mismatch");
        require(
            block.timestamp >= config.lastReset + config.timer,
            "Timer has not expired"
        );
        
        IERC721 nft = IERC721(nftContract);
        address currentOwner = nft.ownerOf(tokenId);
        require(
            nft.isApprovedForAll(currentOwner, address(this)),
            "Contract not approved for this NFT"
        );
        
        // Transfer NFT to beneficiary
        nft.safeTransferFrom(currentOwner, beneficiary, tokenId);
        
        // Deactivate module
        config.isActive = false;
        
        emit ModuleClaimed(nftContract, tokenId, beneficiary, msg.sender);
    }

    ${isMultisig ? `/**
     * @notice Propose updating beneficiaries (multisig - step 1)
     * @dev Creates a proposal that needs threshold confirmations
     */
    function proposeUpdateBeneficiaries(
        address[] memory _addresses,
        uint256[] memory _nativeShares
    ) external onlyOwners onlyWhenActive returns (uint256) {
        require(_addresses.length == _nativeShares.length, "Arrays length mismatch");
        bytes32 actionHash = keccak256(abi.encodePacked("updateBeneficiaries", _addresses, _nativeShares));
        return createProposal(actionHash);
    }
    
    /**
     * @notice Execute beneficiary update after threshold is met (multisig - step 2)
     */
    function executeUpdateBeneficiaries(
        uint256 proposalId,
        address[] memory _addresses,
        uint256[] memory _nativeShares
    ) external onlyOwners onlyWhenActive {
        require(isProposalReady(proposalId), "Not enough confirmations");
        bytes32 actionHash = keccak256(abi.encodePacked("updateBeneficiaries", _addresses, _nativeShares));
        require(proposals[proposalId].actionHash == actionHash, "Action mismatch");
        
        proposals[proposalId].executed = true;
        emit ProposalExecuted(proposalId);
        
        // Reset dead man's switch
        lastOwnerActivity = block.timestamp;
        emit OwnerActivityUpdated(block.timestamp);

        // Update beneficiaries
        for (uint256 i = 0; i < _addresses.length; i++) {
            if (beneficiaries[_addresses[i]].beneficiaryAddress == address(0)) {
                beneficiaryAddresses.push(_addresses[i]);
            }
            beneficiaries[_addresses[i]].beneficiaryAddress = _addresses[i];
            beneficiaries[_addresses[i]].nativeShare = _nativeShares[i];
            emit BeneficiaryAdded(_addresses[i], _nativeShares[i]);
        }
    }` : `/**
     * @notice Update beneficiaries for traditional contract-based inheritance
     * @dev This function resets the dead man's switch timer
     */
    function updateBeneficiaries(
        address[] memory _addresses,
        uint256[] memory _nativeShares
    ) external onlyOwner onlyWhenActive {
        require(_addresses.length == _nativeShares.length, "Arrays length mismatch");
        
        // Reset dead man's switch
        lastOwnerActivity = block.timestamp;
        emit OwnerActivityUpdated(block.timestamp);

        // Update beneficiaries
        for (uint256 i = 0; i < _addresses.length; i++) {
            if (beneficiaries[_addresses[i]].beneficiaryAddress == address(0)) {
                beneficiaryAddresses.push(_addresses[i]);
            }
            beneficiaries[_addresses[i]].beneficiaryAddress = _addresses[i];
            beneficiaries[_addresses[i]].nativeShare = _nativeShares[i];
            emit BeneficiaryAdded(_addresses[i], _nativeShares[i]);
        }
    }`}

    /**
     * @notice Claim native currency allocation (traditional inheritance)
     * @dev Can only be called after the lockup period has elapsed
     */
    function claim() external nonReentrant onlyWhenActive onlyAfterLockup {
        Beneficiary storage beneficiary = beneficiaries[msg.sender];
        require(beneficiary.beneficiaryAddress != address(0), "Not a beneficiary");
        require(!beneficiary.hasClaimed, "Already claimed");

        // Transfer native currency
        if (beneficiary.nativeShare > 0) {
            uint256 balance = address(this).balance;
            uint256 share = (balance * beneficiary.nativeShare) / 10000; // Basis points
            if (share > 0) {
                (bool success, ) = payable(msg.sender).call{value: share}("");
                require(success, "Native transfer failed");
                emit ClaimExecuted(msg.sender, address(0), share);
            }
        }

        // Mark as claimed
        beneficiary.hasClaimed = true;
    }
    
    ${oracleFunctions}

    /**
     * @notice Claim specific ERC-20 tokens (traditional inheritance)
     * @param tokenAddress The address of the ERC-20 token contract
     */
    function claimToken(address tokenAddress) external nonReentrant onlyWhenActive onlyAfterLockup {
        Beneficiary storage beneficiary = beneficiaries[msg.sender];
        require(beneficiary.beneficiaryAddress != address(0), "Not a beneficiary");
        
        uint256 share = beneficiary.tokenShares[tokenAddress];
        require(share > 0, "No token share allocated");

        IERC20 token = IERC20(tokenAddress);
        uint256 balance = token.balanceOf(address(this));
        uint256 amount = (balance * share) / 10000; // Basis points
        
        require(amount > 0, "No tokens to claim");
        require(token.transfer(msg.sender, amount), "Token transfer failed");
        
        emit ClaimExecuted(msg.sender, tokenAddress, amount);
    }

    ${isMultisig ? `/**
     * @notice Propose timer reset (multisig - proof of life)
     * @dev Creates a proposal for dead man's switch check-in
     */
    function proposeResetTimer() external onlyOwners onlyWhenActive returns (uint256) {
        bytes32 actionHash = keccak256(abi.encodePacked("resetTimer", block.timestamp / 86400)); // Daily granularity
        return createProposal(actionHash);
    }
    
    /**
     * @notice Execute timer reset after threshold is met
     */
    function executeResetTimer(uint256 proposalId) external onlyOwners onlyWhenActive {
        require(isProposalReady(proposalId), "Not enough confirmations");
        proposals[proposalId].executed = true;
        emit ProposalExecuted(proposalId);
        
        lastOwnerActivity = block.timestamp;
        emit OwnerActivityUpdated(block.timestamp);
    }
    
    /**
     * @notice Propose contract termination (multisig)
     * @dev Creates a proposal for the kill switch
     */
    function proposeTerminateContract() external onlyOwners returns (uint256) {
        bytes32 actionHash = keccak256(abi.encodePacked("terminateContract"));
        return createProposal(actionHash);
    }
    
    /**
     * @notice Execute contract termination after threshold is met
     * @param proposalId The ID of the termination proposal
     * @param recipient Address to receive remaining funds (must be an owner)
     */
    function executeTerminateContract(uint256 proposalId, address recipient) external onlyOwners {
        require(isProposalReady(proposalId), "Not enough confirmations");
        require(isOwner[recipient], "Recipient must be owner");
        bytes32 actionHash = keccak256(abi.encodePacked("terminateContract"));
        require(proposals[proposalId].actionHash == actionHash, "Action mismatch");
        
        proposals[proposalId].executed = true;
        emit ProposalExecuted(proposalId);
        
        isTerminated = true;
        isActive = false;
        
        // Transfer all native currency to specified owner
        uint256 balance = address(this).balance;
        if (balance > 0) {
            (bool success, ) = payable(recipient).call{value: balance}("");
            require(success, "Transfer failed");
        }
        
        emit ContractTerminated();
    }` : `/**
     * @notice Owner can update the dead man's switch timer (check-in for traditional inheritance)
     * @dev Following h3irs/protocol resetModule pattern for traditional assets
     * @dev This resets the lockup period, preventing premature claims
     */
    function resetTimer() external onlyOwner onlyWhenActive {
        lastOwnerActivity = block.timestamp;
        emit OwnerActivityUpdated(block.timestamp);
    }

    /**
     * @notice Owner can terminate the contract and reclaim all assets
     * @dev This is the "kill switch" function
     */
    function terminateContract() external onlyOwner {
        isTerminated = true;
        isActive = false;
        
        // Transfer all native currency back to owner
        uint256 balance = address(this).balance;
        if (balance > 0) {
            (bool success, ) = payable(owner()).call{value: balance}("");
            require(success, "Transfer failed");
        }
        
        emit ContractTerminated();
    }`}

    /**
     * @notice Check if a module is claimable (timer has expired)
     * @param nftContract Address of the ERC721 NFT contract
     * @param tokenId Token ID of the NFT/module
     * @return True if timer has expired and module can be claimed
     */
    function isModuleClaimable(address nftContract, uint256 tokenId) external view returns (bool) {
        ModuleConfig storage config = modules[nftContract][tokenId];
        if (!config.isActive || config.lastReset == 0) {
            return false;
        }
        return block.timestamp >= config.lastReset + config.timer;
    }

    /**
     * @notice Get time remaining until a module can be claimed
     * @param nftContract Address of the ERC721 NFT contract
     * @param tokenId Token ID of the NFT/module
     * @return Time in seconds until module can be claimed (0 if already claimable)
     */
    function timeUntilModuleClaimable(address nftContract, uint256 tokenId) external view returns (uint256) {
        ModuleConfig storage config = modules[nftContract][tokenId];
        if (!config.isActive || config.lastReset == 0) {
            return type(uint256).max;
        }
        uint256 unlockTime = config.lastReset + config.timer;
        if (block.timestamp >= unlockTime) {
            return 0;
        }
        return unlockTime - block.timestamp;
    }

    /**
     * @notice Get the time remaining until beneficiaries can claim (traditional inheritance)
     * @return Time in seconds until lockup period expires
     */
    function timeUntilClaimable() external view returns (uint256) {
        uint256 unlockTime = lastOwnerActivity + defaultLockupPeriod;
        if (block.timestamp >= unlockTime) {
            return 0;
        }
        return unlockTime - block.timestamp;
    }

    /**
     * @notice Check if the contract is claimable (lockup period has elapsed)
     */
    function isClaimable() external view returns (bool) {
        return block.timestamp >= lastOwnerActivity + defaultLockupPeriod;
    }

    /**
     * @notice Receive function to accept native currency deposits
     */
    receive() external payable {
        emit AssetDeposited(address(0), msg.value, 0, false);
    }
}`;

  const contractInfo = {
    blockchain: 'EVM',
    language: 'Solidity',
    version: '0.8.24',
    features: [
      'ERC6551/ERC721 module support (following h3irs/protocol pattern)',
      'setModule/resetModule/claimModule pattern',
      'Timer-based dead man\'s switch per NFT/module',
      'Anyone can claim (allows bots)',
      'Traditional contract-based inheritance for native currency and tokens',
      'Beneficiary management',
      'Native currency distribution',
      'ERC-20 token distribution',
      'ERC-721 NFT distribution',
      'Owner kill switch',
      'Reentrancy protection',
      ...(isMultisig ? [`Multisig ownership (${threshold}-of-${signers.length})`, 'Proposal-based admin actions'] : []),
      ...(isCombinedMode ? [`Multi-religion distribution (${distributionPools.length} pools)`, 'Combined framework support'] : [])
    ],
    distribution: distribution,
    distributionPools: isCombinedMode ? distributionPools.map(p => ({
      ruleType: p.ruleType,
      allocationBps: p.allocationBps,
      allocationPercent: (p.allocationBps / 100).toFixed(2) + '%'
    })) : [],
    combinedMode: isCombinedMode,
    lockupPeriod: lockupPeriod,
    pattern: 'h3irs/protocol',
    ownership: isMultisig ? { mode: 'multisig', signers, threshold } : { mode: 'single', owner: ownerAddress },
    note: isCombinedMode
      ? `Multi-religion contract: Distribution split across ${distributionPools.length} pools (${distributionPools.map(p => `${p.ruleType}: ${(p.allocationBps/100).toFixed(0)}%`).join(', ')}). Each pool follows its own religious/legal framework.`
      : isMultisig 
        ? `Multisig contract: Admin actions (timer reset, beneficiary updates, termination) require ${threshold} of ${signers.length} owner approvals via propose/confirm/execute pattern. Owner must approve contract (approveForAll = true) for ERC721 NFTs.`
        : 'Owner must approve contract (approveForAll = true) for ERC721 NFTs. Each NFT can have its own beneficiary and timer via setModule().'
  };

  // Generate comprehensive security analysis
  const securityReport = generateSecurityReport(contractCode, {
    distribution,
    ownership: contractInfo.ownership,
    info: contractInfo
  });
  
  // Add entry point analysis
  const entryPoints = analyzeEntryPoints(contractCode);
  
  // Check specification compliance
  const compliance = checkSpecificationCompliance(contractCode, ['inheritance', 'erc20', 'erc721']);
  
  // Generate contract hash for verification
  const contractHash = generateContractHash(contractCode);
  
  // Enhanced contract info with security analysis
  const enhancedInfo = {
    ...contractInfo,
    security: {
      score: securityReport.summary.securityScore,
      issues: {
        critical: securityReport.summary.criticalIssues,
        high: securityReport.summary.highIssues,
        medium: securityReport.summary.mediumIssues,
        low: securityReport.summary.lowIssues
      },
      entryPoints: {
        stateChanging: entryPoints.stateChanging.length,
        privileged: entryPoints.privileged.length,
        external: entryPoints.external.length
      },
      compliance: {
        isCompliant: compliance.compliant,
        missing: compliance.missing
      },
      recommendations: securityReport.recommendations.slice(0, 3), // Top 3 recommendations
      contractHash,
      inputValidation: securityIssues
    }
  };

  return { 
    code: contractCode, 
    info: enhancedInfo,
    securityReport: securityReport 
  };
}

function generateBeneficiaryInitialization(beneficiaries, distribution, useOracle) {
  let code = '';
  
  // #region agent log
  console.log('[DEBUG][D] beneficiary-init-entry:', JSON.stringify({beneficiaryCount:beneficiaries?.length,distributionKeys:Object.keys(distribution||{}),useOracle}));
  // #endregion
  
  beneficiaries.forEach((ben, index) => {
    const address = ben.address;
    const share = distribution[address] || 0;
    
    // #region agent log
    if (index === 0) console.log('[DEBUG][D] beneficiary-processing:', JSON.stringify({index,addressPresent:!!address,address:address?.slice(0,20),share,email:ben.email}));
    // #endregion
    
    if (address) {
        // Wallet-based beneficiary
        code += `beneficiaries[${JSON.stringify(address)}].beneficiaryAddress = ${JSON.stringify(address)};\n        `;
        code += `beneficiaries[${JSON.stringify(address)}].nativeShare = ${share};\n        `;
        code += `beneficiaryAddresses.push(${JSON.stringify(address)});\n        `;
    }
    
    if (useOracle && ben.email) {
        // Email-based beneficiary logic
        // We need to map the email hash to the share, even if they don't have an address yet.
        const emailHash = '0x' + keccak256(ben.email.trim().toLowerCase());
        code += `emailNativeShares[${JSON.stringify(emailHash)}] = ${share};\n        `;
    }
  });
  
  // #region agent log
  console.log('[DEBUG][D] beneficiary-init-done:', JSON.stringify({codeLength:code.length,codeSnippet:code.slice(0,200)}));
  // #endregion
  
  return code;
}

/**
 * Calculate distribution by COMBINING jurisdiction rules with template rules
 * 
 * The combination logic follows international inheritance law principles:
 * 1. Load jurisdiction rules (forced heirship/legitime as mandatory minimum)
 * 2. Apply the chosen template's distribution logic
 * 3. Ensure forced heirs receive AT LEAST their mandatory minimums
 * 4. The template distributes within the "freely disposable" portion
 * 
 * This respects:
 * - Brussels IV Regulation (EU) - choice of law
 * - Lex situs - real estate follows local law
 * - Mandatory local rules (forced heirship cannot be overridden)
 */
function calculateDistribution(beneficiaries, template, jurisdiction) {
  // 1. Load jurisdiction rules from knowledge graph
  const jurisdictionRules = loadJurisdictionRules(jurisdiction);
  const forcedHeirship = extractForcedHeirship(jurisdictionRules);
  
  console.log(`[Distribution] Jurisdiction: ${jurisdiction}, Forced Heirship: ${forcedHeirship.hasForcedHeirship ? forcedHeirship.reservedPortion + '%' : 'None'}`);
  console.log(`[Distribution] Template: ${template.type}`);

  // 2. Calculate template-based distribution first
  let templateDistribution = {};
  
  switch (template.type) {
    case 'islamic-mirth':
    case 'islamic-wasiyyah':
    case 'islamic-waqf':
      templateDistribution = calculateIslamicShares(beneficiaries, template.params);
      break;
    case 'jewish':
      templateDistribution = calculateJewishShares(beneficiaries, template.params);
      break;
    case 'christian':
      templateDistribution = calculateChristianShares(beneficiaries, template.params);
      break;
    case 'hindu':
      templateDistribution = calculateHinduShares(beneficiaries, template.params);
      break;
    case 'chinese':
      templateDistribution = calculateChineseShares(beneficiaries, template.params);
      break;
    case 'japanese':
      templateDistribution = calculateJapaneseShares(beneficiaries, template.params);
      break;
    case 'african':
      templateDistribution = calculateAfricanShares(beneficiaries, template.params);
      break;
    case 'indigenous':
      templateDistribution = calculateIndigenousShares(beneficiaries, template.params);
      break;
    case 'civil-law':
      // Civil law template - apply jurisdiction's forced heirship if available
      if (jurisdictionRules && forcedHeirship.hasForcedHeirship) {
        templateDistribution = calculateCivilLawDistribution(beneficiaries, {
          ...template.params,
          reservedPortion: forcedHeirship.reservedPortion
        });
      } else {
        templateDistribution = calculateCivilLawDistribution(beneficiaries, template.params);
      }
      break;
    case 'common-law':
    default:
      // Common law - full testamentary freedom, but still respect jurisdiction's forced heirship if exists
      if (jurisdiction === 'brazil') {
        templateDistribution = calculateBrazilShares(beneficiaries, template.params);
      } else if (jurisdiction === 'france') {
        templateDistribution = calculateFranceShares(beneficiaries, template.params);
      } else if (jurisdiction && jurisdiction.startsWith('usa')) {
        templateDistribution = calculateUSAShares(beneficiaries, template.params);
      } else {
        templateDistribution = calculateCommonLawDistribution(beneficiaries, template.params);
      }
      break;
  }

  // 3. COMBINE: Apply forced heirship as a FLOOR (minimum guarantee)
  // This ensures jurisdiction's mandatory rules are respected even with cultural templates
  if (forcedHeirship.hasForcedHeirship && jurisdictionRules) {
    const combinedDistribution = applyForcedHeirshipFloor(
      templateDistribution, 
      beneficiaries, 
      forcedHeirship,
      jurisdictionRules
    );
    
    console.log(`[Distribution] Combined result (with forced heirship floor):`, combinedDistribution);
    return combinedDistribution;
  }

  console.log(`[Distribution] Template result (no forced heirship adjustment):`, templateDistribution);
  return templateDistribution;
}

/**
 * Apply forced heirship as a minimum floor to the template distribution
 * Ensures protected heirs receive at least their mandatory minimum shares
 * 
 * @param {Object} templateDistribution - Distribution calculated by template
 * @param {Array} beneficiaries - List of beneficiaries with relationship info
 * @param {Object} forcedHeirship - Extracted forced heirship rules
 * @param {Object} jurisdictionRules - Full jurisdiction rules
 * @returns {Object} - Adjusted distribution respecting forced heirship minimums
 */
function applyForcedHeirshipFloor(templateDistribution, beneficiaries, forcedHeirship, jurisdictionRules) {
  const result = { ...templateDistribution };
  
  // Get protected heirs from beneficiaries list
  const protectedRelationships = ['spouse', 'child', 'son', 'daughter', 'parent', 'father', 'mother'];
  const protectedBeneficiaries = beneficiaries.filter(b => 
    protectedRelationships.some(rel => 
      b.relationship?.toLowerCase()?.includes(rel)
    )
  );

  if (protectedBeneficiaries.length === 0) {
    // No protected heirs - template distribution stands as-is
    return result;
  }

  // Calculate total share currently going to protected heirs
  let protectedShareTotal = 0;
  protectedBeneficiaries.forEach(b => {
    if (b.address && result[b.address]) {
      protectedShareTotal += result[b.address];
    }
  });

  // Check if forced heirship minimum is met
  const minimumRequired = forcedHeirship.reservedPortion * 100; // Convert to basis points (assuming 10000 = 100%)
  
  if (protectedShareTotal >= minimumRequired) {
    // Already meeting forced heirship requirements
    return result;
  }

  // Need to adjust: increase protected heirs' shares to meet minimum
  const shortfall = minimumRequired - protectedShareTotal;
  
  // Get non-protected beneficiaries to reduce their shares
  const nonProtectedBeneficiaries = beneficiaries.filter(b => 
    !protectedRelationships.some(rel => 
      b.relationship?.toLowerCase()?.includes(rel)
    )
  );

  // Calculate total non-protected share
  let nonProtectedTotal = 0;
  nonProtectedBeneficiaries.forEach(b => {
    if (b.address && result[b.address]) {
      nonProtectedTotal += result[b.address];
    }
  });

  if (nonProtectedTotal < shortfall) {
    // Cannot fully meet forced heirship from non-protected shares
    // Redistribute all non-protected to protected heirs proportionally
    console.warn(`[ForcedHeirship] Warning: Cannot fully meet forced heirship requirement. Redistributing all non-protected shares.`);
  }

  // Reduce from non-protected beneficiaries proportionally
  nonProtectedBeneficiaries.forEach(b => {
    if (b.address && result[b.address] > 0) {
      const reduction = Math.min(result[b.address], Math.floor((result[b.address] / nonProtectedTotal) * shortfall));
      result[b.address] -= reduction;
    }
  });

  // Add to protected beneficiaries proportionally
  const protectedAddition = shortfall / protectedBeneficiaries.length;
  protectedBeneficiaries.forEach(b => {
    if (b.address) {
      result[b.address] = (result[b.address] || 0) + Math.floor(protectedAddition);
    }
  });

  return result;
}
