// Founder Trust Smart Contract Generator
// Generates Solidity contracts for various founder trust strategies

export const generateFounderTrustContract = (formData, trustType) => {
  const baseImports = `
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC721/IERC721.sol";
import "@openzeppelin/contracts/utils/math/SafeMath.sol";
import "@openzeppelin/contracts/security/Pausable.sol";`;

  switch (trustType) {
    case 'IGT':
      return generateIGTContract(formData);
    case 'BDIT':
      return generateBDITContract(formData);
    case 'SLAT':
      return generateSLATContract(formData);
    case 'GRAT':
      return generateGRATContract(formData);
    case 'CRT':
      return generateCRTContract(formData);
    default:
      throw new Error(`Unsupported trust type: ${trustType}`);
  }
};

// Irrevocable Grantor Trust (IGT) Contract
const generateIGTContract = (formData) => {
  const {
    founderName,
    companyName,
    equityPercentage,
    currentValuation,
    vestingSchedule,
    beneficiaries = []
  } = formData;

  return `
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC721/IERC721.sol";
import "@openzeppelin/contracts/utils/math/SafeMath.sol";
import "@openzeppelin/contracts/security/Pausable.sol";

/**
 * @title IrrevocableGrantorTrust
 * @dev Implements an on-chain Irrevocable Grantor Trust for founder equity
 * @notice This contract manages founder equity with tax optimization
 */
contract IrrevocableGrantorTrust is AccessControl, ReentrancyGuard, Pausable {
    using SafeMath for uint256;

    // Roles
    bytes32 public constant GRANTOR_ROLE = keccak256("GRANTOR_ROLE");
    bytes32 public constant TRUSTEE_ROLE = keccak256("TRUSTEE_ROLE");
    bytes32 public constant BENEFICIARY_ROLE = keccak256("BENEFICIARY_ROLE");

    // Trust details
    string public trustName;
    address public grantor;
    uint256 public establishmentDate;
    uint256 public trustValue;
    bool public isRevoked;
    
    // Vesting and distribution
    uint256 public vestingStartDate;
    uint256 public vestingCliff;
    uint256 public vestingDuration;
    uint256 public vestedAmount;
    uint256 public distributedAmount;
    
    // QSBS tracking
    uint256 public qsbsStartDate;
    bool public qsbsEligible;
    uint256 public constant QSBS_HOLDING_PERIOD = 5 * 365 days;
    
    // Promissory note details
    uint256 public loanAmount;
    uint256 public interestRate; // Basis points (e.g., 250 = 2.5%)
    uint256 public loanStartDate;
    uint256 public loanTerm; // In seconds
    uint256 public paidAmount;
    
    // Asset holdings
    mapping(address => uint256) public erc20Holdings;
    mapping(address => uint256[]) public erc721Holdings;
    address[] public heldTokens;
    address[] public heldNFTs;
    
    // Beneficiary information
    struct Beneficiary {
        address addr;
        uint256 percentage; // Basis points (10000 = 100%)
        bool isActive;
        uint256 distributed;
    }
    
    mapping(address => Beneficiary) public beneficiaries;
    address[] public beneficiaryList;
    
    // Events
    event TrustEstablished(address indexed grantor, uint256 value);
    event AssetsTransferred(address indexed token, uint256 amount);
    event DistributionMade(address indexed beneficiary, uint256 amount);
    event LoanPaymentMade(uint256 amount, uint256 remaining);
    event VestingMilestoneReached(uint256 vestedAmount);
    event QSBSStatusUpdated(bool eligible);
    event TrusteeAdded(address indexed trustee);
    event BeneficiaryUpdated(address indexed beneficiary, uint256 percentage);
    
    constructor(
        string memory _trustName,
        address _grantor,
        address _initialTrustee,
        uint256 _trustValue,
        uint256 _loanAmount,
        uint256 _interestRate
    ) {
        trustName = _trustName;
        grantor = _grantor;
        establishmentDate = block.timestamp;
        trustValue = _trustValue;
        loanAmount = _loanAmount;
        interestRate = _interestRate;
        loanStartDate = block.timestamp;
        loanTerm = 9 * 365 days; // 9-year note typical for IGTs
        
        // Setup roles
        _grantRole(DEFAULT_ADMIN_ROLE, _grantor);
        _grantRole(GRANTOR_ROLE, _grantor);
        _grantRole(TRUSTEE_ROLE, _initialTrustee);
        
        // Initialize vesting (if applicable)
        vestingStartDate = block.timestamp;
        vestingCliff = ${vestingSchedule?.cliffMonths || 12} * 30 days;
        vestingDuration = ${vestingSchedule?.totalMonths || 48} * 30 days;
        
        // QSBS tracking
        qsbsStartDate = block.timestamp;
        qsbsEligible = true;
        
        emit TrustEstablished(_grantor, _trustValue);
    }
    
    // Asset management functions
    function transferERC20(address token, uint256 amount) 
        external 
        onlyRole(GRANTOR_ROLE) 
        nonReentrant 
    {
        require(IERC20(token).transferFrom(msg.sender, address(this), amount), "Transfer failed");
        
        if (erc20Holdings[token] == 0) {
            heldTokens.push(token);
        }
        erc20Holdings[token] = erc20Holdings[token].add(amount);
        
        emit AssetsTransferred(token, amount);
    }
    
    function transferERC721(address nft, uint256 tokenId) 
        external 
        onlyRole(GRANTOR_ROLE) 
        nonReentrant 
    {
        IERC721(nft).safeTransferFrom(msg.sender, address(this), tokenId);
        
        if (erc721Holdings[nft].length == 0) {
            heldNFTs.push(nft);
        }
        erc721Holdings[nft].push(tokenId);
        
        emit AssetsTransferred(nft, 1);
    }
    
    // Vesting calculation
    function calculateVested() public view returns (uint256) {
        if (block.timestamp < vestingStartDate.add(vestingCliff)) {
            return 0;
        }
        
        uint256 timeVested = block.timestamp.sub(vestingStartDate);
        if (timeVested >= vestingDuration) {
            return trustValue;
        }
        
        return trustValue.mul(timeVested).div(vestingDuration);
    }
    
    // Distribution functions
    function distribute(address beneficiary, address token, uint256 amount) 
        external 
        onlyRole(TRUSTEE_ROLE) 
        nonReentrant 
        whenNotPaused 
    {
        require(beneficiaries[beneficiary].isActive, "Invalid beneficiary");
        require(amount <= erc20Holdings[token], "Insufficient balance");
        
        uint256 vested = calculateVested();
        require(distributedAmount.add(amount) <= vested, "Exceeds vested amount");
        
        // Check QSBS holding period if applicable
        if (qsbsEligible) {
            require(
                block.timestamp >= qsbsStartDate.add(QSBS_HOLDING_PERIOD),
                "QSBS holding period not met"
            );
        }
        
        IERC20(token).transfer(beneficiary, amount);
        erc20Holdings[token] = erc20Holdings[token].sub(amount);
        distributedAmount = distributedAmount.add(amount);
        beneficiaries[beneficiary].distributed = beneficiaries[beneficiary].distributed.add(amount);
        
        emit DistributionMade(beneficiary, amount);
    }
    
    // Loan repayment
    function makeLoanPayment() external payable onlyRole(GRANTOR_ROLE) {
        require(msg.value > 0, "Payment must be greater than 0");
        require(paidAmount < loanAmount, "Loan already paid");
        
        paidAmount = paidAmount.add(msg.value);
        uint256 remaining = loanAmount > paidAmount ? loanAmount.sub(paidAmount) : 0;
        
        emit LoanPaymentMade(msg.value, remaining);
    }
    
    // Calculate interest owed
    function calculateInterest() public view returns (uint256) {
        uint256 timeElapsed = block.timestamp.sub(loanStartDate);
        uint256 principal = loanAmount.sub(paidAmount);
        
        // Simple interest calculation
        uint256 interest = principal.mul(interestRate).mul(timeElapsed).div(365 days).div(10000);
        return interest;
    }
    
    // Beneficiary management
    function addBeneficiary(address _beneficiary, uint256 _percentage) 
        external 
        onlyRole(TRUSTEE_ROLE) 
    {
        require(_beneficiary != address(0), "Invalid address");
        require(_percentage <= 10000, "Invalid percentage");
        
        if (!beneficiaries[_beneficiary].isActive) {
            beneficiaryList.push(_beneficiary);
            _grantRole(BENEFICIARY_ROLE, _beneficiary);
        }
        
        beneficiaries[_beneficiary] = Beneficiary({
            addr: _beneficiary,
            percentage: _percentage,
            isActive: true,
            distributed: beneficiaries[_beneficiary].distributed
        });
        
        emit BeneficiaryUpdated(_beneficiary, _percentage);
    }
    
    // QSBS management
    function updateQSBSStatus(bool _eligible) external onlyRole(TRUSTEE_ROLE) {
        qsbsEligible = _eligible;
        emit QSBSStatusUpdated(_eligible);
    }
    
    function getQSBSHoldingPeriodRemaining() public view returns (uint256) {
        uint256 endDate = qsbsStartDate.add(QSBS_HOLDING_PERIOD);
        if (block.timestamp >= endDate) {
            return 0;
        }
        return endDate.sub(block.timestamp);
    }
    
    // Emergency functions
    function pause() external onlyRole(TRUSTEE_ROLE) {
        _pause();
    }
    
    function unpause() external onlyRole(TRUSTEE_ROLE) {
        _unpause();
    }
    
    // View functions
    function getTrustValue() public view returns (uint256) {
        uint256 totalValue = 0;
        
        // Sum ERC20 holdings (simplified - would need price oracles in production)
        for (uint i = 0; i < heldTokens.length; i++) {
            totalValue = totalValue.add(erc20Holdings[heldTokens[i]]);
        }
        
        return totalValue;
    }
    
    function getBeneficiaryCount() public view returns (uint256) {
        return beneficiaryList.length;
    }
    
    // Required for receiving NFTs
    function onERC721Received(
        address operator,
        address from,
        uint256 tokenId,
        bytes calldata data
    ) external pure returns (bytes4) {
        return this.onERC721Received.selector;
    }
    
    // Receive ETH
    receive() external payable {}
}`;
};

