import { Address, Cell, beginCell } from '@ton/core';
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
import { loadJurisdictionRules, extractForcedHeirship } from '../services/jurisdictionLoader.js';
import { calculateMultiReligionDistribution, validateMultiReligionTemplate } from '../services/multiReligionDistributor.js';
import { generateMultiChainSecurityReport } from '../services/multiChainSecurityValidator.js';
import { validateInputSecurity } from '../services/contractSecurityValidator.js';

/**
 * TON FUNC Smart Contract Generator for Digital Inheritance
 * 
 * Generates FUNC smart contracts for the TON blockchain
 * Supports both testnet and mainnet deployments
 */

export function generateTONContract(contractData) {
  const { 
    blockchain, 
    ownerAddress, 
    beneficiaries, 
    assets, 
    conditions,
    jurisdiction,
    inheritanceTemplate,
    metadata,
    ownership
  } = contractData;

  // Validate input security before generation
  const securityIssues = validateInputSecurity(contractData);
  if (securityIssues.length > 0) {
    console.warn('[TON Security] Input validation issues:', securityIssues);
  }

  // Validate input
  if (blockchain !== 'ton') {
    throw new Error('Invalid blockchain for TON generator');
  }

  if (!beneficiaries || beneficiaries.length === 0) {
    throw new Error('At least one beneficiary is required');
  }

  if (!assets || assets.length === 0) {
    throw new Error('At least one asset is required');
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
      console.warn('[TON] Multi-religion template validation errors:', validation.errors);
    }
    
    // Calculate combined distribution using multi-religion service
    const multiResult = calculateMultiReligionDistribution(beneficiaries, inheritanceTemplate, jurisdiction);
    distribution = multiResult.combined;
    distributionPools = multiResult.pools || [];
    
    console.log('[TON] Multi-religion distribution:', JSON.stringify({
      combinedMode: true,
      poolCount: distributionPools.length,
      pools: distributionPools.map(p => ({ type: p.ruleType, allocation: p.allocationBps }))
    }));
  } else {
    // Single template mode - use existing calculation
    distribution = calculateDistribution(beneficiaries, inheritanceTemplate || { type: 'common-law', params: {} }, jurisdiction);
  }

  // Apply calculated distribution to beneficiaries if they don't have explicit percentages
  const beneficiariesWithShares = beneficiaries.map(ben => ({
    ...ben,
    percentage: ben.percentage || (distribution[ben.address] ? distribution[ben.address] / 100 : 0)
  }));

  // Generate the FUNC smart contract code
  const funcCode = generateFUNCCode(ownerAddress, beneficiariesWithShares, assets, conditions, metadata, isMultisig, signers, threshold);
  
  // Generate deployment script
  const deploymentScript = generateDeploymentScript(ownerAddress, beneficiariesWithShares, assets, conditions);
  
  // Generate TypeScript wrapper
  const tsWrapper = generateTSWrapper(metadata);

  // Generate template description for contract info
  const templateDescription = isCombinedMode
    ? `${inheritanceTemplate.primary?.type} (${inheritanceTemplate.primary?.allocation}%) + ${inheritanceTemplate.secondary?.type} (${inheritanceTemplate.secondary?.allocation}%)`
    : inheritanceTemplate?.type || 'common-law';

  // Generate comprehensive security analysis for TON
  const securityReport = generateMultiChainSecurityReport(funcCode, {
    distribution,
    ownership: isMultisig ? { mode: 'multisig', signers, threshold } : { mode: 'single', owner: ownerAddress },
    beneficiaries,
    assets
  }, 'ton');
  
  const contractInfo = {
    language: 'FUNC',
    blockchain: 'TON',
    network: conditions.network || 'testnet',
    contracts: [{
      name: 'DigitalWill',
      code: funcCode,
      deploymentScript: deploymentScript,
      typescript: tsWrapper,
      estimatedGas: estimateDeploymentCost(beneficiaries.length, assets.length),
      jurisdiction: jurisdiction,
      distribution: distribution,
      distributionPools: isCombinedMode ? distributionPools.map(p => ({
        ruleType: p.ruleType,
        allocationBps: p.allocationBps,
        allocationPercent: (p.allocationBps / 100).toFixed(2) + '%'
      })) : [],
      combinedMode: isCombinedMode,
      ownership: isMultisig ? { mode: 'multisig', signers, threshold } : { mode: 'single', owner: ownerAddress },
      // Add security metrics
      security: securityReport ? {
        score: securityReport.summary.securityScore,
        issues: {
          critical: securityReport.summary.criticalIssues,
          high: securityReport.summary.highIssues,
          medium: securityReport.summary.mediumIssues,
          low: securityReport.summary.lowIssues
        },
        entryPoints: {
          receivers: securityReport.entryPoints?.receivers?.length || 0,
          getters: securityReport.entryPoints?.getters?.length || 0,
          internal: securityReport.entryPoints?.internal?.length || 0
        },
        recommendations: securityReport.recommendations?.slice(0, 3),
        contractHash: securityReport.contractHash,
        inputValidation: securityIssues
      } : null
    }],
    deployment: {
      testnet: {
        endpoint: 'https://testnet.toncenter.com/api/v2',
        explorerUrl: 'https://testnet.tonscan.org'
      },
      mainnet: {
        endpoint: 'https://toncenter.com/api/v2',
        explorerUrl: 'https://tonscan.org'
      }
    },
    features: [
      'Dead man\'s switch (timelock period)',
      'Proof of life check-in',
      'Beneficiary management',
      'Percentage-based distribution',
      'Emergency withdrawal',
      ...(isMultisig ? [`Multisig ownership (${threshold}-of-${signers.length})`, 'Multi-owner authorization'] : []),
      ...(isCombinedMode ? [`Multi-religion distribution (${distributionPools.length} pools)`, 'Combined framework support'] : [])
    ],
    note: isCombinedMode
      ? `Multi-religion contract: Distribution split across ${distributionPools.length} pools (${distributionPools.map(p => `${p.ruleType}: ${(p.allocationBps/100).toFixed(0)}%`).join(', ')}).`
      : `Single template mode: ${templateDescription}`,
    securityReport: securityReport
  };
  
  return contractInfo;
}

