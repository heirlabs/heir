#!/usr/bin/env node

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Process DEFAI holder snapshots and prepare data for migration service
 */

// File paths
const MAY20_JSON_PATH = '/Users/futjr/eliza/defai/tokenEscrowFE/src/data/defai_holders_may20.json';
const MARCH31_CSV_PATH = '/Users/futjr/eliza/defai/tokenEscrowFE/10_1AIR - Sheet1.csv';
const OUTPUT_DIR = path.join(__dirname, '../server/data/defai');

async function processJsonSnapshot(filePath) {
  try {
    console.log(`Processing JSON file: ${filePath}`);
    const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    
    const processed = data.map(holder => ({
      account: holder.account,
      tokenAccount: holder.tokenAccount,
      quantity: parseFloat(holder.quantity) || 0
    }));
    
    console.log(`Processed ${processed.length} entries from JSON`);
    return processed;
  } catch (error) {
    console.error(`Error processing JSON file: ${error.message}`);
    return [];
  }
}

async function processCsvSnapshot(filePath) {
  try {
    console.log(`Processing CSV file: ${filePath}`);
    const csvContent = fs.readFileSync(filePath, 'utf8');
    const lines = csvContent.split('\n').filter(line => line.trim());
    
    // Remove header
    const header = lines.shift();
    console.log(`CSV Header: ${header}`);
    
    const processed = [];
    
    for (const line of lines) {
      // Skip git merge conflict markers
      if (line.includes('<<<<<<<') || line.includes('=======') || line.includes('>>>>>>>')) {
        continue;
      }
      
      // Parse CSV line (handle quoted values)
      const parts = [];
      let current = '';
      let inQuotes = false;
      
      for (let i = 0; i < line.length; i++) {
        const char = line[i];
        
        if (char === '"') {
          inQuotes = !inQuotes;
        } else if (char === ',' && !inQuotes) {
          parts.push(current.trim());
          current = '';
        } else {
          current += char;
        }
      }
      parts.push(current.trim());
      
      if (parts.length >= 3) {
        const [account, tokenAccount, quantity, airdrop] = parts;
        
        // Clean up quantity (remove commas)
        const cleanQuantity = quantity.replace(/[",]/g, '');
        const numQuantity = parseFloat(cleanQuantity) || 0;
        
        if (account && numQuantity > 0) {
          processed.push({
            account: account.trim(),
            tokenAccount: tokenAccount.trim(),
            quantity: numQuantity
          });
        }
      }
    }
    
    console.log(`Processed ${processed.length} entries from CSV`);
    return processed;
  } catch (error) {
    console.error(`Error processing CSV file: ${error.message}`);
    return [];
  }
}

async function saveProcessedData(data, filename) {
  const outputPath = path.join(OUTPUT_DIR, filename);
  fs.writeFileSync(outputPath, JSON.stringify(data, null, 2));
  console.log(`Saved ${data.length} entries to ${outputPath}`);
  return outputPath;
}

async function main() {
  console.log('🚀 Processing DEFAI holder snapshots...\n');
  
  // Ensure output directory exists
  if (!fs.existsSync(OUTPUT_DIR)) {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  }
  
  try {
    // Process May 20 JSON data
    const may20Data = await processJsonSnapshot(MAY20_JSON_PATH);
    const may20Path = await saveProcessedData(may20Data, 'may20-holders.json');
    
    // Process March 31 CSV data (from the airdrop file)
    const march31Data = await processCsvSnapshot(MARCH31_CSV_PATH);
    const march31Path = await saveProcessedData(march31Data, 'march31-holders.json');
    
    // Summary
    console.log('\n📊 Processing Summary:');
    console.log(`May 20 holders: ${may20Data.length}`);
    console.log(`March 31 holders: ${march31Data.length}`);
    
    // Check for the specific user mentioned
    const targetUser = 'DeN2UAqvTLc8Vb7N22Yh9pGTtcQpPVyKrg63GdgnsSuz';
    const foundInMay20 = may20Data.find(holder => holder.account === targetUser);
    const foundInMarch31 = march31Data.find(holder => holder.account === targetUser);
    
    console.log(`\n🔍 Checking for user ${targetUser}:`);
    console.log(`Found in May 20: ${foundInMay20 ? `Yes (${foundInMay20.quantity} tokens)` : 'No'}`);
    console.log(`Found in March 31: ${foundInMarch31 ? `Yes (${foundInMarch31.quantity} tokens)` : 'No'}`);
    
    // Sample data preview
    console.log('\n📋 Sample data preview:');
    console.log('May 20 (first 3 entries):', may20Data.slice(0, 3));
    console.log('March 31 (first 3 entries):', march31Data.slice(0, 3));
    
    return { may20Data, march31Data, may20Path, march31Path };
  } catch (error) {
    console.error('❌ Error processing snapshots:', error.message);
    process.exit(1);
  }
}

// Run if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  main().then(result => {
    console.log('\n✅ Snapshot processing complete!');
  });
}

export { main, processJsonSnapshot, processCsvSnapshot };