// Beneficiary Defective Inheritor's Trust (BDIT) Contract
const generateBDITContract = (formData) => {
  return `
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/security/Pausable.sol";

/**
 * @title BeneficiaryDefectiveInheritorsTrust
 * @dev BDIT allows founder to be trustee and beneficiary while removing assets from estate
 */
contract BeneficiaryDefectiveInheritorsTrust is AccessControl, ReentrancyGuard, Pausable {
    using SafeMath for uint256;

    bytes32 public constant TRUSTEE_ROLE = keccak256("TRUSTEE_ROLE");
    bytes32 public constant BENEFICIARY_ROLE = keccak256("BENEFICIARY_ROLE");
    bytes32 public constant THIRD_PARTY_GRANTOR_ROLE = keccak256("THIRD_PARTY_GRANTOR_ROLE");

    string public trustName;
    address public primaryBeneficiary; // The founder
    address public thirdPartyGrantor;
    uint256 public seedGiftAmount;
    uint256 public establishmentDate;
    
    // Asset sale details
    uint256 public assetPurchasePrice;
    uint256 public promissoryNoteAmount;
    uint256 public interestRate;
    uint256 public noteStartDate;
    uint256 public noteTerm;
    uint256 public paidAmount;
    
    // Distribution controls
    mapping(address => bool) public approvedDistributions;
    uint256 public totalDistributed;
    
    // Asset tracking
    mapping(address => uint256) public tokenBalances;
    address[] public heldTokens;
    
    // Events
    event TrustEstablished(address indexed beneficiary, address indexed grantor);
    event AssetsPurchased(uint256 amount);
    event DistributionApproved(address indexed beneficiary);
    event DistributionMade(address indexed beneficiary, uint256 amount);
    event NotePaymentReceived(uint256 amount);
    
    constructor(
        string memory _trustName,
        address _primaryBeneficiary,
        address _thirdPartyGrantor,
        uint256 _seedGiftAmount
    ) {
        trustName = _trustName;
        primaryBeneficiary = _primaryBeneficiary;
        thirdPartyGrantor = _thirdPartyGrantor;
        seedGiftAmount = _seedGiftAmount;
        establishmentDate = block.timestamp;
        
        // Setup roles - beneficiary can be trustee
        _grantRole(DEFAULT_ADMIN_ROLE, _primaryBeneficiary);
        _grantRole(TRUSTEE_ROLE, _primaryBeneficiary);
        _grantRole(BENEFICIARY_ROLE, _primaryBeneficiary);
        _grantRole(THIRD_PARTY_GRANTOR_ROLE, _thirdPartyGrantor);
        
        emit TrustEstablished(_primaryBeneficiary, _thirdPartyGrantor);
    }
    
    // Initial seed gift from third party
    function seedTrust() external payable onlyRole(THIRD_PARTY_GRANTOR_ROLE) {
        require(msg.value >= seedGiftAmount, "Insufficient seed amount");
        // Trust is now funded and can purchase assets
    }
    
    // Purchase assets from beneficiary
    function purchaseAssets(
        address token,
        uint256 amount,
        uint256 _purchasePrice,
        uint256 _noteAmount,
        uint256 _interestRate,
        uint256 _term
    ) external onlyRole(TRUSTEE_ROLE) nonReentrant {
        require(address(this).balance >= _purchasePrice.sub(_noteAmount), "Insufficient funds");
        
        // Transfer assets to trust
        IERC20(token).transferFrom(primaryBeneficiary, address(this), amount);
        
        // Record purchase details
        assetPurchasePrice = _purchasePrice;
        promissoryNoteAmount = _noteAmount;
        interestRate = _interestRate;
        noteStartDate = block.timestamp;
        noteTerm = _term;
        
        // Track holdings
        if (tokenBalances[token] == 0) {
            heldTokens.push(token);
        }
        tokenBalances[token] = tokenBalances[token].add(amount);
        
        // Pay cash portion
        if (_purchasePrice > _noteAmount) {
            payable(primaryBeneficiary).transfer(_purchasePrice.sub(_noteAmount));
        }
        
        emit AssetsPurchased(_purchasePrice);
    }
    
    // Make distributions to beneficiary
    function distribute(address token, uint256 amount) 
        external 
        onlyRole(TRUSTEE_ROLE) 
        whenNotPaused 
    {
        require(tokenBalances[token] >= amount, "Insufficient balance");
        
        IERC20(token).transfer(primaryBeneficiary, amount);
        tokenBalances[token] = tokenBalances[token].sub(amount);
        totalDistributed = totalDistributed.add(amount);
        
        emit DistributionMade(primaryBeneficiary, amount);
    }
    
    // Note repayment
    function makeNotePayment() external payable {
        require(msg.value > 0, "Payment required");
        require(paidAmount < promissoryNoteAmount, "Note fully paid");
        
        paidAmount = paidAmount.add(msg.value);
        emit NotePaymentReceived(msg.value);
    }
    
    // Calculate interest owed
    function calculateInterestOwed() public view returns (uint256) {
        if (promissoryNoteAmount == 0) return 0;
        
        uint256 timeElapsed = block.timestamp.sub(noteStartDate);
        uint256 principal = promissoryNoteAmount.sub(paidAmount);
        
        return principal.mul(interestRate).mul(timeElapsed).div(365 days).div(10000);
    }
    
    // Emergency functions
    function pause() external onlyRole(TRUSTEE_ROLE) {
        _pause();
    }
    
    function unpause() external onlyRole(TRUSTEE_ROLE) {
        _unpause();
    }
    
    receive() external payable {}
}`;
};