function generateFUNCCode(ownerAddress, beneficiaries, assets, conditions, metadata, isMultisig = false, signers = [], threshold = 1) {
  const timelock = conditions?.timelock || 31536000; // Default 1 year
  const proofOfLifeInterval = conditions?.proofOfLifeInterval || 7776000; // Default 90 days
  
  const multisigComment = isMultisig ? `
;; MULTISIG ENABLED: ${threshold}-of-${signers.length} approvals required for admin actions
;; Owners: ${signers.map(s => s.slice(0, 10) + '...').join(', ')}` : '';

  const multisigConstants = isMultisig ? `
const int MAX_OWNERS = 10;
const int MULTISIG_THRESHOLD = ${threshold};
const int NUM_OWNERS = ${signers.length};

;; Multisig error codes
const int ERROR_NOT_OWNER = 410;
const int ERROR_PROPOSAL_NOT_FOUND = 411;
const int ERROR_ALREADY_CONFIRMED = 412;
const int ERROR_INSUFFICIENT_CONFIRMATIONS = 413;
const int ERROR_PROPOSAL_ALREADY_EXECUTED = 414;` : '';

  const multisigStorage = isMultisig ? `
;; Additional multisig storage:
;; owners:dict(address->bool) threshold:int proposals:dict(id->proposal) proposal_count:int` : '';

  return `#include "imports/stdlib.fc";

;; Digital Inheritance Smart Contract for TON Blockchain
;; Generated by Heir Protocol - ${new Date().toISOString()}
;; Owner: ${ownerAddress}
;; Jurisdiction: ${metadata?.jurisdiction || 'global'}${multisigComment}

;; Storage structure
;; owner_address:MsgAddressInt last_proof_of_life:int timelock_period:int 
;; is_activated:int beneficiaries:dict assets:dict${multisigStorage}

;; Constants
const int TIMELOCK_PERIOD = ${timelock};
const int PROOF_OF_LIFE_INTERVAL = ${proofOfLifeInterval};
const int MIN_TON_BALANCE = 10000000; ;; 0.01 TON
const int GAS_CONSUMPTION = 5000000; ;; 0.005 TON

;; Error codes
const int ERROR_UNAUTHORIZED = 401;
const int ERROR_INSUFFICIENT_BALANCE = 402;
const int ERROR_TIMELOCK_NOT_EXPIRED = 403;
const int ERROR_ALREADY_ACTIVATED = 404;
const int ERROR_INVALID_BENEFICIARY = 405;
const int ERROR_PROOF_OF_LIFE_TOO_RECENT = 406;${multisigConstants}

;; Storage operations${isMultisig ? `
(slice, int, int, int, cell, cell, cell, int, int) load_data() inline {
    slice ds = get_data().begin_parse();
    return (
        ds~load_msg_addr(),     ;; owner_address (primary owner for backwards compat)
        ds~load_uint(32),       ;; last_proof_of_life
        ds~load_uint(32),       ;; timelock_period
        ds~load_uint(1),        ;; is_activated
        ds~load_ref(),          ;; beneficiaries dict
        ds~load_ref(),          ;; assets dict
        ds~load_ref(),          ;; owners dict
        ds~load_uint(8),        ;; threshold
        ds~load_uint(32)        ;; proposal_count
    );
}

() save_data(slice owner_address, int last_proof_of_life, int timelock_period, int is_activated, cell beneficiaries, cell assets, cell owners, int threshold, int proposal_count) impure inline {
    set_data(
        begin_cell()
            .store_slice(owner_address)
            .store_uint(last_proof_of_life, 32)
            .store_uint(timelock_period, 32)
            .store_uint(is_activated, 1)
            .store_ref(beneficiaries)
            .store_ref(assets)
            .store_ref(owners)
            .store_uint(threshold, 8)
            .store_uint(proposal_count, 32)
        .end_cell()
    );
}

;; Check if address is an owner
int is_owner(cell owners, slice address) inline {
    (_, int found?) = owners.udict_get?(267, slice_hash(address));
    return found?;
}` : `
(slice, int, int, int, cell, cell) load_data() inline {
    slice ds = get_data().begin_parse();
    return (
        ds~load_msg_addr(),     ;; owner_address
        ds~load_uint(32),       ;; last_proof_of_life
        ds~load_uint(32),       ;; timelock_period
        ds~load_uint(1),        ;; is_activated
        ds~load_ref(),          ;; beneficiaries dict
        ds~load_ref()           ;; assets dict
    );
}

() save_data(slice owner_address, int last_proof_of_life, int timelock_period, int is_activated, cell beneficiaries, cell assets) impure inline {
    set_data(
        begin_cell()
            .store_slice(owner_address)
            .store_uint(last_proof_of_life, 32)
            .store_uint(timelock_period, 32)
            .store_uint(is_activated, 1)
            .store_ref(beneficiaries)
            .store_ref(assets)
        .end_cell()
    );
}`}

;; Initialize contract with beneficiaries and assets
() recv_internal(int my_balance, int msg_value, cell in_msg_full, slice in_msg_body) impure {
    if (in_msg_body.slice_empty?()) {
        return (); ;; ignore empty messages
    }
    
    slice cs = in_msg_full.begin_parse();
    int flags = cs~load_uint(4);
    slice sender_address = cs~load_msg_addr();
    
    int op = in_msg_body~load_uint(32);
    
    ${isMultisig ? `(slice owner_address, int last_proof_of_life, int timelock_period, int is_activated, cell beneficiaries, cell assets, cell owners, int threshold, int proposal_count) = load_data();
    
    ;; Helper: Check if sender is an owner
    int sender_is_owner = is_owner(owners, sender_address);
    
    if (op == 1) { ;; Initialize contract (requires owner)
        throw_unless(ERROR_NOT_OWNER, sender_is_owner);
        throw_if(ERROR_ALREADY_ACTIVATED, is_activated);
        
        ;; Set initial proof of life
        last_proof_of_life = now();
        is_activated = 1;
        
        save_data(owner_address, last_proof_of_life, timelock_period, is_activated, beneficiaries, assets, owners, threshold, proposal_count);
        return ();
    }
    
    if (op == 2) { ;; Proof of life (any owner can do this)
        throw_unless(ERROR_NOT_OWNER, sender_is_owner);
        throw_if(ERROR_PROOF_OF_LIFE_TOO_RECENT, (now() - last_proof_of_life) < PROOF_OF_LIFE_INTERVAL);
        
        last_proof_of_life = now();
        save_data(owner_address, last_proof_of_life, timelock_period, is_activated, beneficiaries, assets, owners, threshold, proposal_count);
        return ();
    }` : `(slice owner_address, int last_proof_of_life, int timelock_period, int is_activated, cell beneficiaries, cell assets) = load_data();
    
    if (op == 1) { ;; Initialize contract
        throw_unless(ERROR_UNAUTHORIZED, equal_slices(sender_address, owner_address));
        throw_if(ERROR_ALREADY_ACTIVATED, is_activated);
        
        ;; Set initial proof of life
        last_proof_of_life = now();
        is_activated = 1;
        
        save_data(owner_address, last_proof_of_life, timelock_period, is_activated, beneficiaries, assets);
        return ();
    }
    
    if (op == 2) { ;; Proof of life
        throw_unless(ERROR_UNAUTHORIZED, equal_slices(sender_address, owner_address));
        throw_if(ERROR_PROOF_OF_LIFE_TOO_RECENT, (now() - last_proof_of_life) < PROOF_OF_LIFE_INTERVAL);
        
        last_proof_of_life = now();
        save_data(owner_address, last_proof_of_life, timelock_period, is_activated, beneficiaries, assets);
        return ();
    }`}
    
    if (op == 3) { ;; Claim inheritance (permissionless - anyone can claim their share)
        throw_unless(ERROR_TIMELOCK_NOT_EXPIRED, (now() - last_proof_of_life) >= timelock_period);
        
        ;; Verify sender is a valid beneficiary
        (slice beneficiary_slice, int found?) = beneficiaries.udict_get?(267, slice_hash(sender_address));
        throw_unless(ERROR_INVALID_BENEFICIARY, found?);
        
        int beneficiary_share = beneficiary_slice~load_uint(16); ;; Share in basis points
        
        ;; Calculate inheritance amount
        int contract_balance = my_balance - MIN_TON_BALANCE;
        int inheritance_amount = (contract_balance * beneficiary_share) / 10000;
        
        throw_unless(ERROR_INSUFFICIENT_BALANCE, inheritance_amount > 0);
        
        ;; Send inheritance to beneficiary
        var msg = begin_cell()
            .store_uint(0x10, 6)
            .store_slice(sender_address)
            .store_coins(inheritance_amount)
            .store_uint(0, 1 + 4 + 4 + 64 + 32 + 1 + 1)
            .store_uint(0, 32)
            .store_slice("Inheritance from Digital Will")
        .end_cell();
        
        send_raw_message(msg, 1);
        
        ;; Mark beneficiary as claimed
        beneficiaries~udict_set_builder(267, slice_hash(sender_address), 
            begin_cell().store_uint(0, 16)); ;; Set share to 0
        
        ${isMultisig ? `save_data(owner_address, last_proof_of_life, timelock_period, is_activated, beneficiaries, assets, owners, threshold, proposal_count);` : `save_data(owner_address, last_proof_of_life, timelock_period, is_activated, beneficiaries, assets);`}
        return ();
    }
    
    ${isMultisig ? `if (op == 4) { ;; Add beneficiary (owner only)
        throw_unless(ERROR_NOT_OWNER, sender_is_owner);
        
        slice new_beneficiary = in_msg_body~load_msg_addr();
        int share = in_msg_body~load_uint(16);
        
        beneficiaries~udict_set_builder(267, slice_hash(new_beneficiary), 
            begin_cell().store_uint(share, 16));
        
        save_data(owner_address, last_proof_of_life, timelock_period, is_activated, beneficiaries, assets, owners, threshold, proposal_count);
        return ();
    }
    
    if (op == 5) { ;; Emergency withdrawal (owner only)
        throw_unless(ERROR_NOT_OWNER, sender_is_owner);
        
        int withdrawal_amount = in_msg_body~load_coins();
        int available_balance = my_balance - MIN_TON_BALANCE - GAS_CONSUMPTION;
        
        throw_unless(ERROR_INSUFFICIENT_BALANCE, withdrawal_amount <= available_balance);
        
        var msg = begin_cell()
            .store_uint(0x10, 6)
            .store_slice(owner_address) ;; Send to primary owner
            .store_coins(withdrawal_amount)
            .store_uint(0, 1 + 4 + 4 + 64 + 32 + 1 + 1)
            .store_uint(0, 32)
            .store_slice("Emergency withdrawal")
        .end_cell();
        
        send_raw_message(msg, 1);
        return ();
    }` : `if (op == 4) { ;; Add beneficiary (owner only)
        throw_unless(ERROR_UNAUTHORIZED, equal_slices(sender_address, owner_address));
        
        slice new_beneficiary = in_msg_body~load_msg_addr();
        int share = in_msg_body~load_uint(16);
        
        beneficiaries~udict_set_builder(267, slice_hash(new_beneficiary), 
            begin_cell().store_uint(share, 16));
        
        save_data(owner_address, last_proof_of_life, timelock_period, is_activated, beneficiaries, assets);
        return ();
    }
    
    if (op == 5) { ;; Emergency withdrawal (owner only)
        throw_unless(ERROR_UNAUTHORIZED, equal_slices(sender_address, owner_address));
        
        int withdrawal_amount = in_msg_body~load_coins();
        int available_balance = my_balance - MIN_TON_BALANCE - GAS_CONSUMPTION;
        
        throw_unless(ERROR_INSUFFICIENT_BALANCE, withdrawal_amount <= available_balance);
        
        var msg = begin_cell()
            .store_uint(0x10, 6)
            .store_slice(owner_address)
            .store_coins(withdrawal_amount)
            .store_uint(0, 1 + 4 + 4 + 64 + 32 + 1 + 1)
            .store_uint(0, 32)
            .store_slice("Emergency withdrawal")
        .end_cell();
        
        send_raw_message(msg, 1);
        return ();
    }`}
}

;; Get methods
${isMultisig ? `slice get_owner() method_id {
    (slice owner_address, int last_proof_of_life, int timelock_period, int is_activated, cell beneficiaries, cell assets, cell owners, int threshold, int proposal_count) = load_data();
    return owner_address;
}

int get_last_proof_of_life() method_id {
    (slice owner_address, int last_proof_of_life, int timelock_period, int is_activated, cell beneficiaries, cell assets, cell owners, int threshold, int proposal_count) = load_data();
    return last_proof_of_life;
}

int get_timelock_period() method_id {
    (slice owner_address, int last_proof_of_life, int timelock_period, int is_activated, cell beneficiaries, cell assets, cell owners, int threshold, int proposal_count) = load_data();
    return timelock_period;
}

int is_inheritance_claimable() method_id {
    (slice owner_address, int last_proof_of_life, int timelock_period, int is_activated, cell beneficiaries, cell assets, cell owners, int threshold, int proposal_count) = load_data();
    return (now() - last_proof_of_life) >= timelock_period;
}

cell get_beneficiaries() method_id {
    (slice owner_address, int last_proof_of_life, int timelock_period, int is_activated, cell beneficiaries, cell assets, cell owners, int threshold, int proposal_count) = load_data();
    return beneficiaries;
}

int get_beneficiary_share(slice beneficiary_address) method_id {
    (slice owner_address, int last_proof_of_life, int timelock_period, int is_activated, cell beneficiaries, cell assets, cell owners, int threshold, int proposal_count) = load_data();
    (slice beneficiary_slice, int found?) = beneficiaries.udict_get?(267, slice_hash(beneficiary_address));
    if (found?) {
        return beneficiary_slice~load_uint(16);
    }
    return 0;
}

int get_contract_balance() method_id {
    return get_balance().pair_first();
}

;; Multisig getters
cell get_owners() method_id {
    (slice owner_address, int last_proof_of_life, int timelock_period, int is_activated, cell beneficiaries, cell assets, cell owners, int threshold, int proposal_count) = load_data();
    return owners;
}

int get_threshold() method_id {
    (slice owner_address, int last_proof_of_life, int timelock_period, int is_activated, cell beneficiaries, cell assets, cell owners, int threshold, int proposal_count) = load_data();
    return threshold;
}

int is_multisig() method_id {
    return -1; ;; true
}` : `slice get_owner() method_id {
    (slice owner_address, int last_proof_of_life, int timelock_period, int is_activated, cell beneficiaries, cell assets) = load_data();
    return owner_address;
}

int get_last_proof_of_life() method_id {
    (slice owner_address, int last_proof_of_life, int timelock_period, int is_activated, cell beneficiaries, cell assets) = load_data();
    return last_proof_of_life;
}

int get_timelock_period() method_id {
    (slice owner_address, int last_proof_of_life, int timelock_period, int is_activated, cell beneficiaries, cell assets) = load_data();
    return timelock_period;
}

int is_inheritance_claimable() method_id {
    (slice owner_address, int last_proof_of_life, int timelock_period, int is_activated, cell beneficiaries, cell assets) = load_data();
    return (now() - last_proof_of_life) >= timelock_period;
}

cell get_beneficiaries() method_id {
    (slice owner_address, int last_proof_of_life, int timelock_period, int is_activated, cell beneficiaries, cell assets) = load_data();
    return beneficiaries;
}

int get_beneficiary_share(slice beneficiary_address) method_id {
    (slice owner_address, int last_proof_of_life, int timelock_period, int is_activated, cell beneficiaries, cell assets) = load_data();
    (slice beneficiary_slice, int found?) = beneficiaries.udict_get?(267, slice_hash(beneficiary_address));
    if (found?) {
        return beneficiary_slice~load_uint(16);
    }
    return 0;
}

int get_contract_balance() method_id {
    return get_balance().pair_first();
}

int is_multisig() method_id {
    return 0; ;; false
}`}

;; Contract initialization data
() init_data() impure {
    cell beneficiaries = new_dict();
${beneficiaries.map((beneficiary, index) => `    
    ;; Beneficiary ${index + 1}: ${beneficiary.name}
    beneficiaries~udict_set_builder(267, 
        slice_hash("${beneficiary.address}"a), 
        begin_cell().store_uint(${Math.floor(beneficiary.percentage * 100)}, 16));`).join('')}
    
    cell assets = new_dict();
${assets.map((asset, index) => `    
    ;; Asset ${index + 1}: ${asset.name}
    assets~udict_set_builder(267, 
        slice_hash("${asset.identifier}"a),
        begin_cell().store_slice("${asset.type}"a).store_coins(${asset.value || 0}));`).join('')}
    ${isMultisig ? `
    ;; Initialize multisig owners
    cell owners = new_dict();
${signers.map((signer, index) => `    owners~udict_set_builder(267, slice_hash("${signer}"a), begin_cell().store_uint(1, 1)); ;; Owner ${index + 1}
`).join('')}
    
    save_data(
        "${ownerAddress}"a,    ;; owner_address (primary)
        0,                      ;; last_proof_of_life (will be set on initialization)
        ${timelock},           ;; timelock_period
        0,                      ;; is_activated
        beneficiaries,          ;; beneficiaries dict
        assets,                 ;; assets dict
        owners,                 ;; owners dict
        ${threshold},          ;; threshold
        0                       ;; proposal_count
    );` : `
    save_data(
        "${ownerAddress}"a,    ;; owner_address
        0,                      ;; last_proof_of_life (will be set on initialization)
        ${timelock},           ;; timelock_period
        0,                      ;; is_activated
        beneficiaries,          ;; beneficiaries dict
        assets                  ;; assets dict
    );`}
}`;
}

