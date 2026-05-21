#!/usr/bin/env node

/**
 * Translation Validation Script
 * 
 * This script validates that all translation files have the same keys
 * and reports missing or extra keys across locales.
 */

const fs = require('fs');
const path = require('path');

const MESSAGES_DIR = path.join(__dirname, '..', 'messages');
const LOCALES = ['en', 'es', 'de', 'fr', 'it', 'nl', 'pt', 'ja', 'ko', 'ar'];

// Color codes for console output
const colors = {
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  reset: '\x1b[0m',
  bright: '\x1b[1m'
};

function colorize(text, color) {
  return `${colors[color]}${text}${colors.reset}`;
}

// Recursively get all keys from a nested object
function getAllKeys(obj, prefix = '') {
  const keys = [];
  for (const [key, value] of Object.entries(obj)) {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
      keys.push(...getAllKeys(value, fullKey));
    } else {
      keys.push(fullKey);
    }
  }
  return keys.sort();
}

// Load and parse translation file
function loadTranslations(locale) {
  const filePath = path.join(MESSAGES_DIR, `${locale}.json`);
  try {
    const content = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(content);
  } catch (error) {
    console.error(colorize(`❌ Error loading ${locale}.json: ${error.message}`, 'red'));
    return null;
  }
}

// Get nested value from object using dot notation
function getValue(obj, path) {
  return path.split('.').reduce((current, key) => current?.[key], obj);
}

// Main validation function
function validateTranslations() {
  console.log(colorize('🌍 Validating Translation Files', 'bright'));
  console.log('='.repeat(50));

  // Load all translation files
  const translations = {};
  const allKeys = new Set();

  for (const locale of LOCALES) {
    console.log(`Loading ${locale}...`);
    const data = loadTranslations(locale);
    if (data) {
      translations[locale] = data;
      const keys = getAllKeys(data);
      keys.forEach(key => allKeys.add(key));
    }
  }

  console.log(`\n${colorize('📊 Translation Statistics', 'blue')}`);
  console.log(`Total locales: ${LOCALES.length}`);
  console.log(`Loaded successfully: ${Object.keys(translations).length}`);
  console.log(`Total unique keys: ${allKeys.size}`);

  // Check for missing keys in each locale
  let hasErrors = false;
  const missingKeys = {};
  const extraKeys = {};

  // Use English as the reference
  const referenceKeys = translations.en ? getAllKeys(translations.en) : [];
  
  console.log(`\n${colorize('🔍 Key Validation (using English as reference)', 'blue')}`);
  
  for (const locale of LOCALES) {
    if (!translations[locale]) continue;

    const localeKeys = getAllKeys(translations[locale]);
    const missing = referenceKeys.filter(key => !localeKeys.includes(key));
    const extra = localeKeys.filter(key => !referenceKeys.includes(key));

    if (missing.length > 0) {
      missingKeys[locale] = missing;
      hasErrors = true;
    }

    if (extra.length > 0) {
      extraKeys[locale] = extra;
      hasErrors = true;
    }

    const status = missing.length === 0 && extra.length === 0 ? '✅' : '⚠️';
    console.log(`${status} ${locale}: ${localeKeys.length} keys (${missing.length} missing, ${extra.length} extra)`);
  }

  // Report missing keys
  if (Object.keys(missingKeys).length > 0) {
    console.log(`\n${colorize('❌ Missing Keys', 'red')}`);
    for (const [locale, keys] of Object.entries(missingKeys)) {
      console.log(`\n${locale}:`);
      keys.forEach(key => console.log(`  - ${key}`));
    }
  }

  // Report extra keys
  if (Object.keys(extraKeys).length > 0) {
    console.log(`\n${colorize('⚠️  Extra Keys', 'yellow')}`);
    for (const [locale, keys] of Object.entries(extraKeys)) {
      console.log(`\n${locale}:`);
      keys.forEach(key => console.log(`  + ${key}`));
    }
  }

  // Check for empty values
  console.log(`\n${colorize('🔍 Empty Value Check', 'blue')}`);
  let emptyValues = false;

  for (const [locale, data] of Object.entries(translations)) {
    const keys = getAllKeys(data);
    const empty = keys.filter(key => {
      const value = getValue(data, key);
      return !value || (typeof value === 'string' && value.trim() === '');
    });

    if (empty.length > 0) {
      emptyValues = true;
      console.log(`${colorize('⚠️', 'yellow')} ${locale}: ${empty.length} empty values`);
      empty.forEach(key => console.log(`  - ${key}`));
    } else {
      console.log(`${colorize('✅', 'green')} ${locale}: No empty values`);
    }
  }

  // Summary
  console.log('\n' + '='.repeat(50));
  if (!hasErrors && !emptyValues) {
    console.log(colorize('🎉 All translations are valid!', 'green'));
    return true;
  } else {
    console.log(colorize('❌ Translation issues found. Please review and fix.', 'red'));
    return false;
  }
}

// Generate missing key templates
function generateMissingKeyTemplates() {
  console.log(`\n${colorize('🛠️  Generating Missing Key Templates', 'blue')}`);
  
  if (!fs.existsSync(MESSAGES_DIR)) {
    console.error(colorize('Messages directory not found!', 'red'));
    return;
  }

  const referenceData = loadTranslations('en');
  if (!referenceData) {
    console.error(colorize('Cannot load reference translation (en.json)', 'red'));
    return;
  }

  const referenceKeys = getAllKeys(referenceData);

  for (const locale of LOCALES) {
    if (locale === 'en') continue; // Skip reference locale

    const localeData = loadTranslations(locale);
    if (!localeData) continue;

    const localeKeys = getAllKeys(localeData);
    const missing = referenceKeys.filter(key => !localeKeys.includes(key));

    if (missing.length > 0) {
      console.log(`\n${locale} - Missing ${missing.length} keys:`);
      missing.forEach(key => {
        const referenceValue = getValue(referenceData, key);
        console.log(`  "${key}": "${referenceValue}",`);
      });
    }
  }
}

// CLI interface
function main() {
  const command = process.argv[2];

  switch (command) {
    case 'validate':
    case undefined:
      const isValid = validateTranslations();
      process.exit(isValid ? 0 : 1);
      break;

    case 'generate':
    case 'missing':
      generateMissingKeyTemplates();
      break;

    case 'help':
      console.log(`
Translation Validation Tool

Usage:
  node validate-translations.js [command]

Commands:
  validate (default)  - Validate all translation files
  generate           - Generate templates for missing keys
  help               - Show this help message

Examples:
  node validate-translations.js
  node validate-translations.js validate
  node validate-translations.js generate
      `);
      break;

    default:
      console.error(colorize(`Unknown command: ${command}`, 'red'));
      console.error('Use "help" to see available commands.');
      process.exit(1);
  }
}

if (require.main === module) {
  main();
}

module.exports = {
  validateTranslations,
  generateMissingKeyTemplates,
  getAllKeys,
  loadTranslations
};