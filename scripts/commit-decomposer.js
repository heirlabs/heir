#!/usr/bin/env node

/**
 * Atomic Commit Decomposer
 * Analyzes large commits and suggests decomposition into atomic units
 */

import { execSync } from 'child_process';
import chalk from 'chalk';
import fs from 'fs';

/**
 * Analyze a commit and suggest decomposition
 * @param {string} commitHash - Commit hash to analyze
 * @returns {Object} Analysis results
 */
function analyzeCommit(commitHash) {
  try {
    // Get commit info
    const commitMsg = execSync(`git log --format='%s' -n 1 ${commitHash}`, { encoding: 'utf8' }).trim();
    const commitBody = execSync(`git log --format='%b' -n 1 ${commitHash}`, { encoding: 'utf8' }).trim();
    const stats = execSync(`git show --stat --format="" ${commitHash}`, { encoding: 'utf8' });
    const changedFiles = execSync(`git show --name-only --format="" ${commitHash}`, { encoding: 'utf8' })
      .split('\n')
      .filter(f => f.trim());

    // Parse statistics
    const statsLine = stats.split('\n').find(line => line.includes('files changed')) || '';
    const filesChanged = parseInt(statsLine.match(/(\d+) files? changed/)?.[1] || '0');
    const insertions = parseInt(statsLine.match(/(\d+) insertions?/)?.[1] || '0');
    const deletions = parseInt(statsLine.match(/(\d+) deletions?/)?.[1] || '0');

    // Categorize files by type/directory
    const fileCategories = categorizeFiles(changedFiles);
    
    return {
      hash: commitHash.substring(0, 7),
      message: commitMsg,
      body: commitBody,
      stats: { filesChanged, insertions, deletions },
      files: changedFiles,
      categories: fileCategories,
      violations: checkViolations(filesChanged, insertions, fileCategories),
      suggestions: generateSuggestions(fileCategories, commitMsg, insertions)
    };
  } catch (error) {
    console.error(`Error analyzing commit ${commitHash}:`, error.message);
    return null;
  }
}

/**
 * Categorize files by functional area
 * @param {Array} files - List of changed files
 * @returns {Object} Categorized files
 */
function categorizeFiles(files) {
  const categories = {
    tests: [],
    docs: [],
    config: [],
    services: [],
    components: [],
    routes: [],
    utils: [],
    styles: [],
    scripts: [],
    workflows: [],
    other: []
  };

  files.forEach(file => {
    if (file.includes('.test.') || file.includes('.spec.') || file.includes('__tests__')) {
      categories.tests.push(file);
    } else if (file.includes('.md') || file.includes('README') || file.includes('/docs/')) {
      categories.docs.push(file);
    } else if (file.includes('config') || file.includes('.json') || file.includes('.env') || file.includes('.yml')) {
      categories.config.push(file);
    } else if (file.includes('/services/')) {
      categories.services.push(file);
    } else if (file.includes('/components/') || file.includes('.jsx') || file.includes('.tsx')) {
      categories.components.push(file);
    } else if (file.includes('/routes/') || file.includes('server/')) {
      categories.routes.push(file);
    } else if (file.includes('/utils/') || file.includes('/lib/')) {
      categories.utils.push(file);
    } else if (file.includes('.css') || file.includes('.scss') || file.includes('/styles/')) {
      categories.styles.push(file);
    } else if (file.includes('/scripts/') || file.includes('.sh')) {
      categories.scripts.push(file);
    } else if (file.includes('.github/workflows/')) {
      categories.workflows.push(file);
    } else {
      categories.other.push(file);
    }
  });

  return Object.fromEntries(
    Object.entries(categories).filter(([, files]) => files.length > 0)
  );
}

/**
 * Check for atomicity violations
 * @param {number} filesChanged - Number of files changed
 * @param {number} insertions - Number of insertions
 * @param {Object} categories - File categories
 * @returns {Array} List of violations
 */
function checkViolations(filesChanged, insertions, categories) {
  const violations = [];

  if (filesChanged > 25) {
    violations.push({
      type: 'size',
      severity: 'critical',
      message: `Too many files changed (${filesChanged} > 25)`
    });
  }

  if (insertions > 1000) {
    violations.push({
      type: 'size',
      severity: 'critical', 
      message: `Too many insertions (${insertions} > 1000)`
    });
  }

  const categoryCount = Object.keys(categories).length;
  if (categoryCount > 3 && filesChanged > 10) {
    violations.push({
      type: 'scope',
      severity: 'high',
      message: `Mixed concerns (${categoryCount} categories, ${filesChanged} files)`
    });
  }

  // Check for specific problematic combinations
  if (categories.tests && categories.services && categories.docs && categories.config) {
    violations.push({
      type: 'scope',
      severity: 'high',
      message: 'Multiple unrelated concerns: tests, services, docs, and config'
    });
  }

  if (categories.components && categories.routes && (categories.components.length + categories.routes.length) > 10) {
    violations.push({
      type: 'scope',
      severity: 'medium',
      message: 'Large frontend/backend changes should be split'
    });
  }

  return violations;
}