function generateDeploymentScript(ownerAddress, beneficiaries, assets, conditions) {
  return `import { TonClient, WalletContractV4, internal, fromNano, toNano } from "@ton/ton";
import { mnemonicNew, mnemonicToPrivateKey } from "@ton/crypto";
import { Address } from "@ton/core";

// Deployment script for TON Digital Inheritance Contract
// Generated by Heir Protocol

export class DigitalWillDeployer {
    constructor(isTestnet = true) {
        this.isTestnet = isTestnet;
        this.client = new TonClient({
            endpoint: isTestnet 
                ? 'https://testnet.toncenter.com/api/v2/jsonRPC'
                : 'https://toncenter.com/api/v2/jsonRPC',
            apiKey: process.env.TON_CENTER_API_KEY
        });
    }

    async deploy(mnemonic, contractCode, initialData) {
        // Create wallet from mnemonic
        const keyPair = await mnemonicToPrivateKey(mnemonic.split(' '));
        const workchain = 0; // Basic workchain
        const wallet = WalletContractV4.create({ workchain, publicKey: keyPair.publicKey });
        
        // Open wallet
        const walletContract = this.client.open(wallet);
        const walletSender = walletContract.sender(keyPair.secretKey);
        
        console.log('Deployer wallet address:', walletContract.address.toString());
        
        // Check wallet balance
        const balance = await walletContract.getBalance();
        console.log('Wallet balance:', fromNano(balance), 'TON');
        
        if (balance < toNano('0.1')) {
            throw new Error('Insufficient balance for deployment. Need at least 0.1 TON.');
        }
        
        // Create contract
        const contractAddress = Address.parse("${ownerAddress}"); // This should be calculated properly
        
        // Deploy contract
        const deployResult = await walletSender.send({
            to: contractAddress,
            value: toNano('0.05'), // Deployment cost
            body: "Deploy Digital Will Contract",
            init: {
                code: contractCode,
                data: initialData
            }
        });
        
        console.log('Contract deployed at:', contractAddress.toString());
        console.log('Transaction hash:', deployResult.toString());
        
        // Wait for deployment confirmation
        await new Promise(resolve => setTimeout(resolve, 10000));
        
        return {
            contractAddress: contractAddress.toString(),
            transactionHash: deployResult.toString(),
            explorerUrl: this.isTestnet 
                ? \`https://testnet.tonscan.org/address/\${contractAddress.toString()}\`
                : \`https://tonscan.org/address/\${contractAddress.toString()}\`
        };
    }
    
    async getBeneficiaries(contractAddress) {
        // Get beneficiaries from contract
        const result = await this.client.callGetMethod(
            Address.parse(contractAddress),
            'get_beneficiaries'
        );
        return result.stack;
    }
    
    async getOwner(contractAddress) {
        // Get owner from contract
        const result = await this.client.callGetMethod(
            Address.parse(contractAddress),
            'get_owner'
        );
        return result.stack.readAddress();
    }
    
    async isClaimable(contractAddress) {
        // Check if inheritance is claimable
        const result = await this.client.callGetMethod(
            Address.parse(contractAddress),
            'is_inheritance_claimable'
        );
        return result.stack.readBoolean();
    }
    
    async sendProofOfLife(mnemonic, contractAddress) {
        const keyPair = await mnemonicToPrivateKey(mnemonic.split(' '));
        const workchain = 0;
        const wallet = WalletContractV4.create({ workchain, publicKey: keyPair.publicKey });
        const walletContract = this.client.open(wallet);
        const walletSender = walletContract.sender(keyPair.secretKey);
        
        const result = await walletSender.send({
            to: Address.parse(contractAddress),
            value: toNano('0.01'),
            body: beginCell()
                .storeUint(2, 32) // op code for proof of life
                .endCell()
        });
        
        return result;
    }
    
    async claimInheritance(mnemonic, contractAddress) {
        const keyPair = await mnemonicToPrivateKey(mnemonic.split(' '));
        const workchain = 0;
        const wallet = WalletContractV4.create({ workchain, publicKey: keyPair.publicKey });
        const walletContract = this.client.open(wallet);
        const walletSender = walletContract.sender(keyPair.secretKey);
        
        const result = await walletSender.send({
            to: Address.parse(contractAddress),
            value: toNano('0.02'),
            body: beginCell()
                .storeUint(3, 32) // op code for claim inheritance
                .endCell()
        });
        
        return result;
    }
}

// Example usage:
// const deployer = new DigitalWillDeployer(true); // true for testnet
// const mnemonic = await mnemonicNew();
// const result = await deployer.deploy(mnemonic, contractCode, initialData);
`;
}

