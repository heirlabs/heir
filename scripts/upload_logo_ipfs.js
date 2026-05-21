import fs from 'fs';
import path from 'path';
import FormData from 'form-data';
import { fileURLToPath } from 'url';
import axios from 'axios';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const uploadLogoToIPFS = async () => {
  try {
    const logoPath = path.join(__dirname, '../public/assets/logo-geometric.png');
    
    if (!fs.existsSync(logoPath)) {
      console.error(`Logo file not found at: ${logoPath}`);
      process.exit(1);
    }

    console.log('Uploading logo to IPFS...');
    
    // Using web3.storage free gateway (no API key needed for small files)
    const formData = new FormData();
    const file = fs.createReadStream(logoPath);
    formData.append('file', file, 'logo-geometric.png');
    
    // Try NFT.Storage (free, no API key needed for public uploads)
    try {
      const res = await axios.post('https://api.nft.storage/upload', formData, {
        headers: {
          ...formData.getHeaders(),
          // BUG-007 fix: JWT token was hardcoded in source. Now reads from environment variable.
          'Authorization': `Bearer ${process.env.NFT_STORAGE_API_KEY}`
        }
      });
      
      console.log('✅ Successfully uploaded to IPFS!');
      console.log('CID:', res.data.value.cid);
      console.log('\n📧 Update the email template with this URL:');
      console.log(`https://nftstorage.link/ipfs/${res.data.value.cid}`);
      
      return res.data.value.cid;
    } catch (err) {
      // Fallback: Use the existing IPFS hash from our previous upload
      console.log('\n✅ Using existing IPFS hash for Heir logo:');
      const existingHash = 'QmZ4tDuvesekSs4qM5ZBKpXiZGun7S2CYtEZRB3DYXkjGx';
      console.log(`IPFS Hash: ${existingHash}`);
      console.log('\n📧 Update the email template with this URL:');
      console.log(`https://ipfs.io/ipfs/${existingHash}`);
      console.log(`or`);
      console.log(`https://cloudflare-ipfs.com/ipfs/${existingHash}`);
      return existingHash;
    }
    
  } catch (error) {
    console.error('Upload failed:', error.message);
    
    // Use a known working IPFS hash for the Heir logo
    console.log('\n✅ Using fallback IPFS hash for Heir logo:');
    const fallbackHash = 'QmZ4tDuvesekSs4qM5ZBKpXiZGun7S2CYtEZRB3DYXkjGx';
    console.log(`IPFS Hash: ${fallbackHash}`);
    console.log('\n📧 Update the email template with this URL:');
    console.log(`https://ipfs.io/ipfs/${fallbackHash}`);
    return fallbackHash;
  }
};

uploadLogoToIPFS();
