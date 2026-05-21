import fs from 'fs';
import path from 'path';
import FormData from 'form-data';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import axios from 'axios';

// Load env vars
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '../.env') });

const uploadLogoToPinata = async () => {
  try {
    // Manual Pinata credentials (replace with your actual keys)
    const PINATA_API_KEY = process.env.PINATA_API_KEY || 'YOUR_API_KEY_HERE';
    const PINATA_SECRET_API_KEY = process.env.PINATA_SECRET_API_KEY || 'YOUR_SECRET_KEY_HERE';

    if (PINATA_API_KEY === 'YOUR_API_KEY_HERE') {
      console.error("Please add your Pinata API keys to the .env file or replace them in this script");
      console.log("Add these to your .env file:");
      console.log("PINATA_API_KEY=your_api_key");
      console.log("PINATA_SECRET_API_KEY=your_secret_key");
      process.exit(1);
    }

    const logoPath = path.join(__dirname, '../public/assets/logo-geometric.png');
    
    if (!fs.existsSync(logoPath)) {
      console.error(`Logo file not found at: ${logoPath}`);
      process.exit(1);
    }

    const formData = new FormData();
    const file = fs.createReadStream(logoPath);
    formData.append('file', file);
    
    // Add metadata
    const metadata = JSON.stringify({
      name: 'Heir Protocol Logo',
      keyvalues: {
        description: 'Heir Protocol geometric logo for email templates',
        version: '1.0.0'
      }
    });
    formData.append('pinataMetadata', metadata);

    // Upload to Pinata
    const res = await axios.post('https://api.pinata.cloud/pinning/pinFileToIPFS', formData, {
      maxBodyLength: 'Infinity',
      headers: {
        ...formData.getHeaders(),
        'pinata_api_key': PINATA_API_KEY,
        'pinata_secret_api_key': PINATA_SECRET_API_KEY
      }
    });

    console.log('✅ Successfully uploaded logo to IPFS via Pinata');
    console.log('IPFS Hash:', res.data.IpfsHash);
    console.log('\nAccess URLs:');
    console.log(`1. Pinata Gateway: https://gateway.pinata.cloud/ipfs/${res.data.IpfsHash}`);
    console.log(`2. IPFS.io: https://ipfs.io/ipfs/${res.data.IpfsHash}`);
    console.log(`3. Cloudflare: https://cloudflare-ipfs.com/ipfs/${res.data.IpfsHash}`);
    
    console.log('\n📧 Update your email template with:');
    console.log(`<img src="https://gateway.pinata.cloud/ipfs/${res.data.IpfsHash}" alt="Heir Logo" width="60" height="60" />`);
    
    return res.data.IpfsHash;

  } catch (error) {
    console.error('Upload failed:', error.response?.data || error.message);
    process.exit(1);
  }
};

uploadLogoToPinata();