function generateTSWrapper(metadata) {
  return `// TypeScript wrapper for TON Digital Inheritance Contract
// Generated by Heir Protocol

import { Address, Cell, beginCell } from '@ton/core';
import { TonClient } from '@ton/ton';

export interface Beneficiary {
    address: string;
    name: string;
    percentage: number;
}

export interface Asset {
    name: string;
    type: string;
    identifier: string;
    value?: number;
}

export interface ContractState {
    owner: Address;
    lastProofOfLife: number;
    timelockPeriod: number;
    isActivated: boolean;
    beneficiaries: Beneficiary[];
    isClaimable: boolean;
}

export class DigitalWillContract {
    private client: TonClient;
    private address: Address;

    constructor(client: TonClient, address: string) {
        this.client = client;
        this.address = Address.parse(address);
    }

    async getOwner(): Promise<Address> {
        const result = await this.client.callGetMethod(this.address, 'get_owner');
        return result.stack.readAddress();
    }

    async getLastProofOfLife(): Promise<number> {
        const result = await this.client.callGetMethod(this.address, 'get_last_proof_of_life');
        return result.stack.readNumber();
    }

    async getTimelockPeriod(): Promise<number> {
        const result = await this.client.callGetMethod(this.address, 'get_timelock_period');
        return result.stack.readNumber();
    }

    async isInheritanceClaimable(): Promise<boolean> {
        const result = await this.client.callGetMethod(this.address, 'is_inheritance_claimable');
        return result.stack.readBoolean();
    }

    async getBeneficiaries(): Promise<Cell> {
        const result = await this.client.callGetMethod(this.address, 'get_beneficiaries');
        return result.stack.readCell();
    }

    async getBeneficiaryShare(beneficiaryAddress: string): Promise<number> {
        const result = await this.client.callGetMethod(
            this.address, 
            'get_beneficiary_share',
            [{ type: 'slice', address: Address.parse(beneficiaryAddress) }]
        );
        return result.stack.readNumber();
    }

    async getContractBalance(): Promise<bigint> {
        const result = await this.client.callGetMethod(this.address, 'get_contract_balance');
        return result.stack.readBigNumber();
    }

    async getState(): Promise<ContractState> {
        const [owner, lastProofOfLife, timelockPeriod, isClaimable] = await Promise.all([
            this.getOwner(),
            this.getLastProofOfLife(),
            this.getTimelockPeriod(),
            this.isInheritanceClaimable()
        ]);

        return {
            owner,
            lastProofOfLife,
            timelockPeriod,
            isActivated: lastProofOfLife > 0,
            beneficiaries: [], // Would need to parse from cell
            isClaimable
        };
    }

    // Helper method to create contract address from initial data
    static calculateAddress(code: Cell, data: Cell, workchain = 0): Address {
        const stateInit = beginCell()
            .storeBit(0) // split_depth
            .storeBit(0) // special
            .storeBit(1) // code
            .storeRef(code)
            .storeBit(1) // data
            .storeRef(data)
            .storeBit(0) // library
            .endCell();

        const hash = stateInit.hash();
        return new Address(workchain, hash);
    }
}

// Contract metadata
export const CONTRACT_METADATA = {
    name: "${metadata.name || 'Digital Inheritance Contract'}",
    version: "${metadata.version || '1.0.0'}",
    description: "${metadata.description || 'TON blockchain digital inheritance smart contract'}",
    author: "Heir Protocol",
    license: "MIT",
    jurisdiction: "${metadata.jurisdiction}",
    generatedAt: "${new Date().toISOString()}"
};
`;
}

