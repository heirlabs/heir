#!/usr/bin/env node

/**
 * Test script for multi-OTP verification system
 * Tests email, SMS, and authenticator app verification methods
 */

import fetch from 'node-fetch';
import readline from 'readline';
import chalk from 'chalk';
import dotenv from 'dotenv';

dotenv.config();

const API_BASE = process.env.API_URL || 'http://localhost:3001';
const TEST_OWNER = '0x' + '1234567890abcdef'.repeat(2) + '12345678';

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

const question = (prompt) => new Promise((resolve) => {
  rl.question(prompt, resolve);
});

async function testAddMethod(type, identifier) {
  console.log(chalk.blue(`\n🔧 Adding ${type} method: ${identifier}`));
  
  try {
    const response = await fetch(`${API_BASE}/api/verification/add-method`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ownerAddress: TEST_OWNER,
        type,
        identifier,
        metadata: { [type]: identifier }
      })
    });

    const data = await response.json();
    
    if (response.ok) {
      console.log(chalk.green(`✅ ${type} method added successfully`));
      return true;
    } else {
      console.log(chalk.red(`❌ Failed to add ${type}: ${data.error}`));
      return false;
    }
  } catch (error) {
    console.log(chalk.red(`❌ Error: ${error.message}`));
    return false;
  }
}

async function testSendOTP(type, identifier) {
  console.log(chalk.blue(`\n📨 Sending OTP to ${type}: ${identifier}`));
  
  try {
    const response = await fetch(`${API_BASE}/api/verification/send-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ownerAddress: TEST_OWNER,
        type,
        identifier
      })
    });

    const data = await response.json();
    
    if (response.ok) {
      console.log(chalk.green(`✅ OTP sent successfully`));
      if (data.requiresAppCode) {
        console.log(chalk.yellow('📱 Enter code from authenticator app'));
      }
      return true;
    } else {
      console.log(chalk.red(`❌ Failed to send OTP: ${data.error}`));
      return false;
    }
  } catch (error) {
    console.log(chalk.red(`❌ Error: ${error.message}`));
    return false;
  }
}

async function testVerifyMethod(type, identifier, code) {
  console.log(chalk.blue(`\n🔐 Verifying ${type} with code: ${code}`));
  
  try {
    const response = await fetch(`${API_BASE}/api/verification/verify-method`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ownerAddress: TEST_OWNER,
        type,
        identifier,
        code
      })
    });

    const data = await response.json();
    
    if (response.ok) {
      console.log(chalk.green(`✅ ${type} verified successfully!`));
      return true;
    } else {
      console.log(chalk.red(`❌ Verification failed: ${data.error}`));
      return false;
    }
  } catch (error) {
    console.log(chalk.red(`❌ Error: ${error.message}`));
    return false;
  }
}

async function testAuthenticatorSetup() {
  console.log(chalk.blue('\n🔑 Setting up Authenticator App'));
  
  try {
    const response = await fetch(`${API_BASE}/api/verification/authenticator/setup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ownerAddress: TEST_OWNER
      })
    });

    const data = await response.json();
    
    if (response.ok) {
      console.log(chalk.green('✅ Authenticator setup initiated'));
      console.log(chalk.yellow('\n📱 QR Code URL (paste in browser):'));
      console.log(data.qrCode.substring(0, 100) + '...');
      console.log(chalk.yellow('\n🔑 Manual Entry Secret:'));
      console.log(data.secret);
      console.log(chalk.yellow('\n📲 Scan the QR code or enter the secret in your authenticator app'));
      return data.secret;
    } else {
      console.log(chalk.red(`❌ Setup failed: ${data.error}`));
      return null;
    }
  } catch (error) {
    console.log(chalk.red(`❌ Error: ${error.message}`));
    return null;
  }
}

async function listMethods() {
  console.log(chalk.blue('\n📋 Fetching configured methods'));
  
  try {
    const response = await fetch(`${API_BASE}/api/verification/methods/${TEST_OWNER}`);
    const data = await response.json();
    
    if (response.ok) {
      console.log(chalk.green('\n✅ Configured Methods:'));
      if (data.methods && data.methods.length > 0) {
        data.methods.forEach((method, index) => {
          const status = method.verified ? chalk.green('✓') : chalk.yellow('⚠');
          const primary = method.priority === 1 ? chalk.cyan(' [PRIMARY]') : '';
          console.log(`  ${index + 1}. ${status} ${method.type}: ${method.identifier}${primary}`);
        });
      } else {
        console.log(chalk.gray('  No methods configured'));
      }
      return data.methods;
    } else {
      console.log(chalk.red('❌ Failed to fetch methods'));
      return [];
    }
  } catch (error) {
    console.log(chalk.red(`❌ Error: ${error.message}`));
    return [];
  }
}

async function main() {
  console.log(chalk.cyan.bold('\n🧪 Multi-OTP Verification System Test\n'));
  console.log(chalk.gray(`Test Owner Address: ${TEST_OWNER}`));
  console.log(chalk.gray(`API Base: ${API_BASE}\n`));

  let running = true;
  
  while (running) {
    console.log(chalk.cyan('\n📋 Select Test Option:'));
    console.log('1. Test Email OTP');
    console.log('2. Test SMS OTP');
    console.log('3. Test Authenticator App');
    console.log('4. List All Methods');
    console.log('5. Remove All Test Data');
    console.log('0. Exit');
    
    const choice = await question('\nEnter choice (0-5): ');
    
    switch (choice) {
      case '1': {
        // Test Email OTP
        const email = await question('Enter test email address: ');
        if (email) {
          if (await testAddMethod('email', email)) {
            if (await testSendOTP('email', email)) {
              const code = await question('Enter OTP code from email: ');
              await testVerifyMethod('email', email, code);
            }
          }
        }
        break;
      }
      
      case '2': {
        // Test SMS OTP
        const phone = await question('Enter phone number (with country code, e.g., +1234567890): ');
        if (phone) {
          if (await testAddMethod('sms', phone)) {
            if (await testSendOTP('sms', phone)) {
              const code = await question('Enter OTP code from SMS: ');
              await testVerifyMethod('sms', phone, code);
            }
          }
        }
        break;
      }
      
      case '3': {
        // Test Authenticator App
        const secret = await testAuthenticatorSetup();
        if (secret) {
          await question('\nPress Enter after adding to authenticator app...');
          const code = await question('Enter 6-digit code from authenticator: ');
          await testVerifyMethod('authenticator', `auth_${TEST_OWNER}`, code);
        }
        break;
      }
      
      case '4': {
        // List all methods
        await listMethods();
        break;
      }
      
      case '5': {
        // Clean up test data
        console.log(chalk.yellow('\n🧹 Cleaning up test data...'));
        const methods = await listMethods();
        for (const method of methods) {
          try {
            const response = await fetch(`${API_BASE}/api/verification/remove-method`, {
              method: 'DELETE',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                ownerAddress: TEST_OWNER,
                type: method.type,
                identifier: method.identifier
              })
            });
            if (response.ok) {
              console.log(chalk.green(`  ✅ Removed ${method.type}`));
            }
          } catch (error) {
            console.log(chalk.red(`  ❌ Failed to remove ${method.type}`));
          }
        }
        break;
      }
      
      case '0': {
        running = false;
        break;
      }
      
      default: {
        console.log(chalk.red('Invalid choice'));
      }
    }
  }
  
  console.log(chalk.cyan('\n👋 Test completed!\n'));
  rl.close();
}

// Run the test
main().catch(console.error);