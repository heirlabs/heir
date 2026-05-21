#!/usr/bin/env node

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { PinataSDK } from "pinata-web3";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Pinata configuration
const PINATA_JWT = process.env.PINATA_JWT;
const PINATA_API_KEY = process.env.PINATA_API_KEY;
const PINATA_SECRET_API_KEY = process.env.PINATA_SECRET_API_KEY;

if (!PINATA_JWT && (!PINATA_API_KEY || !PINATA_SECRET_API_KEY)) {
  console.error('❌ Error: Pinata credentials not found in environment variables');
  console.error('Required: PINATA_JWT or (PINATA_API_KEY + PINATA_SECRET_API_KEY)');
  process.exit(1);
}

// Initialize Pinata
const pinata = new PinataSDK({
  pinataJwt: PINATA_JWT,
  pinataApiKey: PINATA_API_KEY,
  pinataSecretApiKey: PINATA_SECRET_API_KEY
});

// File paths
const DATA_DIR = path.join(__dirname, '../server/data/defai');
const MAY20_FILE = path.join(DATA_DIR, 'may20-holders.json');
const MARCH31_FILE = path.join(DATA_DIR, 'march31-holders.json');

/**
 * Upload a file to IPFS using Pinata
 */
async function uploadToIPFS(filePath, name) {
  try {
    console.log(`📤 Uploading ${name} to IPFS...`);
    
    if (!fs.existsSync(filePath)) {
      throw new Error(`File not found: ${filePath}`);
    }
    
    const fileContent = fs.readFileSync(filePath);
    const blob = new Blob([fileContent], { type: 'application/json' });
    
    const upload = await pinata.upload.file(blob).addMetadata({
      name: name,
      keyvalues: {
        purpose: "DEFAI Token Migration Snapshot",
        version: "1.0",
        uploadedAt: new Date().toISOString(),
        network: "solana"
      }
    });
    
    console.log(`✅ ${name} uploaded successfully!`);
    console.log(`   IPFS Hash: ${upload.IpfsHash}`);
    console.log(`   Gateway URL: https://gateway.pinata.cloud/ipfs/${upload.IpfsHash}`);
    
    return {
      name,
      ipfsHash: upload.IpfsHash,
      gatewayUrl: `https://gateway.pinata.cloud/ipfs/${upload.IpfsHash}`,
      pinataUrl: `https://app.pinata.cloud/pinmanager?searchText=${upload.IpfsHash}`
    };
    
  } catch (error) {
    console.error(`❌ Error uploading ${name}:`, error.message);
    throw error;
  }
}

/**
 * Create a combined metadata file with both snapshots and upload to IPFS
 */
async function createAndUploadMetadata(may20Data, march31Data) {
  try {
    console.log('\n📋 Creating combined metadata...');
    
    // Load the actual data
    const may20Holders = JSON.parse(fs.readFileSync(MAY20_FILE, 'utf8'));
    const march31Holders = JSON.parse(fs.readFileSync(MARCH31_FILE, 'utf8'));
    
    const metadata = {
      version: "1.0",
      createdAt: new Date().toISOString(),
      description: "DEFAI Token Migration Snapshots for heir.es platform",
      snapshots: {
        may20: {
          date: "2024-05-20",
          description: "May 20, 2024 DEFAI token holder snapshot",
          ipfsHash: may20Data.ipfsHash,
          gatewayUrl: may20Data.gatewayUrl,
          totalHolders: may20Holders.length,
          totalTokens: may20Holders.reduce((sum, holder) => sum + holder.quantity, 0)
        },
        march31: {
          date: "2024-03-31", 
          description: "March 31, 2024 DEFAI token holder snapshot (from airdrop data)",
          ipfsHash: march31Data.ipfsHash,
          gatewayUrl: march31Data.gatewayUrl,
          totalHolders: march31Holders.length,
          totalTokens: march31Holders.reduce((sum, holder) => sum + holder.quantity, 0)
        }
      },
      migrationRules: {
        pointsFormula: "march31_quantity + may20_quantity",
        pointsMultiplier: 1,
        maxWalletsPerUser: 5
      },
      network: "solana",
      tokenInfo: {
        symbol: "DEFAI",
        name: "DEFAI Token"
      }
    };
    
    console.log('📊 Metadata Summary:');
    console.log(`   May 20 holders: ${metadata.snapshots.may20.totalHolders}`);
    console.log(`   March 31 holders: ${metadata.snapshots.march31.totalHolders}`);
    console.log(`   Total May 20 tokens: ${metadata.snapshots.may20.totalTokens.toLocaleString()}`);
    console.log(`   Total March 31 tokens: ${metadata.snapshots.march31.totalTokens.toLocaleString()}`);
    
    // Create temp metadata file
    const metadataPath = path.join(DATA_DIR, 'migration-metadata.json');
    fs.writeFileSync(metadataPath, JSON.stringify(metadata, null, 2));
    
    // Upload metadata to IPFS
    const metadataUpload = await uploadToIPFS(metadataPath, 'DEFAI Migration Metadata');
    
    // Clean up temp file
    fs.unlinkSync(metadataPath);
    
    return { metadata, upload: metadataUpload };
    
  } catch (error) {
    console.error('❌ Error creating metadata:', error.message);
    throw error;
  }
}

