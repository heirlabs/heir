#!/usr/bin/env node
/**
 * Upload heirtypes directory to Pinata IPFS
 * Uses pinata-web3 SDK for proper folder uploads
 */

import 'dotenv/config';
import { PinataSDK } from 'pinata-web3';
import { readdirSync, readFileSync, statSync } from 'fs';
import { join, relative } from 'path';
import { fileURLToPath } from 'url';
import path from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PINATA_JWT = process.env.PINATA_JWT;
const HEIRTYPES_DIR = join(__dirname, '../heirtypes');

if (!PINATA_JWT) {
  console.error('❌ PINATA_JWT not found in environment variables');
  process.exit(1);
}

const pinata = new PinataSDK({
  pinataJwt: PINATA_JWT
});

/**
 * Recursively get all files in a directory
 */
function getAllFiles(dirPath, arrayOfFiles = []) {
  const files = readdirSync(dirPath);

  files.forEach((file) => {
    const fullPath = join(dirPath, file);
    const stats = statSync(fullPath);
    
    if (stats.isDirectory()) {
      getAllFiles(fullPath, arrayOfFiles);
    } else if (stats.isFile()) {
      arrayOfFiles.push(fullPath);
    }
  });

  return arrayOfFiles;
}

/**
 * Convert file to File object for upload
 */
function fileToFileObject(filePath, basePath) {
  const content = readFileSync(filePath);
  const relativePath = relative(basePath, filePath);
  const blob = new Blob([content]);
  return new File([blob], relativePath, { type: 'application/octet-stream' });
}

async function uploadToPinata() {
  console.log('🔐 Initializing Pinata SDK...');
  
  console.log('📁 Scanning heirtypes directory...');
  const allFiles = getAllFiles(HEIRTYPES_DIR);
  console.log(`📄 Found ${allFiles.length} files to upload`);

  // Count jurisdictions
  const jurisdictions = new Set();
  allFiles.forEach(f => {
    const rel = relative(HEIRTYPES_DIR, f);
    const parts = rel.split(path.sep);
    if (parts[0] === 'jurisdictions' && parts[1]) {
      jurisdictions.add(parts[1]);
    }
  });
  console.log(`🌍 ${jurisdictions.size} jurisdictions found`);

  // Convert all files to File objects
  console.log('📦 Preparing files for upload...');
  const fileObjects = allFiles.map(f => fileToFileObject(f, HEIRTYPES_DIR));

  console.log('🚀 Uploading to Pinata IPFS... (this may take a few minutes)');

  try {
    const result = await pinata.upload.fileArray(fileObjects);
    
    console.log('\n✅ Upload successful!');
    console.log('═'.repeat(70));
    console.log(`📌 IPFS Hash (CID): ${result.IpfsHash}`);
    console.log(`🔗 Gateway URL: https://gateway.pinata.cloud/ipfs/${result.IpfsHash}`);
    console.log('═'.repeat(70));
    
    console.log('\n📝 UPDATE src/services/heirTypes.js with this new hash:');
    console.log('─'.repeat(70));
    console.log(`const IPFS_ROOT = "https://gateway.pinata.cloud/ipfs/${result.IpfsHash}";`);
    console.log('─'.repeat(70));
    
    console.log('\n🧪 Test URLs:');
    console.log(`   Thailand: https://gateway.pinata.cloud/ipfs/${result.IpfsHash}/jurisdictions/thailand/thailand.json`);
    console.log(`   Brazil:   https://gateway.pinata.cloud/ipfs/${result.IpfsHash}/jurisdictions/brazil/brazil.json`);
    
    return result;
  } catch (error) {
    console.error('❌ Upload failed:', error.message);
    if (error.response) {
      console.error('   Response:', error.response.data || error.response);
    }
    throw error;
  }
}

uploadToPinata()
  .then(() => {
    console.log('\n✨ Done!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\nFatal error:', error);
    process.exit(1);
  });
