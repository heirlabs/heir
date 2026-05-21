#!/usr/bin/env node

import { checkEligibility, loadSnapshots, CONFIG, IPFS_CONFIG } from '../server/services/defaiMigrationService.js';

/**
 * Test the DEFAI migration service with real data
 */

async function testMigrationService() {
  console.log('🧪 Testing DEFAI Migration Service...\n');
  
  // Load snapshots
  console.log('📁 Loading snapshots...');
  loadSnapshots();
  console.log('✅ Snapshots loaded successfully!\n');
  
  // Display IPFS configuration
  console.log('🌐 IPFS Configuration:');
  console.log(`   May 20 Hash: ${IPFS_CONFIG.may20SnapshotHash}`);
  console.log(`   March 31 Hash: ${IPFS_CONFIG.march31SnapshotHash}`);
  console.log(`   Metadata Hash: ${IPFS_CONFIG.metadataHash}`);
  console.log(`   Gateway URL: ${IPFS_CONFIG.gatewayUrl}`);
  console.log(`   Uploaded At: ${IPFS_CONFIG.uploadedAt}\n`);
  
  // Test cases
  const testWallets = [
    // The user from the original issue
    'DeN2UAqvTLc8Vb7N22Yh9pGTtcQpPVyKrg63GdgnsSuz',
    // Top holders from the data
    'GypeM9BqKeKGJGTnPxTf1PdVa3UC2LkiYnvvW8CJSNj2',
    'FwMndGLFMHXXXSPAvditPtY8zpT9G4mKQoijnQ1zcour',
    '5Q544fKrFoe6tsEbD7S8EmxGTJYAKtTVhAW5Q5pge4j1',
    // Random non-existent wallet
    'NotARealWalletAddressForTesting123456789',
    // Another real holder
    'ABHVsoEg22fo69mxu12VAEseVdpfRR9uW9jyVoZ9v1di'
  ];
  
  console.log('🔍 Testing wallet eligibility:\n');
  
  let totalEligible = 0;
  let totalIneligible = 0;
  let totalPoints = 0;
  
  for (const wallet of testWallets) {
    const result = checkEligibility(wallet);
    
    console.log(`Wallet: ${wallet.slice(0, 8)}...${wallet.slice(-8)}`);
    console.log(`  Eligible: ${result.eligible ? '✅ Yes' : '❌ No'}`);
    
    if (result.eligible) {
      totalEligible++;
      totalPoints += result.potentialPoints;
      
      if (result.march31Data) {
        console.log(`  March 31: ${result.march31Data.quantity.toLocaleString()} tokens`);
      }
      if (result.may20Data) {
        console.log(`  May 20: ${result.may20Data.quantity.toLocaleString()} tokens`);
      }
      console.log(`  Total Points: ${result.potentialPoints.toLocaleString()}`);
    } else {
      totalIneligible++;
    }
    console.log('');
  }
  
  // Summary
  console.log('📊 Test Summary:');
  console.log(`   Eligible Wallets: ${totalEligible}/${testWallets.length}`);
  console.log(`   Ineligible Wallets: ${totalIneligible}/${testWallets.length}`);
  console.log(`   Total Test Points: ${totalPoints.toLocaleString()}`);
  console.log(`   Max Wallets Per User: ${CONFIG.MAX_WALLETS_PER_USER}`);
  console.log(`   Points Multiplier: ${CONFIG.POINTS_MULTIPLIER}`);
  
  // Verify the original user is now eligible
  const originalUser = 'DeN2UAqvTLc8Vb7N22Yh9pGTtcQpPVyKrg63GdgnsSuz';
  const originalResult = checkEligibility(originalUser);
  
  console.log('\n🎯 Original Issue Status:');
  console.log(`   User: ${originalUser}`);
  console.log(`   Status: ${originalResult.eligible ? '✅ FIXED - User is now eligible!' : '❌ STILL BROKEN - User not found'}`);
  
  if (originalResult.eligible) {
    console.log(`   Migration Points: ${originalResult.potentialPoints.toLocaleString()}`);
    console.log('   🚀 The user will now be able to link their wallet and claim points!');
  }
  
  return {
    totalEligible,
    totalIneligible,
    totalPoints,
    originalUserFixed: originalResult.eligible,
    originalUserPoints: originalResult.potentialPoints
  };
}

// Run the test
if (import.meta.url === `file://${process.argv[1]}`) {
  testMigrationService()
    .then(result => {
      console.log('\n✅ Migration service test completed!');
      if (result.originalUserFixed) {
        console.log('🎉 Original issue has been resolved!');
        process.exit(0);
      } else {
        console.log('❌ Original issue still exists');
        process.exit(1);
      }
    })
    .catch(error => {
      console.error('❌ Test failed:', error.message);
      process.exit(1);
    });
}

export { testMigrationService };