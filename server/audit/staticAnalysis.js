/**
 * Static analysis for generated smart contracts
 * Checks for common vulnerabilities and best practices
 */

export function analyzeContract(contractCode, blockchain) {
  const issues = [];
  const warnings = [];
  const recommendations = [];
  
  if (blockchain === 'evm') {
    // Check for reentrancy protection
    if (!contractCode.includes('ReentrancyGuard') && !contractCode.includes('nonReentrant')) {
      issues.push({
        severity: 'high',
        type: 'security',
        message: 'Missing reentrancy protection',
        recommendation: 'Add ReentrancyGuard modifier to external functions'
      });
    }
    
    // Check for safe math (Solidity 0.8+ has built-in overflow protection)
    if (contractCode.includes('pragma solidity') && !contractCode.match(/pragma solidity \^?0\.8/)) {
      warnings.push({
        severity: 'medium',
        type: 'best-practice',
        message: 'Using Solidity version < 0.8.0 without SafeMath',
        recommendation: 'Upgrade to Solidity 0.8+ for built-in overflow protection'
      });
    }
    
    // Check for access control
    if (!contractCode.includes('onlyOwner') && !contractCode.includes('Ownable')) {
      warnings.push({
        severity: 'medium',
        type: 'security',
        message: 'Missing access control for critical functions',
        recommendation: 'Implement Ownable or custom access control'
      });
    }
    
    // Check for events
    const eventCount = (contractCode.match(/event\s+\w+/g) || []).length;
    if (eventCount < 3) {
      recommendations.push({
        type: 'best-practice',
        message: 'Consider adding more events for better transparency',
        recommendation: 'Emit events for all state-changing operations'
      });
    }
    
    // Check for dead man's switch implementation
    if (!contractCode.includes('lockupPeriod') && !contractCode.includes('lastOwnerActivity')) {
      issues.push({
        severity: 'high',
        type: 'functionality',
        message: 'Dead man\'s switch not properly implemented',
        recommendation: 'Ensure lockupPeriod and lastOwnerActivity are properly set'
      });
    }
    
    // Check for selfdestruct/kill switch
    if (!contractCode.includes('terminateContract') && !contractCode.includes('selfdestruct')) {
      warnings.push({
        severity: 'low',
        type: 'functionality',
        message: 'No kill switch function found',
        recommendation: 'Consider adding a terminateContract function for owner to reclaim assets'
      });
    }
    
  } else if (blockchain === 'solana') {
    // Check for PDA usage
    if (!contractCode.includes('seeds') || !contractCode.includes('bump')) {
      warnings.push({
        severity: 'medium',
        type: 'security',
        message: 'PDA (Program Derived Address) not properly used',
        recommendation: 'Use PDA for secure account derivation'
      });
    }
    
    // Check for access control
    if (!contractCode.includes('has_one') && !contractCode.includes('Signer')) {
      warnings.push({
        severity: 'medium',
        type: 'security',
        message: 'Missing proper access control checks',
        recommendation: 'Use has_one constraint or Signer checks'
      });
    }
    
    // Check for clock usage
    if (!contractCode.includes('Clock::get()')) {
      issues.push({
        severity: 'high',
        type: 'functionality',
        message: 'Dead man\'s switch not properly implemented',
        recommendation: 'Use Clock::get() to check lockup period'
      });
    }
    
    // Check for error handling
    const errorCount = (contractCode.match(/InheritanceError|ErrorCode/g) || []).length;
    if (errorCount < 5) {
      recommendations.push({
        type: 'best-practice',
        message: 'Consider adding more specific error types',
        recommendation: 'Define custom error codes for better debugging'
      });
    }
  }
  
  // General checks
  if (!contractCode.includes('require') && !contractCode.includes('require!')) {
    warnings.push({
      severity: 'medium',
      type: 'security',
      message: 'Missing input validation',
      recommendation: 'Add require statements to validate inputs'
    });
  }
  
  // Calculate risk score
  const highIssues = issues.filter(i => i.severity === 'high').length;
  const mediumWarnings = warnings.filter(w => w.severity === 'medium').length;
  const riskScore = Math.max(0, 100 - (highIssues * 30) - (mediumWarnings * 10));
  
  return {
    issues,
    warnings,
    recommendations,
    riskScore,
    summary: {
      totalIssues: issues.length,
      totalWarnings: warnings.length,
      totalRecommendations: recommendations.length,
      riskLevel: riskScore >= 80 ? 'low' : riskScore >= 50 ? 'medium' : 'high'
    }
  };
}