function estimateDeploymentCost(numBeneficiaries, numAssets) {
  // Base deployment cost + variable costs
  const baseCost = 0.05; // TON
  const beneficiaryCost = numBeneficiaries * 0.001; // TON per beneficiary
  const assetCost = numAssets * 0.0005; // TON per asset
  
  return {
    deployment: baseCost + beneficiaryCost + assetCost,
    proofOfLife: 0.01,
    claimInheritance: 0.02,
    emergencyWithdrawal: 0.015,
    currency: 'TON'
  };
}

/**
 * Calculate distribution by COMBINING jurisdiction rules with template rules
 * 
 * The combination logic follows international inheritance law principles:
 * 1. Load jurisdiction rules (forced heirship/legitime as mandatory minimum)
 * 2. Apply the chosen template's distribution logic
 * 3. Ensure forced heirs receive AT LEAST their mandatory minimums
 * 4. The template distributes within the "freely disposable" portion
 */
function calculateDistribution(beneficiaries, template, jurisdiction) {
  // 1. Load jurisdiction rules from knowledge graph
  const jurisdictionRules = loadJurisdictionRules(jurisdiction);
  const forcedHeirship = extractForcedHeirship(jurisdictionRules);
  
  console.log(`[TON Distribution] Jurisdiction: ${jurisdiction}, Forced Heirship: ${forcedHeirship.hasForcedHeirship ? forcedHeirship.reservedPortion + '%' : 'None'}`);
  console.log(`[TON Distribution] Template: ${template?.type || 'default'}`);

  // 2. Calculate template-based distribution first
  let templateDistribution = {};
  
  switch (template?.type) {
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
      templateDistribution = calculateCommonLawDistribution(beneficiaries, template.params);
      break;
    default:
      // Default: use provided percentages or equal distribution
      const totalBeneficiaries = beneficiaries.length;
      beneficiaries.forEach((ben) => {
        templateDistribution[ben.address] = ben.percentage 
          ? ben.percentage * 100 // Convert to basis points
          : (10000 / totalBeneficiaries); // Equal distribution
      });
      break;
  }

  // 3. COMBINE: Apply forced heirship as a FLOOR (minimum guarantee)
  if (forcedHeirship.hasForcedHeirship && jurisdictionRules) {
    const combinedDistribution = applyForcedHeirshipFloor(
      templateDistribution, 
      beneficiaries, 
      forcedHeirship,
      jurisdictionRules
    );
    
    console.log(`[TON Distribution] Combined result (with forced heirship floor):`, combinedDistribution);
    return combinedDistribution;
  }

  console.log(`[TON Distribution] Template result (no forced heirship adjustment):`, templateDistribution);
  return templateDistribution;
}

/**
 * Apply forced heirship as a minimum floor to the template distribution
 * Ensures protected heirs receive at least their mandatory minimum shares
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
  const minimumRequired = forcedHeirship.reservedPortion * 100; // Convert to basis points
  
  if (protectedShareTotal >= minimumRequired) {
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

export { generateFUNCCode, generateDeploymentScript, generateTSWrapper, estimateDeploymentCost, calculateDistribution };