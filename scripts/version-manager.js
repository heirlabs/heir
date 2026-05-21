#!/usr/bin/env node

/**
 * Semantic Version Manager for HEIR.ES
 * Manages version increments based on feature scope and breaking changes
 */

import fs from 'fs';
import { execSync } from 'child_process';
import chalk from 'chalk';

const PACKAGE_JSON_PATH = './package.json';

/**
 * Parse semantic version string
 * @param {string} version - Version string (e.g., "1.0.0-alpha.1")
 * @returns {Object} Parsed version components
 */
function parseVersion(version) {
  const regex = /^(\d+)\.(\d+)\.(\d+)(?:-([a-zA-Z]+)\.(\d+))?$/;
  const match = version.match(regex);
  
  if (!match) {
    throw new Error(`Invalid version format: ${version}`);
  }

  return {
    major: parseInt(match[1]),
    minor: parseInt(match[2]),
    patch: parseInt(match[3]),
    prerelease: match[4] || null,
    prereleaseVersion: match[5] ? parseInt(match[5]) : null,
    raw: version
  };
}

/**
 * Build version string from components
 * @param {Object} version - Version components
 * @returns {string} Version string
 */
function buildVersion(version) {
  let versionString = `${version.major}.${version.minor}.${version.patch}`;
  
  if (version.prerelease) {
    versionString += `-${version.prerelease}.${version.prereleaseVersion}`;
  }
  
  return versionString;
}

/**
 * Analyze recent commits to suggest version bump type
 * @returns {Object} Analysis results
 */
function analyzeChanges() {
  try {
    // Get commit messages since last tag or last 50 commits
    const commits = execSync('git log --oneline -50', { encoding: 'utf8' })
      .split('\n')
      .filter(line => line.trim());

    const analysis = {
      breakingChanges: 0,
      features: 0,
      fixes: 0,
      chores: 0,
      tests: 0,
      docs: 0,
      totalCommits: commits.length,
      significant: []
    };

    commits.forEach(commit => {
      const message = commit.toLowerCase();
      
      if (message.includes('breaking') || message.includes('!:')) {
        analysis.breakingChanges++;
        analysis.significant.push(commit);
      } else if (message.includes('feat:') || message.includes('feature')) {
        analysis.features++;
        if (message.includes('defai') || message.includes('major') || message.includes('integration')) {
          analysis.significant.push(commit);
        }
      } else if (message.includes('fix:')) {
        analysis.fixes++;
      } else if (message.includes('test:') || message.includes('tests')) {
        analysis.tests++;
      } else if (message.includes('docs:') || message.includes('documentation')) {
        analysis.docs++;
      } else {
        analysis.chores++;
      }
    });

    return analysis;
  } catch (error) {
    console.error('Error analyzing git commits:', error);
    return { breakingChanges: 0, features: 0, fixes: 0, totalCommits: 0, significant: [] };
  }
}

/**
 * Suggest version bump based on changes
 * @param {Object} analysis - Change analysis
 * @returns {string} Suggested bump type
 */
function suggestBump(analysis) {
  if (analysis.breakingChanges > 0) {
    return 'major';
  }
  
  if (analysis.features > 5 || analysis.significant.length > 2) {
    return 'minor';
  }
  
  if (analysis.features > 0) {
    return 'minor';
  }
  
  if (analysis.fixes > 0) {
    return 'patch';
  }
  
  return 'prerelease';
}

/**
 * Bump version according to type
 * @param {Object} current - Current version
 * @param {string} bumpType - Type of bump
 * @returns {Object} New version
 */
function bumpVersion(current, bumpType) {
  const newVersion = { ...current };

  switch (bumpType) {
    case 'major':
      newVersion.major++;
      newVersion.minor = 0;
      newVersion.patch = 0;
      if (newVersion.prerelease) {
        newVersion.prereleaseVersion = 1;
      }
      break;

    case 'minor':
      newVersion.minor++;
      newVersion.patch = 0;
      if (newVersion.prerelease) {
        newVersion.prereleaseVersion = 1;
      }
      break;

    case 'patch':
      newVersion.patch++;
      if (newVersion.prerelease) {
        newVersion.prereleaseVersion = 1;
      }
      break;

    case 'prerelease':
      if (newVersion.prerelease) {
        newVersion.prereleaseVersion++;
      } else {
        newVersion.prerelease = 'alpha';
        newVersion.prereleaseVersion = 1;
      }
      break;

    default:
      throw new Error(`Unknown bump type: ${bumpType}`);
  }

  return newVersion;
}

