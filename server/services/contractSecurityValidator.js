/**
 * Contract Security Validator
 * Implements security patterns from Trail of Bits skills repository
 * Provides comprehensive security validation for generated smart contracts
 */

import pkg from 'js-sha3';
const { keccak256 } = pkg;

/**
 * Security validation rules based on Trail of Bits patterns
 */
const SECURITY_RULES = {
  // Entry point analysis patterns
  entryPoints: {
    stateChanging: [
      'setModule', 'resetModule', 'claimModule',
      'updateBeneficiaries', 'claim', 'claimToken',
      'terminateContract', 'resetTimer', 'setOracle'
    ],
    privileged: [
      'updateBeneficiaries', 'terminateContract', 
      'resetTimer', 'setOracle', 'proposeSetOracle',
      'executeSetOracle'
    ],
    external: [
      'claim', 'claimToken', 'claimByEmail', 'claimModule'
    ]
  },
  
  // Vulnerability patterns to detect
  vulnerabilities: {
    reentrancy: {
      pattern: /\.call\{.*\}\(.*\)/,
      severity: 'HIGH',
      recommendation: 'Use ReentrancyGuard modifier on all external functions'
    },
    uncheckedCall: {
      pattern: /\.call\(/,
      severity: 'MEDIUM',
      recommendation: 'Always check return value of external calls'
    },
    arithmeticOverflow: {
      pattern: /\+|-|\*(?!.*SafeMath)/,
      severity: 'LOW', // Solidity 0.8+ has built-in overflow protection
      recommendation: 'Consider explicit checks for critical calculations'
    },
    timestampDependence: {
      pattern: /block\.timestamp/,
      severity: 'LOW',
      recommendation: 'Be aware of miner manipulation for time-based logic'
    },
    txOriginAuth: {
      pattern: /tx\.origin/,
      severity: 'HIGH',
      recommendation: 'Use msg.sender instead of tx.origin for authentication'
    },
    delegatecall: {
      pattern: /delegatecall/,
      severity: 'CRITICAL',
      recommendation: 'Avoid delegatecall unless absolutely necessary'
    },
    selfdestruct: {
      pattern: /selfdestruct|suicide/,
      severity: 'CRITICAL',
      recommendation: 'Avoid selfdestruct in favor of pausable patterns'
    }
  },
  
  // Access control patterns
  accessControl: {
    modifiers: ['onlyOwner', 'onlyOwners', 'onlyWhenActive', 'onlyAfterLockup'],
    patterns: {
      ownershipTransfer: /transferOwnership|renounceOwnership/,
      multisig: /threshold|confirmations|proposals/,
      timelocks: /lockupPeriod|timer|lastReset/
    }
  },
  
  // Gas optimization patterns
  gasOptimization: {
    storagePatterns: {
      mappingOverArray: 'Use mappings instead of arrays for lookups',
      packedStorage: 'Pack struct variables to save storage slots',
      immutableConstants: 'Use immutable for constructor-set values'
    }
  }
};

/**
 * Property-based testing specifications
 */
const PROPERTY_SPECS = {
  invariants: [
    {
      name: 'Total shares must equal 10000 basis points',
      property: 'sum(beneficiaryShares) === 10000',
      critical: true
    },
    {
      name: 'No beneficiary can have zero or negative shares',
      property: 'all(beneficiaryShares > 0)',
      critical: true
    },
    {
      name: 'Contract must be pausable in emergency',
      property: 'exists(pauseFunction || terminateFunction)',
      critical: true
    },
    {
      name: 'Timer expiry must be in the future',
      property: 'timer > currentTime',
      critical: false
    },
    {
      name: 'Multisig threshold must not exceed signers',
      property: 'threshold <= signersCount',
      critical: true
    }
  ],
  
  stateTransitions: [
    {
      name: 'Claim reduces contract balance',
      pre: 'balance > 0 && !hasClaimed',
      action: 'claim()',
      post: 'balance < balanceBefore && hasClaimed'
    },
    {
      name: 'Timer reset extends deadline',
      pre: 'isActive && isOwner',
      action: 'resetTimer()',
      post: 'lastActivity > lastActivityBefore'
    },
    {
      name: 'Module claim transfers NFT',
      pre: 'timerExpired && nftOwner != beneficiary',
      action: 'claimModule()',
      post: 'nftOwner == beneficiary'
    }
  ]
};

/**
 * Specification compliance checks
 */
const SPECIFICATION_COMPLIANCE = {
  erc20: {
    required: ['transfer', 'transferFrom', 'approve', 'balanceOf'],
    events: ['Transfer', 'Approval']
  },
  erc721: {
    required: ['safeTransferFrom', 'ownerOf', 'isApprovedForAll'],
    events: ['Transfer', 'Approval', 'ApprovalForAll']
  },
  inheritance: {
    required: ['claim', 'updateBeneficiaries', 'isClaimable'],
    events: ['BeneficiaryAdded', 'ClaimExecuted', 'OwnerActivityUpdated']
  }
};

/**
 * Analyze contract for security vulnerabilities
 */
export function analyzeSecurityVulnerabilities(contractCode) {
  const vulnerabilities = [];
  
  Object.entries(SECURITY_RULES.vulnerabilities).forEach(([vulnType, config]) => {
    if (config.pattern.test(contractCode)) {
      // Check for mitigations
      const mitigated = checkMitigation(contractCode, vulnType);
      
      if (!mitigated) {
        vulnerabilities.push({
          type: vulnType,
          severity: config.severity,
          recommendation: config.recommendation,
          line: findLineNumber(contractCode, config.pattern)
        });
      }
    }
  });
  
  return vulnerabilities;
}

/**
 * Identify and analyze entry points
 */
export function analyzeEntryPoints(contractCode) {
  const entryPoints = {
    stateChanging: [],
    privileged: [],
    external: []
  };
  
  // Extract function signatures
  const functionPattern = /function\s+(\w+)\s*\([^)]*\)\s*(external|public|internal|private)?[^{]*\{/g;
  let match;
  
  while ((match = functionPattern.exec(contractCode)) !== null) {
    const funcName = match[1];
    const visibility = match[2] || 'public';
    
    if (visibility === 'external' || visibility === 'public') {
      // Categorize function
      Object.entries(SECURITY_RULES.entryPoints).forEach(([category, functions]) => {
        if (functions.includes(funcName)) {
          entryPoints[category].push({
            name: funcName,
            visibility,
            hasModifiers: checkModifiers(contractCode, funcName),
            line: findLineNumber(contractCode, new RegExp(`function\\s+${funcName}`))
          });
        }
      });
    }
  }
  
  return entryPoints;
}

/**
 * Validate property-based specifications
 */
export function validateProperties(contractData) {
  const results = {
    passed: [],
    failed: [],
    warnings: []
  };
  
  PROPERTY_SPECS.invariants.forEach(spec => {
    const isValid = checkInvariant(contractData, spec);
    
    if (isValid) {
      results.passed.push(spec.name);
    } else if (spec.critical) {
      results.failed.push({
        name: spec.name,
        property: spec.property,
        severity: 'CRITICAL'
      });
    } else {
      results.warnings.push({
        name: spec.name,
        property: spec.property,
        severity: 'WARNING'
      });
    }
  });
  
  return results;
}

/**
 * Check specification compliance
 */
export function checkSpecificationCompliance(contractCode, specifications = ['inheritance']) {
  const compliance = {
    compliant: true,
    missing: [],
    details: {}
  };
  
  specifications.forEach(spec => {
    if (SPECIFICATION_COMPLIANCE[spec]) {
      const specConfig = SPECIFICATION_COMPLIANCE[spec];
      compliance.details[spec] = {
        required: [],
        missing: [],
        events: []
      };
      
      // Check required functions
      specConfig.required.forEach(func => {
        const pattern = new RegExp(`function\\s+${func}\\s*\\(`);
        if (pattern.test(contractCode)) {
          compliance.details[spec].required.push(func);
        } else {
          compliance.details[spec].missing.push(func);
          compliance.compliant = false;
          compliance.missing.push(`${spec}.${func}`);
        }
      });
      
      // Check events
      if (specConfig.events) {
        specConfig.events.forEach(event => {
          const pattern = new RegExp(`event\\s+${event}\\s*\\(`);
          if (pattern.test(contractCode)) {
            compliance.details[spec].events.push(event);
          }
        });
      }
    }
  });
  
  return compliance;
}

/**
 * Generate security report
 */
export function generateSecurityReport(contractCode, contractData) {
  const report = {
    timestamp: new Date().toISOString(),
    summary: {
      securityScore: 100,
      criticalIssues: 0,
      highIssues: 0,
      mediumIssues: 0,
      lowIssues: 0
    },
    vulnerabilities: analyzeSecurityVulnerabilities(contractCode),
    entryPoints: analyzeEntryPoints(contractCode),
    properties: validateProperties(contractData),
    compliance: checkSpecificationCompliance(contractCode),
    gasOptimization: analyzeGasOptimization(contractCode),
    recommendations: []
  };
  
  // Calculate security score
  report.vulnerabilities.forEach(vuln => {
    switch (vuln.severity) {
      case 'CRITICAL':
        report.summary.criticalIssues++;
        report.summary.securityScore -= 30;
        break;
      case 'HIGH':
        report.summary.highIssues++;
        report.summary.securityScore -= 20;
        break;
      case 'MEDIUM':
        report.summary.mediumIssues++;
        report.summary.securityScore -= 10;
        break;
      case 'LOW':
        report.summary.lowIssues++;
        report.summary.securityScore -= 5;
        break;
    }
  });
  
  // Add property failures to score
  report.properties.failed.forEach(fail => {
    if (fail.severity === 'CRITICAL') {
      report.summary.criticalIssues++;
      report.summary.securityScore -= 25;
    }
  });
  
  // Ensure score doesn't go below 0
  report.summary.securityScore = Math.max(0, report.summary.securityScore);
  
  // Generate recommendations
  report.recommendations = generateRecommendations(report);
  
  return report;
}

/**
 * Analyze gas optimization opportunities
 */
function analyzeGasOptimization(contractCode) {
  const optimizations = [];
  
  // Check for array iterations that could be mappings
  if (/for\s*\([^)]*\.length/.test(contractCode)) {
    optimizations.push({
      type: 'STORAGE_ITERATION',
      recommendation: 'Consider using mappings instead of arrays for large datasets',
      gasImpact: 'HIGH'
    });
  }
  
  // Check for repeated storage reads
  if (/storage\s+\w+\s*=.*\n.*\1\.\w+.*\n.*\1\.\w+/.test(contractCode)) {
    optimizations.push({
      type: 'REPEATED_STORAGE_READ',
      recommendation: 'Cache storage variables in memory when accessed multiple times',
      gasImpact: 'MEDIUM'
    });
  }
  
  // Check for string usage
  if (/string\s+(public|private|internal)?\s+\w+/.test(contractCode)) {
    optimizations.push({
      type: 'STRING_STORAGE',
      recommendation: 'Consider using bytes32 for fixed-length strings',
      gasImpact: 'LOW'
    });
  }
  
  return optimizations;
}

/**
 * Helper functions
 */
function checkMitigation(contractCode, vulnType) {
  const mitigations = {
    reentrancy: /ReentrancyGuard|nonReentrant/,
    uncheckedCall: /require\s*\(\s*success/,
    arithmeticOverflow: /SafeMath|pragma\s+solidity\s+\^0\.8/,
    timestampDependence: /lockupPeriod|gracePeriod/,
    txOriginAuth: false, // No mitigation possible, must not use tx.origin
    delegatecall: false, // Should not use delegatecall
    selfdestruct: false // Should not use selfdestruct
  };
  
  return mitigations[vulnType] && mitigations[vulnType].test(contractCode);
}

function checkModifiers(contractCode, funcName) {
  const funcPattern = new RegExp(`function\\s+${funcName}[^{]*`);
  const match = contractCode.match(funcPattern);
  
  if (match) {
    const modifiers = [];
    SECURITY_RULES.accessControl.modifiers.forEach(mod => {
      if (match[0].includes(mod)) {
        modifiers.push(mod);
      }
    });
    return modifiers;
  }
  
  return [];
}

function findLineNumber(code, pattern) {
  const lines = code.split('\n');
  for (let i = 0; i < lines.length; i++) {
    if (pattern.test(lines[i])) {
      return i + 1;
    }
  }
  return null;
}

function checkInvariant(contractData, spec) {
  // Simplified invariant checking - in production, use proper AST analysis
  switch (spec.property) {
    case 'sum(beneficiaryShares) === 10000':
      const totalShares = Object.values(contractData.distribution || {})
        .reduce((sum, share) => sum + share, 0);
      return totalShares === 10000;
      
    case 'all(beneficiaryShares > 0)':
      return Object.values(contractData.distribution || {})
        .every(share => share > 0);
        
    case 'exists(pauseFunction || terminateFunction)':
      return contractData.info?.features?.some(f => 
        f.includes('kill switch') || f.includes('terminate')
      );
      
    case 'threshold <= signersCount':
      if (contractData.ownership?.mode === 'multisig') {
        return contractData.ownership.threshold <= contractData.ownership.signers.length;
      }
      // Non-multisig contracts don't have a threshold invariant to check
      return true;

    default:
      console.warn(`Unknown invariant property: ${spec.property} - treating as unverified`);
      return false;
  }
}

function generateRecommendations(report) {
  const recommendations = [];
  
  // Critical vulnerabilities
  if (report.summary.criticalIssues > 0) {
    recommendations.push({
      priority: 'CRITICAL',
      action: 'Address all critical vulnerabilities before deployment',
      details: 'Critical issues can lead to complete loss of funds'
    });
  }
  
  // High vulnerabilities
  if (report.summary.highIssues > 0) {
    recommendations.push({
      priority: 'HIGH',
      action: 'Fix high-severity issues to prevent exploitation',
      details: 'High-severity issues may allow unauthorized access or fund theft'
    });
  }
  
  // Entry point analysis
  if (report.entryPoints.privileged.length > 5) {
    recommendations.push({
      priority: 'MEDIUM',
      action: 'Review privileged function access controls',
      details: 'Many privileged functions increase attack surface'
    });
  }
  
  // Gas optimization
  if (report.gasOptimization.length > 0) {
    recommendations.push({
      priority: 'LOW',
      action: 'Implement gas optimizations for cost efficiency',
      details: `Found ${report.gasOptimization.length} optimization opportunities`
    });
  }
  
  // Specification compliance
  if (!report.compliance.compliant) {
    recommendations.push({
      priority: 'HIGH',
      action: 'Ensure full specification compliance',
      details: `Missing functions: ${report.compliance.missing.join(', ')}`
    });
  }
  
  // Security audit
  if (report.summary.securityScore < 70) {
    recommendations.push({
      priority: 'CRITICAL',
      action: 'Require professional security audit before mainnet deployment',
      details: `Security score ${report.summary.securityScore}/100 is below acceptable threshold`
    });
  }
  
  return recommendations;
}

/**
 * Validate contract input data for security issues
 */
export function validateInputSecurity(input) {
  const issues = [];
  
  // Check for address validity and checksums
  if (input.blockchain === 'evm') {
    // Check for zero addresses
    if (input.ownerAddress === '0x0000000000000000000000000000000000000000') {
      issues.push({
        field: 'ownerAddress',
        issue: 'Zero address not allowed',
        severity: 'CRITICAL'
      });
    }
    
    // Check beneficiary addresses
    input.beneficiaries?.forEach((ben, idx) => {
      if (ben.address === '0x0000000000000000000000000000000000000000') {
        issues.push({
          field: `beneficiaries[${idx}].address`,
          issue: 'Zero address not allowed for beneficiary',
          severity: 'CRITICAL'
        });
      }
    });
  }
  
  // Validate percentages sum to 100
  const totalPercentage = input.beneficiaries?.reduce((sum, ben) => 
    sum + (ben.percentage || 0), 0
  );
  
  if (totalPercentage !== 0 && totalPercentage !== 100) {
    issues.push({
      field: 'beneficiaries.percentage',
      issue: `Total percentage ${totalPercentage}% does not equal 100%`,
      severity: 'HIGH'
    });
  }
  
  // Check for duplicate beneficiary addresses
  const addresses = (input.beneficiaries?.map(b => b.address).filter(a => a)) || [];
  const uniqueAddresses = new Set(addresses);
  if (addresses.length !== uniqueAddresses.size) {
    issues.push({
      field: 'beneficiaries',
      issue: 'Duplicate beneficiary addresses detected',
      severity: 'MEDIUM'
    });
  }
  
  // Validate lockup period
  if (input.deadMansSwitch?.lockupPeriod) {
    const lockup = input.deadMansSwitch.lockupPeriod;
    if (lockup < 86400) { // Less than 1 day
      issues.push({
        field: 'deadMansSwitch.lockupPeriod',
        issue: 'Lockup period less than 1 day may be too short',
        severity: 'LOW'
      });
    }
    if (lockup > 31536000 * 10) { // More than 10 years
      issues.push({
        field: 'deadMansSwitch.lockupPeriod',
        issue: 'Lockup period more than 10 years may be too long',
        severity: 'LOW'
      });
    }
  }
  
  return issues;
}

/**
 * Generate hash for contract verification
 */
export function generateContractHash(contractCode) {
  return '0x' + keccak256(contractCode);
}

/**
 * Export validation results in standardized format
 */
export function exportValidationResults(report, format = 'json') {
  switch (format) {
    case 'json':
      return JSON.stringify(report, null, 2);
      
    case 'markdown':
      return generateMarkdownReport(report);
      
    case 'html':
      return generateHTMLReport(report);
      
    default:
      return report;
  }
}

function generateMarkdownReport(report) {
  let md = `# Smart Contract Security Report\n\n`;
  md += `**Generated:** ${report.timestamp}\n\n`;
  md += `## Summary\n`;
  md += `- **Security Score:** ${report.summary.securityScore}/100\n`;
  md += `- **Critical Issues:** ${report.summary.criticalIssues}\n`;
  md += `- **High Issues:** ${report.summary.highIssues}\n`;
  md += `- **Medium Issues:** ${report.summary.mediumIssues}\n`;
  md += `- **Low Issues:** ${report.summary.lowIssues}\n\n`;
  
  if (report.vulnerabilities.length > 0) {
    md += `## Vulnerabilities\n`;
    report.vulnerabilities.forEach(vuln => {
      md += `- **${vuln.type}** (${vuln.severity}): ${vuln.recommendation}\n`;
    });
    md += '\n';
  }
  
  if (report.recommendations.length > 0) {
    md += `## Recommendations\n`;
    report.recommendations.forEach(rec => {
      md += `- **[${rec.priority}]** ${rec.action}\n`;
      md += `  ${rec.details}\n`;
    });
  }
  
  return md;
}

function generateHTMLReport(report) {
  // Simplified HTML report generation
  return `<!DOCTYPE html>
<html>
<head>
  <title>Security Report</title>
  <style>
    body { font-family: Arial, sans-serif; margin: 20px; }
    .critical { color: red; }
    .high { color: orange; }
    .medium { color: yellow; }
    .low { color: blue; }
  </style>
</head>
<body>
  <h1>Smart Contract Security Report</h1>
  <p>Generated: ${report.timestamp}</p>
  <h2>Security Score: ${report.summary.securityScore}/100</h2>
  <!-- Additional HTML content -->
</body>
</html>`;
}