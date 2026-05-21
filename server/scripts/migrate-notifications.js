import mongoose from 'mongoose';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import User from '../models/User.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DB_PATH = path.join(__dirname, '../db/notifications.json');

const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('MongoDB Connected');
  } catch (err) {
    console.error('MongoDB Connection Error:', err);
    process.exit(1);
  }
};

const migrate = async () => {
  if (!fs.existsSync(DB_PATH)) {
    console.log('No notifications.json file found. Skipping migration.');
    return;
  }

  const data = JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
  const users = data.users || [];

  console.log(`Found ${users.length} users to migrate.`);

  for (const jsonUser of users) {
    try {
      if (!jsonUser.ownerAddress) continue;

      let user = await User.findOne({ 
        'wallets.address': jsonUser.ownerAddress.toLowerCase() 
      });

      if (!user) {
        console.log(`User not found for address ${jsonUser.ownerAddress}, creating new user.`);
        user = new User({
          wallets: [{ 
            address: jsonUser.ownerAddress.toLowerCase(),
            chain: 'evm', // assume evm for legacy
            label: 'Main Wallet'
          }]
        });
      }

      // Migrate Phone Number
      if (jsonUser.phoneNumber) {
        user.notifications = user.notifications || {};
        user.notifications.phoneNumber = jsonUser.phoneNumber;
      }

      // Migrate PIN
      if (jsonUser.pin) {
        // Legacy plain text pin
        user.pinHash = await bcrypt.hash(jsonUser.pin, 10);
      } else if (jsonUser.pinHash) {
        // Already hashed
        user.pinHash = jsonUser.pinHash;
      }

      // Migrate Last Proof of Life
      if (jsonUser.lastProofOfLife) {
        user.notifications = user.notifications || {};
        user.notifications.lastProofOfLife = new Date(jsonUser.lastProofOfLife);
      }

      await user.save();
      console.log(`Migrated user ${jsonUser.ownerAddress}`);

    } catch (err) {
      console.error(`Failed to migrate user ${jsonUser.ownerAddress}:`, err);
    }
  }

  console.log('Migration completed.');
  
  // Rename the file to .bak
  const backupPath = `${DB_PATH}.bak`;
  fs.renameSync(DB_PATH, backupPath);
  console.log(`Renamed notifications.json to ${backupPath}`);
  
  process.exit(0);
};

await connectDB();
await migrate();