/**
 * Update package.json with new version
 * @param {string} newVersion - New version string
 */
function updatePackageJson(newVersion) {
  const packageJson = JSON.parse(fs.readFileSync(PACKAGE_JSON_PATH, 'utf8'));
  packageJson.version = newVersion;
  fs.writeFileSync(PACKAGE_JSON_PATH, JSON.stringify(packageJson, null, 2) + '\n');
}

/**
 * Main function
 */
function main() {
  const args = process.argv.slice(2);
  const command = args[0];

  try {
    // Read current version
    const packageJson = JSON.parse(fs.readFileSync(PACKAGE_JSON_PATH, 'utf8'));
    const currentVersion = parseVersion(packageJson.version);

    if (command === 'analyze') {
      // Analyze changes and suggest version bump
      console.log(chalk.blue('🔍 Analyzing recent changes...'));
      console.log(chalk.gray(`Current version: ${currentVersion.raw}`));
      console.log('');

      const analysis = analyzeChanges();
      const suggestion = suggestBump(analysis);

      console.log(chalk.yellow('📊 Change Analysis:'));
      console.log(`  • Total commits analyzed: ${analysis.totalCommits}`);
      console.log(`  • Breaking changes: ${analysis.breakingChanges}`);
      console.log(`  • Features: ${analysis.features}`);
      console.log(`  • Bug fixes: ${analysis.fixes}`);
      console.log(`  • Tests/Chores: ${analysis.tests + analysis.chores}`);
      console.log('');

      if (analysis.significant.length > 0) {
        console.log(chalk.yellow('🎯 Significant changes:'));
        analysis.significant.slice(0, 5).forEach(commit => {
          console.log(`  • ${commit}`);
        });
        console.log('');
      }

      const suggestedVersion = bumpVersion(currentVersion, suggestion);
      console.log(chalk.green(`💡 Suggested bump: ${suggestion}`));
      console.log(chalk.green(`📦 Suggested version: ${buildVersion(suggestedVersion)}`));
      
      console.log('');
      console.log(chalk.blue('To apply this version:'));
      console.log(chalk.gray(`  npm run version:${suggestion}`));
      
    } else if (['major', 'minor', 'patch', 'prerelease'].includes(command)) {
      // Apply version bump
      const newVersion = bumpVersion(currentVersion, command);
      const newVersionString = buildVersion(newVersion);
      
      console.log(chalk.blue(`📦 Updating version: ${currentVersion.raw} → ${newVersionString}`));
      
      updatePackageJson(newVersionString);
      
      console.log(chalk.green('✅ Version updated successfully!'));
      console.log('');
      console.log(chalk.yellow('Next steps:'));
      console.log('1. Review the changes');
      console.log('2. Commit the version update');
      console.log('3. Create a git tag');
      console.log(`   git tag v${newVersionString}`);
      
    } else {
      // Show usage
      console.log(chalk.blue('🏷️  HEIR.ES Semantic Version Manager'));
      console.log('');
      console.log(chalk.yellow('Usage:'));
      console.log('  npm run version:analyze    - Analyze changes and suggest version bump');
      console.log('  npm run version:major      - Bump major version (breaking changes)');
      console.log('  npm run version:minor      - Bump minor version (new features)');
      console.log('  npm run version:patch      - Bump patch version (bug fixes)');
      console.log('  npm run version:prerelease - Bump prerelease version');
      console.log('');
      console.log(chalk.gray(`Current version: ${currentVersion.raw}`));
    }

  } catch (error) {
    console.error(chalk.red('❌ Error:'), error.message);
    process.exit(1);
  }
}

// Run if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}

export { parseVersion, buildVersion, bumpVersion, analyzeChanges, suggestBump };