/**
 * Update the migration service to use IPFS URLs
 */
async function updateMigrationService(may20Data, march31Data, metadataData) {
  try {
    console.log('\n🔄 Updating migration service configuration...');
    
    const serviceFile = path.join(__dirname, '../server/services/defaiMigrationService.js');
    let serviceContent = fs.readFileSync(serviceFile, 'utf8');
    
    // Add IPFS configuration at the top
    const ipfsConfig = `
// IPFS Configuration for DEFAI snapshots
const IPFS_CONFIG = {
  may20SnapshotHash: '${may20Data.ipfsHash}',
  march31SnapshotHash: '${march31Data.ipfsHash}',
  metadataHash: '${metadataData.upload.ipfsHash}',
  gatewayUrl: 'https://gateway.pinata.cloud/ipfs/',
  uploadedAt: '${new Date().toISOString()}'
};

`;
    
    // Add the IPFS config after the imports
    const importEnd = serviceContent.indexOf('\n\n');
    serviceContent = serviceContent.slice(0, importEnd) + ipfsConfig + serviceContent.slice(importEnd);
    
    // Also add export
    serviceContent = serviceContent.replace(
      'export { CONFIG };',
      'export { CONFIG, IPFS_CONFIG };'
    );
    
    fs.writeFileSync(serviceFile, serviceContent);
    console.log('✅ Migration service updated with IPFS configuration');
    
    return true;
  } catch (error) {
    console.error('❌ Error updating migration service:', error.message);
    return false;
  }
}

async function main() {
  console.log('🚀 Uploading DEFAI snapshots to IPFS via Pinata...\n');
  
  try {
    // Check if files exist
    if (!fs.existsSync(MAY20_FILE)) {
      throw new Error(`May 20 data file not found. Run process-defai-snapshots.js first.`);
    }
    if (!fs.existsSync(MARCH31_FILE)) {
      throw new Error(`March 31 data file not found. Run process-defai-snapshots.js first.`);
    }
    
    // Upload both snapshot files
    const may20Upload = await uploadToIPFS(MAY20_FILE, 'May 20 DEFAI Holders');
    const march31Upload = await uploadToIPFS(MARCH31_FILE, 'March 31 DEFAI Holders');
    
    // Create and upload metadata
    const { metadata, upload: metadataUpload } = await createAndUploadMetadata(may20Upload, march31Upload);
    
    // Update migration service
    await updateMigrationService(may20Upload, march31Upload, { upload: metadataUpload });
    
    // Final summary
    console.log('\n🎉 Upload Summary:');
    console.log('='*50);
    console.log(`📁 May 20 Snapshot: ${may20Upload.ipfsHash}`);
    console.log(`📁 March 31 Snapshot: ${march31Upload.ipfsHash}`);
    console.log(`📋 Metadata: ${metadataUpload.ipfsHash}`);
    console.log('\n🌐 Gateway URLs:');
    console.log(`May 20: ${may20Upload.gatewayUrl}`);
    console.log(`March 31: ${march31Upload.gatewayUrl}`);
    console.log(`Metadata: ${metadataUpload.gatewayUrl}`);
    
    return {
      may20: may20Upload,
      march31: march31Upload,
      metadata: metadataUpload,
      summary: metadata
    };
    
  } catch (error) {
    console.error('❌ Upload failed:', error.message);
    process.exit(1);
  }
}

// Run if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  main().then(() => {
    console.log('\n✅ All uploads complete!');
  });
}

export { main, uploadToIPFS };