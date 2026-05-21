import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";

// Load env vars from root .env or server/.env
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '../server/.env') });
dotenv.config({ path: path.join(__dirname, '../.env') });

const uploadToPinata = async () => {
  try {
    const pinataSDK = (await import('@pinata/sdk')).default;
    
    const apiKey = process.env.PINATA_API_KEY;
    const secretKey = process.env.PINATA_SECRET_API_KEY;

    if (!apiKey || !secretKey) {
      console.error("Error: PINATA_API_KEY or PINATA_SECRET_API_KEY missing in environment.");
      process.exit(1);
    }

    const pinata = new pinataSDK(apiKey, secretKey);
    const sourcePath = path.join(__dirname, "../heirtypes");
    
    console.log(`Uploading directory: ${sourcePath}...`);

    const options = {
      pinataMetadata: {
        name: "HeirTypes_V1_Complete",
        keyvalues: {
          version: "1.0.0",
          description: "Complete inheritance rules and jurisdictions for Heir Protocol"
        }
      },
      pinataOptions: {
        cidVersion: 0
      }
    };

    const result = await pinata.pinFromFS(sourcePath, options);
    console.log('✅ Successfully uploaded heirtypes directory to IPFS via Pinata');
    console.log('Pinata Hash:', result.IpfsHash);
    console.log('Access URLs:');
    console.log(`- https://gateway.pinata.cloud/ipfs/${result.IpfsHash}`);
    console.log(`- https://ipfs.io/ipfs/${result.IpfsHash}`);
    
    return result.IpfsHash;

  } catch (error) {
    console.error("Upload failed:", error);
    process.exit(1);
  }
};

uploadToPinata();
