/**
 * Multi-Chain Security Validator
 * Extends Trail of Bits security patterns to Solana (Rust) and TON (FunC) contracts
 * Provides comprehensive security validation across all supported blockchains
 */

import pkg from 'js-sha3';
const { keccak256 } = pkg;

/**
 * Solana/Rust-specific security rules
 */
const SOLANA_SECURITY_RULES = {
  entryPoints: {
    instructions: [
      'initialize', 'deposit', 'claim', 'update_beneficiaries',
      'reset_timer', 'terminate', 'withdraw'
    ],
    privileged: [
      'update_beneficiaries', 'terminate', 'reset_timer', 
      'set_oracle', 'update_config'
    ],
    external: ['claim', 'claim_token', 'check_status']
  },
  
  vulnerabilities: {
    accountValidation: {
      pattern: /AccountInfo|account_info/,
      check: /has_one|constraint|#\[account\(.*owner.*\)\]/,
      severity: 'CRITICAL',
      recommendation: 'Ensure all accounts are properly validated with owner and signer checks'
    },
    arithmeticOverflow: {
      pattern: /\+|-|\*/,
      check: /checked_add|checked_sub|checked_mul|saturating_/,
      severity: 'HIGH',
      recommendation: 'Use checked arithmetic operations to prevent overflows'
    },
    reentrancy: {
      pattern: /invoke_signed|cpi::transfer/,
      check: /set_return_data|verify/,
      severity: 'HIGH',
      recommendation: 'Implement proper state checks before and after CPI calls'
    },
    pdaValidation: {
      pattern: /find_program_address/,
      check: /bump.*=|seeds.*=|key\(\)/,
      severity: 'HIGH',
      recommendation: 'Verify PDA derivation with correct seeds and bump'
    },
    signerChecks: {
      pattern: /is_signer/,
      check: /require.*is_signer|constraint.*signer/,
      severity: 'CRITICAL',
      recommendation: 'Verify signer authority for privileged operations'
    },
    rentExemption: {
      pattern: /create_account|allocate/,
      check: /rent.*exempt|minimum_balance/,
      severity: 'MEDIUM',
      recommendation: 'Ensure accounts are rent-exempt to prevent deletion'
    },
    closeAccount: {
      pattern: /close.*account|lamports.*0/,
      check: /close.*=|remaining_accounts/,
      severity: 'MEDIUM',
      recommendation: 'Properly close accounts to reclaim lamports'
    }
  },
  
  anchorPatterns: {
    hasErrorCodes: /pub enum.*Error/,
    hasAccessControl: /#\[access_control\]/,
    hasSeeds: /seeds.*=.*\[/,
    hasConstraints: /#\[account\(.*constraint/
  },
  
  bestPractices: {
    useAnchorErrorCodes: 'Define custom error codes using Anchor error enum',
    implementAccessControl: 'Use Anchor access_control attribute for authorization',
    validatePDAs: 'Verify PDA seeds and bumps in account constraints',
    checkRentExemption: 'Ensure all accounts maintain rent-exempt balance'
  }
};

/**
 * TON/FunC-specific security rules
 */
const TON_SECURITY_RULES = {
  entryPoints: {
    receivers: [
      'recv_internal', 'recv_external', 
      'claim', 'update_beneficiaries', 'reset_timer'
    ],
    privileged: [
      'update_beneficiaries', 'terminate', 'reset_timer',
      'withdraw_funds', 'update_config'
    ],
    external: ['claim', 'get_beneficiary_share', 'get_status']
  },
  
  vulnerabilities: {
    msgValueCheck: {
      pattern: /msg_value|amount/,
      check: /throw_unless|throw_if.*<|>/,
      severity: 'HIGH',
      recommendation: 'Validate message value to prevent insufficient funds attacks'
    },
    bounceHandling: {
      pattern: /BOUNCE|bounced/,
      check: /bounced\(\)|handle_bounce/,
      severity: 'CRITICAL',
      recommendation: 'Implement bounce message handlers to prevent fund loss'
    },
    gasManagement: {
      pattern: /accept_message|set_gas_limit/,
      check: /gas_consumed|check_gas/,
      severity: 'HIGH',
      recommendation: 'Monitor gas consumption and implement gas limits'
    },
    integerOverflow: {
      pattern: /\+|-|\*|\//,
      check: /throw_if.*overflow|check_overflow/,
      severity: 'HIGH',
      recommendation: 'Check for integer overflows in arithmetic operations'
    },
    cellOverflow: {
      pattern: /begin_cell|store_/,
      check: /cell_depth|builder_refs|builder_bits/,
      severity: 'MEDIUM',
      recommendation: 'Verify cell size limits (1023 bits, 4 refs)'
    },
    sliceValidation: {
      pattern: /load_int|load_uint|load_bits/,
      check: /slice_bits|slice_empty|slice_refs/,
      severity: 'HIGH',
      recommendation: 'Check slice has sufficient data before loading'
    },
    storageInit: {
      pattern: /get_data\(\)|set_data/,
      check: /null\?|dict_empty/,
      severity: 'CRITICAL',
      recommendation: 'Initialize storage properly and handle empty states'
    },
    externalMessages: {
      pattern: /recv_external/,
      check: /check_signature|verify_signature/,
      severity: 'CRITICAL',
      recommendation: 'Validate signatures for external messages'
    }
  },
  
  funcPatterns: {
    hasOpCodes: /^0x[0-9a-f]{8}/m,
    hasInlineAsm: /asm\(|PUSHINT|PUSHSLICE/,
    hasGetMethods: /method_id\(|get_.*\(\)/,
    hasReceivers: /recv_internal|recv_external/
  },
  
  bestPractices: {
    handleBounces: 'Implement bounce message handlers',
    validateSlices: 'Check slice boundaries before loading data',
    manageGas: 'Monitor and limit gas consumption',
    secureExternals: 'Validate signatures on external messages'
  }
};

/**
 * Analyze Solana/Rust contract for security vulnerabilities
 */
export function analyzeSolanaSecurityVulnerabilities(contractCode) {
  const vulnerabilities = [];
  
  Object.entries(SOLANA_SECURITY_RULES.vulnerabilities).forEach(([vulnType, config]) => {
    if (config.pattern.test(contractCode)) {
      // Check if mitigation exists
      const hasMitigation = config.check && config.check.test(contractCode);
      
      if (!hasMitigation) {
        vulnerabilities.push({
          type: vulnType,
          severity: config.severity,
          recommendation: config.recommendation,
          line: findLineNumber(contractCode, config.pattern),
          blockchain: 'solana'
        });
      }
    }
  });
  
  // Check for Anchor best practices
  if (contractCode.includes('#[program]')) {
    // It's an Anchor program
    if (!SOLANA_SECURITY_RULES.anchorPatterns.hasErrorCodes.test(contractCode)) {
      vulnerabilities.push({
        type: 'missingErrorCodes',
        severity: 'MEDIUM',
        recommendation: SOLANA_SECURITY_RULES.bestPractices.useAnchorErrorCodes,
        blockchain: 'solana'
      });
    }
    
    if (!SOLANA_SECURITY_RULES.anchorPatterns.hasAccessControl.test(contractCode)) {
      vulnerabilities.push({
        type: 'missingAccessControl',
        severity: 'HIGH',
        recommendation: SOLANA_SECURITY_RULES.bestPractices.implementAccessControl,
        blockchain: 'solana'
      });
    }
  }
  
  return vulnerabilities;
}

/**
 * Analyze TON/FunC contract for security vulnerabilities
 */
export function analyzeTONSecurityVulnerabilities(contractCode) {
  const vulnerabilities = [];
  
  Object.entries(TON_SECURITY_RULES.vulnerabilities).forEach(([vulnType, config]) => {
    if (config.pattern.test(contractCode)) {
      // Check if mitigation exists
      const hasMitigation = config.check && config.check.test(contractCode);
      
      if (!hasMitigation) {
        vulnerabilities.push({
          type: vulnType,
          severity: config.severity,
          recommendation: config.recommendation,
          line: findLineNumber(contractCode, config.pattern),
          blockchain: 'ton'
        });
      }
    }
  });
  
  // Check for FunC best practices
  if (!contractCode.includes('recv_internal')) {
    vulnerabilities.push({
      type: 'missingInternalReceiver',
      severity: 'CRITICAL',
      recommendation: 'Implement recv_internal to handle internal messages',
      blockchain: 'ton'
    });
  }
  
  if (contractCode.includes('recv_external') && !contractCode.includes('check_signature')) {
    vulnerabilities.push({
      type: 'unsecuredExternalReceiver',
      severity: 'CRITICAL',
      recommendation: TON_SECURITY_RULES.bestPractices.secureExternals,
      blockchain: 'ton'
    });
  }
  
  return vulnerabilities;
}

/**
 * Identify and analyze entry points for Solana contracts
 */
export function analyzeSolanaEntryPoints(contractCode) {
  const entryPoints = {
    instructions: [],
    privileged: [],
    external: []
  };
  
  // For Anchor programs
  if (contractCode.includes('#[program]')) {
    const instructionPattern = /pub fn\s+(\w+)\s*\([^)]*\)\s*->\s*Result/g;
    let match;
    
    while ((match = instructionPattern.exec(contractCode)) !== null) {
      const funcName = match[1];
      
      // Check if it has access control
      const funcIndex = match.index;
      const prevCode = contractCode.substring(Math.max(0, funcIndex - 200), funcIndex);
      const hasAccessControl = prevCode.includes('#[access_control');
      
      const entry = {
        name: funcName,
        hasAccessControl,
        line: findLineNumber(contractCode, new RegExp(`pub fn\\s+${funcName}`))
      };
      
      // Categorize
      if (SOLANA_SECURITY_RULES.entryPoints.privileged.includes(funcName)) {
        entryPoints.privileged.push(entry);
      } else if (SOLANA_SECURITY_RULES.entryPoints.external.includes(funcName)) {
        entryPoints.external.push(entry);
      }
      
      entryPoints.instructions.push(entry);
    }
  }
  // For native Solana programs
  else {
    const processorPattern = /fn\s+process_instruction/;
    if (processorPattern.test(contractCode)) {
      entryPoints.instructions.push({
        name: 'process_instruction',
        line: findLineNumber(contractCode, processorPattern)
      });
    }
  }
  
  return entryPoints;
}

/**
 * Identify and analyze entry points for TON contracts
 */
export function analyzeTONEntryPoints(contractCode) {
  const entryPoints = {
    receivers: [],
    getters: [],
    internal: []
  };
  
  // Find recv_internal
  if (/recv_internal/.test(contractCode)) {
    entryPoints.receivers.push({
      name: 'recv_internal',
      type: 'internal',
      line: findLineNumber(contractCode, /recv_internal/)
    });
  }
  
  // Find recv_external  
  if (/recv_external/.test(contractCode)) {
    entryPoints.receivers.push({
      name: 'recv_external',
      type: 'external',
      line: findLineNumber(contractCode, /recv_external/)
    });
  }
  
  // Find get methods
  const getMethodPattern = /(\w+)\s*\(\)\s+method_id\(/g;
  let match;
  
  while ((match = getMethodPattern.exec(contractCode)) !== null) {
    entryPoints.getters.push({
      name: match[1],
      line: findLineNumber(contractCode, new RegExp(match[1]))
    });
  }
  
  // Find internal functions (starting with op codes)
  const opCodePattern = /^(0x[0-9a-f]{8})\s+"([^"]+)"/gm;
  while ((match = opCodePattern.exec(contractCode)) !== null) {
    entryPoints.internal.push({
      opCode: match[1],
      name: match[2],
      line: findLineNumber(contractCode, new RegExp(match[1]))
    });
  }
  
  return entryPoints;
}

/**
 * Validate properties for Solana contracts
 */
export function validateSolanaProperties(contractData) {
  const results = {
    passed: [],
    failed: [],
    warnings: []
  };
  
  const properties = [
    {
      name: 'All instructions have access control',
      check: () => contractData.entryPoints?.every(ep => ep.hasAccessControl),
      critical: true
    },
    {
      name: 'PDA seeds are validated',
      check: () => contractData.code?.includes('seeds =') && contractData.code?.includes('bump ='),
      critical: true
    },
    {
      name: 'Rent exemption checked',
      check: () => contractData.code?.includes('rent_exempt'),
      critical: false
    },
    {
      name: 'Error codes defined',
      check: () => contractData.code?.includes('ErrorCode') || contractData.code?.includes('pub enum Error'),
      critical: false
    }
  ];
  
  properties.forEach(prop => {
    try {
      if (prop.check()) {
        results.passed.push(prop.name);
      } else if (prop.critical) {
        results.failed.push({
          name: prop.name,
          severity: 'CRITICAL'
        });
      } else {
        results.warnings.push({
          name: prop.name,
          severity: 'WARNING'
        });
      }
    } catch (e) {
      // Property check failed
      results.warnings.push({
        name: prop.name,
        severity: 'WARNING',
        error: e.message
      });
    }
  });
  
  return results;
}

/**
 * Validate properties for TON contracts
 */
export function validateTONProperties(contractData) {
  const results = {
    passed: [],
    failed: [],
    warnings: []
  };
  
  const properties = [
    {
      name: 'Bounce handler implemented',
      check: () => contractData.code?.includes('bounced()') || contractData.code?.includes('BOUNCE'),
      critical: true
    },
    {
      name: 'Storage initialization checked',
      check: () => contractData.code?.includes('null?') || contractData.code?.includes('dict_empty'),
      critical: true
    },
    {
      name: 'Gas limits implemented',
      check: () => contractData.code?.includes('accept_message') || contractData.code?.includes('gas_consumed'),
      critical: false
    },
    {
      name: 'External message validation',
      check: () => !contractData.code?.includes('recv_external') || contractData.code?.includes('check_signature'),
      critical: true
    },
    {
      name: 'Slice validation before loading',
      check: () => contractData.code?.includes('slice_empty') || contractData.code?.includes('slice_bits'),
      critical: false
    }
  ];
  
  properties.forEach(prop => {
    try {
      if (prop.check()) {
        results.passed.push(prop.name);
      } else if (prop.critical) {
        results.failed.push({
          name: prop.name,
          severity: 'CRITICAL'
        });
      } else {
        results.warnings.push({
          name: prop.name,
          severity: 'WARNING'
        });
      }
    } catch (e) {
      results.warnings.push({
        name: prop.name,
        severity: 'WARNING',
        error: e.message
      });
    }
  });
  
  return results;
}

/**
 * Generate multi-chain security report
 */
export function generateMultiChainSecurityReport(contractCode, contractData, blockchain) {
  let vulnerabilities = [];
  let entryPoints = {};
  let properties = {};
  
  // Run blockchain-specific analysis
  switch (blockchain) {
    case 'solana':
      vulnerabilities = analyzeSolanaSecurityVulnerabilities(contractCode);
      entryPoints = analyzeSolanaEntryPoints(contractCode);
      properties = validateSolanaProperties({ code: contractCode, ...contractData });
      break;
      
    case 'ton':
      vulnerabilities = analyzeTONSecurityVulnerabilities(contractCode);
      entryPoints = analyzeTONEntryPoints(contractCode);
      properties = validateTONProperties({ code: contractCode, ...contractData });
      break;
      
    default:
      // Fall back to EVM analysis (handled by original validator)
      return null;
  }
  
  // Calculate security score
  let securityScore = 100;
  const summary = {
    securityScore: 100,
    criticalIssues: 0,
    highIssues: 0,
    mediumIssues: 0,
    lowIssues: 0,
    blockchain
  };
  
  vulnerabilities.forEach(vuln => {
    switch (vuln.severity) {
      case 'CRITICAL':
        summary.criticalIssues++;
        securityScore -= 30;
        break;
      case 'HIGH':
        summary.highIssues++;
        securityScore -= 20;
        break;
      case 'MEDIUM':
        summary.mediumIssues++;
        securityScore -= 10;
        break;
      case 'LOW':
        summary.lowIssues++;
        securityScore -= 5;
        break;
    }
  });
  
  // Property failures
  properties.failed?.forEach(fail => {
    if (fail.severity === 'CRITICAL') {
      summary.criticalIssues++;
      securityScore -= 25;
    }
  });
  
  summary.securityScore = Math.max(0, securityScore);
  
  // Generate recommendations
  const recommendations = generateMultiChainRecommendations(
    summary, 
    vulnerabilities, 
    blockchain
  );
  
  return {
    timestamp: new Date().toISOString(),
    blockchain,
    summary,
    vulnerabilities,
    entryPoints,
    properties,
    recommendations,
    contractHash: generateContractHash(contractCode)
  };
}

/**
 * Generate blockchain-specific recommendations
 */
function generateMultiChainRecommendations(summary, vulnerabilities, blockchain) {
  const recommendations = [];
  
  // Critical vulnerabilities
  if (summary.criticalIssues > 0) {
    recommendations.push({
      priority: 'CRITICAL',
      action: `Address all critical ${blockchain} vulnerabilities before deployment`,
      details: 'Critical issues can lead to complete loss of funds or contract compromise'
    });
  }
  
  // Blockchain-specific recommendations
  switch (blockchain) {
    case 'solana':
      if (vulnerabilities.some(v => v.type === 'accountValidation')) {
        recommendations.push({
          priority: 'HIGH',
          action: 'Implement comprehensive account validation',
          details: 'Use Anchor constraints or manual checks for owner, signer, and PDA validation'
        });
      }
      if (vulnerabilities.some(v => v.type === 'arithmeticOverflow')) {
        recommendations.push({
          priority: 'HIGH',
          action: 'Use checked arithmetic operations',
          details: 'Replace basic operators with checked_add, checked_sub, checked_mul'
        });
      }
      break;
      
    case 'ton':
      if (vulnerabilities.some(v => v.type === 'bounceHandling')) {
        recommendations.push({
          priority: 'CRITICAL',
          action: 'Implement bounce message handlers',
          details: 'Add bounced() function to handle failed message bounces'
        });
      }
      if (vulnerabilities.some(v => v.type === 'externalMessages')) {
        recommendations.push({
          priority: 'CRITICAL',
          action: 'Secure external message receivers',
          details: 'Implement signature validation for all external messages'
        });
      }
      break;
  }
  
  // Professional audit recommendation
  if (summary.securityScore < 70) {
    recommendations.push({
      priority: 'CRITICAL',
      action: `Require professional ${blockchain} security audit before mainnet`,
      details: `Security score ${summary.securityScore}/100 is below threshold`
    });
  }
  
  return recommendations;
}

/**
 * Helper functions
 */
function findLineNumber(code, pattern) {
  const lines = code.split('\n');
  for (let i = 0; i < lines.length; i++) {
    if (pattern.test(lines[i])) {
      return i + 1;
    }
  }
  return null;
}

function generateContractHash(contractCode) {
  return '0x' + keccak256(contractCode);
}

export default {
  analyzeSolanaSecurityVulnerabilities,
  analyzeTONSecurityVulnerabilities,
  analyzeSolanaEntryPoints,
  analyzeTONEntryPoints,
  validateSolanaProperties,
  validateTONProperties,
  generateMultiChainSecurityReport
};