// Spousal Lifetime Access Trust (SLAT) Contract
const generateSLATContract = (formData) => {
  return `
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";

/**
 * @title SpousalLifetimeAccessTrust
 * @dev SLAT provides estate tax benefits while maintaining indirect access through spouse
 */
contract SpousalLifetimeAccessTrust is AccessControl, ReentrancyGuard {
    using SafeMath for uint256;

    bytes32 public constant GRANTOR_ROLE = keccak256("GRANTOR_ROLE");
    bytes32 public constant TRUSTEE_ROLE = keccak256("TRUSTEE_ROLE");
    bytes32 public constant SPOUSE_BENEFICIARY_ROLE = keccak256("SPOUSE_BENEFICIARY_ROLE");

    string public trustName;
    address public grantor;
    address public spouseBeneficiary;
    address public trustee;
    uint256 public establishmentDate;
    
    // Distribution limits
    uint256 public annualDistributionLimit;
    uint256 public currentYearDistributed;
    uint256 public lastDistributionYear;
    
    // Lifetime exemption tracking
    uint256 public giftAmount;
    uint256 public constant LIFETIME_EXEMPTION_2025 = 13990000 * 10**18; // $13.99M
    
    // Asset tracking
    mapping(address => uint256) public tokenBalances;
    address[] public heldTokens;
    
    // Health, Education, Maintenance, Support (HEMS) standard
    bool public hemsStandardApplies = true;
    
    // Generation-skipping provisions
    address[] public remainderBeneficiaries;
    mapping(address => uint256) public remainderPercentages;
    
    // Events
    event TrustEstablished(address indexed grantor, address indexed spouse);
    event AssetsTransferred(address indexed token, uint256 amount);
    event DistributionToSpouse(uint256 amount, string purpose);
    event RemainderBeneficiaryAdded(address indexed beneficiary, uint256 percentage);
    
    constructor(
        string memory _trustName,
        address _grantor,
        address _spouse,
        address _trustee,
        uint256 _annualLimit
    ) {
        trustName = _trustName;
        grantor = _grantor;
        spouseBeneficiary = _spouse;
        trustee = _trustee;
        annualDistributionLimit = _annualLimit;
        establishmentDate = block.timestamp;
        
        _grantRole(DEFAULT_ADMIN_ROLE, _trustee);
        _grantRole(GRANTOR_ROLE, _grantor);
        _grantRole(TRUSTEE_ROLE, _trustee);
        _grantRole(SPOUSE_BENEFICIARY_ROLE, _spouse);
        
        emit TrustEstablished(_grantor, _spouse);
    }
    
    // Transfer assets to trust
    function transferAssets(address token, uint256 amount) 
        external 
        onlyRole(GRANTOR_ROLE) 
        nonReentrant 
    {
        require(giftAmount.add(amount) <= LIFETIME_EXEMPTION_2025, "Exceeds lifetime exemption");
        
        IERC20(token).transferFrom(msg.sender, address(this), amount);
        
        if (tokenBalances[token] == 0) {
            heldTokens.push(token);
        }
        tokenBalances[token] = tokenBalances[token].add(amount);
        giftAmount = giftAmount.add(amount);
        
        emit AssetsTransferred(token, amount);
    }
    
    // Distribute to spouse (HEMS standard)
    function distributeToSpouse(
        address token,
        uint256 amount,
        string memory purpose
    ) external onlyRole(TRUSTEE_ROLE) nonReentrant {
        require(tokenBalances[token] >= amount, "Insufficient balance");
        
        // Check annual limit
        uint256 currentYear = block.timestamp / 365 days;
        if (currentYear != lastDistributionYear) {
            currentYearDistributed = 0;
            lastDistributionYear = currentYear;
        }
        
        require(
            currentYearDistributed.add(amount) <= annualDistributionLimit,
            "Exceeds annual limit"
        );
        
        IERC20(token).transfer(spouseBeneficiary, amount);
        tokenBalances[token] = tokenBalances[token].sub(amount);
        currentYearDistributed = currentYearDistributed.add(amount);
        
        emit DistributionToSpouse(amount, purpose);
    }
    
    // Add remainder beneficiaries (children, etc.)
    function addRemainderBeneficiary(address beneficiary, uint256 percentage) 
        external 
        onlyRole(TRUSTEE_ROLE) 
    {
        require(beneficiary != address(0), "Invalid address");
        require(percentage <= 10000, "Invalid percentage");
        
        remainderBeneficiaries.push(beneficiary);
        remainderPercentages[beneficiary] = percentage;
        
        emit RemainderBeneficiaryAdded(beneficiary, percentage);
    }
    
    // Irrevocability safeguard
    function confirmIrrevocable() public pure returns (string memory) {
        return "This trust is IRREVOCABLE and cannot be modified by the grantor";
    }
    
    receive() external payable {}
}`;
};