/**
 * Generate decomposition suggestions
 * @param {Object} categories - File categories
 * @param {string} commitMsg - Original commit message
 * @param {number} insertions - Number of insertions
 * @returns {Array} Suggested atomic commits
 */
function generateSuggestions(categories, commitMsg, insertions) {
  const suggestions = [];
  const categoryKeys = Object.keys(categories);
  
  if (categoryKeys.length <= 2 && insertions <= 1000) {
    return [{ message: 'Commit is reasonably atomic', files: 'current' }];
  }

  // Infrastructure/Config first
  if (categories.workflows || categories.config) {
    const infraFiles = [...(categories.workflows || []), ...(categories.config || [])];
    if (infraFiles.length > 0) {
      suggestions.push({
        order: 1,
        type: 'infrastructure',
        message: 'ci: update workflows and configuration',
        files: infraFiles,
        rationale: 'Infrastructure changes should be separate and deployed first'
      });
    }
  }

  // Services/Backend logic
  if (categories.services || categories.routes) {
    const backendFiles = [...(categories.services || []), ...(categories.routes || [])];
    if (backendFiles.length > 0) {
      // Further split large service changes
      if (backendFiles.length > 10) {
        const serviceGroups = groupByFeatureArea(backendFiles);
        serviceGroups.forEach((group, index) => {
          suggestions.push({
            order: 2 + index,
            type: 'backend',
            message: `feat(${group.area}): add ${group.area} service functionality`,
            files: group.files,
            rationale: `Split ${group.area} functionality for focused review`
          });
        });
      } else {
        suggestions.push({
          order: 2,
          type: 'backend',
          message: 'feat(api): add backend services and routes',
          files: backendFiles,
          rationale: 'Backend functionality as separate commit'
        });
      }
    }
  }

  // Frontend components
  if (categories.components) {
    if (categories.components.length > 10) {
      const componentGroups = groupByFeatureArea(categories.components);
      componentGroups.forEach((group, index) => {
        suggestions.push({
          order: 3 + index,
          type: 'frontend',
          message: `feat(${group.area}): add ${group.area} UI components`,
          files: group.files,
          rationale: `Split ${group.area} components for manageable review`
        });
      });
    } else {
      suggestions.push({
        order: 3,
        type: 'frontend',
        message: 'feat(ui): add React components and UI',
        files: categories.components,
        rationale: 'Frontend components as separate commit'
      });
    }
  }

  // Utilities and helpers
  if (categories.utils) {
    suggestions.push({
      order: 4,
      type: 'utils',
      message: 'feat(utils): add utility functions and helpers',
      files: categories.utils,
      rationale: 'Utilities can be reviewed independently'
    });
  }

  // Tests
  if (categories.tests) {
    suggestions.push({
      order: 5,
      type: 'tests',
      message: 'test: add comprehensive test coverage',
      files: categories.tests,
      rationale: 'Tests can be added after functionality is established'
    });
  }

  // Documentation
  if (categories.docs) {
    suggestions.push({
      order: 6,
      type: 'docs',
      message: 'docs: add documentation and guides',
      files: categories.docs,
      rationale: 'Documentation should be updated after implementation'
    });
  }

  // Styles
  if (categories.styles) {
    suggestions.push({
      order: 7,
      type: 'styles',
      message: 'style: add CSS styling and visual improvements',
      files: categories.styles,
      rationale: 'Styling changes are purely presentational'
    });
  }

  return suggestions.sort((a, b) => (a.order || 999) - (b.order || 999));
}

/**
 * Group files by feature area based on path
 * @param {Array} files - List of files
 * @returns {Array} Grouped files by feature area
 */
function groupByFeatureArea(files) {
  const groups = {};
  
  files.forEach(file => {
    // Extract feature area from path
    let area = 'core';
    
    if (file.includes('/staking/') || file.includes('staking')) area = 'staking';
    else if (file.includes('/governance/') || file.includes('dao')) area = 'governance';
    else if (file.includes('/identity/') || file.includes('identity')) area = 'identity';
    else if (file.includes('/analytics/') || file.includes('analytics')) area = 'analytics';
    else if (file.includes('/predictive/') || file.includes('predictive')) area = 'predictive';
    else if (file.includes('/compliance/') || file.includes('compliance')) area = 'compliance';
    else if (file.includes('/crosschain/') || file.includes('bridge')) area = 'crosschain';
    else if (file.includes('/autonomous/') || file.includes('autonomous')) area = 'autonomous';
    else if (file.includes('/wizard/') || file.includes('wizard')) area = 'wizard';
    else if (file.includes('/auth/') || file.includes('auth')) area = 'auth';
    
    if (!groups[area]) groups[area] = [];
    groups[area].push(file);
  });
  
  return Object.entries(groups).map(([area, files]) => ({ area, files }));
}

/**
 * Display analysis results
 * @param {Object} analysis - Analysis results
 */
function displayAnalysis(analysis) {
  if (!analysis) return;

  console.log(chalk.blue(`\n🔍 COMMIT ANALYSIS: ${analysis.hash}`));
  console.log(chalk.gray(`Message: ${analysis.message}`));
  console.log('');

  console.log(chalk.yellow('📊 STATISTICS:'));
  console.log(`  Files changed: ${analysis.stats.filesChanged}`);
  console.log(`  Insertions: ${analysis.stats.insertions}`);
  console.log(`  Deletions: ${analysis.stats.deletions}`);
  console.log('');

  console.log(chalk.yellow('📁 FILE CATEGORIES:'));
  Object.entries(analysis.categories).forEach(([category, files]) => {
    console.log(`  ${category}: ${files.length} files`);
    if (files.length <= 5) {
      files.forEach(file => console.log(`    • ${file}`));
    } else {
      files.slice(0, 3).forEach(file => console.log(`    • ${file}`));
      console.log(`    • ... and ${files.length - 3} more`);
    }
  });
  console.log('');

  if (analysis.violations.length > 0) {
    console.log(chalk.red('⚠️  ATOMICITY VIOLATIONS:'));
    analysis.violations.forEach(violation => {
      const icon = violation.severity === 'critical' ? '🔥' : violation.severity === 'high' ? '⚠️' : '💡';
      console.log(`  ${icon} ${violation.message}`);
    });
    console.log('');
  }

  console.log(chalk.green('💡 DECOMPOSITION SUGGESTIONS:'));
  if (analysis.suggestions[0]?.message === 'Commit is reasonably atomic') {
    console.log('  ✅ Commit is already reasonably atomic');
  } else {
    analysis.suggestions.forEach((suggestion, index) => {
      console.log(`  ${index + 1}. ${suggestion.message}`);
      console.log(`     Type: ${suggestion.type}`);
      console.log(`     Files: ${Array.isArray(suggestion.files) ? suggestion.files.length : suggestion.files}`);
      console.log(`     Rationale: ${suggestion.rationale}`);
      console.log('');
    });
  }
}

/**
 * Generate interactive decomposition plan
 * @param {Object} analysis - Analysis results
 */
function generateDecompositionPlan(analysis) {
  if (!analysis.suggestions || analysis.suggestions.length <= 1) {
    console.log(chalk.green('✅ No decomposition needed'));
    return;
  }

  console.log(chalk.blue('\n📋 ATOMIC DECOMPOSITION PLAN'));
  console.log(chalk.gray('Copy and execute these commands to create atomic commits:\n'));

  // Reset to parent commit
  console.log(chalk.yellow('# 1. Reset to parent commit (keep changes staged)'));
  console.log(`git reset --soft ${analysis.hash}~1`);
  console.log('');

  // Create atomic commits
  analysis.suggestions.forEach((suggestion, index) => {
    if (Array.isArray(suggestion.files)) {
      console.log(chalk.yellow(`# ${index + 2}. Commit ${suggestion.type}: ${suggestion.message}`));
      
      // Add specific files
      suggestion.files.forEach(file => {
        console.log(`git add "${file}"`);
      });
      
      console.log(`git commit -m "${suggestion.message}"`);
      console.log('');
    }
  });

  console.log(chalk.gray('# Verify all changes are committed'));
  console.log('git status');
  console.log('git log --oneline -5');
}

/**
 * Main function
 */
function main() {
  const args = process.argv.slice(2);
  const commitHash = args[0] || 'HEAD';

  console.log(chalk.blue('🔧 ATOMIC COMMIT DECOMPOSER'));
  console.log(chalk.gray(`Analyzing commit: ${commitHash}`));

  try {
    const analysis = analyzeCommit(commitHash);
    
    if (analysis) {
      displayAnalysis(analysis);
      
      if (args.includes('--plan')) {
        generateDecompositionPlan(analysis);
      }
      
      if (analysis.violations.some(v => v.severity === 'critical')) {
        console.log(chalk.red('\n❌ CRITICAL VIOLATIONS FOUND'));
        console.log(chalk.yellow('Run with --plan to generate decomposition commands'));
        process.exit(1);
      }
    }
  } catch (error) {
    console.error(chalk.red('❌ Error:'), error.message);
    process.exit(1);
  }
}

// Export for testing
export { analyzeCommit, categorizeFiles, checkViolations, generateSuggestions };

// Run if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}