// GRAT Contract Generator
const generateGRATContract = (formData) => {
  return `
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";

/**
 * @title GrantorRetainedAnnuityTrust
 * @dev GRAT allows transfer of appreciation above hurdle rate with minimal gift tax
 */
contract GrantorRetainedAnnuityTrust is AccessControl, ReentrancyGuard {
    using SafeMath for uint256;

    bytes32 public constant GRANTOR_ROLE = keccak256("GRANTOR_ROLE");
    bytes32 public constant TRUSTEE_ROLE = keccak256("TRUSTEE_ROLE");

    string public trustName;
    address public grantor;
    uint256 public trustTerm; // in months
    uint256 public annuityAmount;
    uint256 public startDate;
    uint256 public initialValue;
    
    // IRS Section 7520 rate (AFR)
    uint256 public hurdleRate; // basis points
    
    // Payment tracking
    uint256 public paymentsMade;
    uint256 public lastPaymentDate;
    
    // Asset tracking
    mapping(address => uint256) public tokenBalances;
    address[] public heldTokens;
    
    // Remainder beneficiaries
    address[] public remainderBeneficiaries;
    mapping(address => uint256) public beneficiaryShares;
    
    // Events
    event GRATEstablished(address indexed grantor, uint256 term, uint256 annuity);
    event AnnuityPayment(uint256 payment, uint256 remaining);
    event AssetsDistributed(address indexed beneficiary, uint256 amount);
    
    constructor(
        string memory _trustName,
        address _grantor,
        address _trustee,
        uint256 _termMonths,
        uint256 _annuityAmount,
        uint256 _hurdleRate
    ) {
        require(_termMonths >= 24, "Minimum 2-year term required");
        
        trustName = _trustName;
        grantor = _grantor;
        trustTerm = _termMonths;
        annuityAmount = _annuityAmount;
        hurdleRate = _hurdleRate;
        startDate = block.timestamp;
        
        _grantRole(DEFAULT_ADMIN_ROLE, _trustee);
        _grantRole(GRANTOR_ROLE, _grantor);
        _grantRole(TRUSTEE_ROLE, _trustee);
        
        emit GRATEstablished(_grantor, _termMonths, _annuityAmount);
    }
    
    // Transfer assets to GRAT
    function fundTrust(address token, uint256 amount) 
        external 
        onlyRole(GRANTOR_ROLE) 
        nonReentrant 
    {
        IERC20(token).transferFrom(msg.sender, address(this), amount);
        
        if (tokenBalances[token] == 0) {
            heldTokens.push(token);
        }
        tokenBalances[token] = tokenBalances[token].add(amount);
        initialValue = initialValue.add(amount);
    }
    
    // Make annuity payment to grantor
    function makeAnnuityPayment(address token) 
        external 
        onlyRole(TRUSTEE_ROLE) 
        nonReentrant 
    {
        require(block.timestamp >= lastPaymentDate + 30 days, "Payment not due");
        require(paymentsMade < trustTerm, "All payments completed");
        require(tokenBalances[token] >= annuityAmount, "Insufficient balance");
        
        IERC20(token).transfer(grantor, annuityAmount);
        tokenBalances[token] = tokenBalances[token].sub(annuityAmount);
        
        paymentsMade++;
        lastPaymentDate = block.timestamp;
        
        emit AnnuityPayment(annuityAmount, trustTerm - paymentsMade);
    }
    
    // Distribute remainder after term completion
    function distributeRemainder(address token) 
        external 
        onlyRole(TRUSTEE_ROLE) 
        nonReentrant 
    {
        require(paymentsMade >= trustTerm, "Trust term not complete");
        require(remainderBeneficiaries.length > 0, "No beneficiaries set");
        
        uint256 balance = tokenBalances[token];
        require(balance > 0, "No assets to distribute");
        
        for (uint i = 0; i < remainderBeneficiaries.length; i++) {
            address beneficiary = remainderBeneficiaries[i];
            uint256 share = balance.mul(beneficiaryShares[beneficiary]).div(10000);
            
            IERC20(token).transfer(beneficiary, share);
            emit AssetsDistributed(beneficiary, share);
        }
        
        tokenBalances[token] = 0;
    }
    
    // Add remainder beneficiary
    function addBeneficiary(address beneficiary, uint256 sharePercentage) 
        external 
        onlyRole(GRANTOR_ROLE) 
    {
        require(paymentsMade == 0, "Cannot modify after payments begin");
        require(sharePercentage <= 10000, "Invalid percentage");
        
        remainderBeneficiaries.push(beneficiary);
        beneficiaryShares[beneficiary] = sharePercentage;
    }
    
    // Calculate if GRAT is successful (appreciation above hurdle rate)
    function isSuccessful(uint256 currentValue) public view returns (bool, uint256) {
        uint256 requiredValue = initialValue.mul(10000 + hurdleRate).div(10000);
        return (currentValue > requiredValue, currentValue.sub(requiredValue));
    }
    
    receive() external payable {}
}`;
};

// Export functions
export {
  generateIGTContract,
  generateBDITContract,
  generateSLATContract,
  generateGRATContract
};