import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';

// Only run in development
if (process.env.NODE_ENV === 'production') {
  console.log('Seed script blocked in production');
  process.exit(1);
}

const testAccounts = [
  {
    email: 'basic@testlocal.com',
    subscription: {
      tier: 'basic',
      isActive: true,
      contractsRemaining: 1,
      maxBeneficiaries: 5,
      maxAssetValue: 100000,
      supportedChains: ['ethereum']
    },
    role: 'user',
    profile: {
      firstName: 'Basic',
      lastName: 'User',
      jurisdiction: 'global'
    }
  },
  {
    email: 'standard@testlocal.com',
    subscription: {
      tier: 'standard',
      isActive: true,
      contractsRemaining: 3,
      maxBeneficiaries: 10,
      maxAssetValue: 1000000,
      supportedChains: ['ethereum', 'polygon']
    },
    role: 'user',
    profile: {
      firstName: 'Standard',
      lastName: 'User',
      jurisdiction: 'global'
    }
  },
  {
    email: 'premium@testlocal.com',
    subscription: {
      tier: 'premium',
      isActive: true,
      contractsRemaining: 10,
      maxBeneficiaries: 25,
      maxAssetValue: 10000000,
      supportedChains: ['ethereum', 'polygon', 'solana', 'arbitrum', 'optimism']
    },
    role: 'user',
    profile: {
      firstName: 'Premium',
      lastName: 'User',
      jurisdiction: 'global'
    }
  },
  {
    email: 'family@testlocal.com',
    subscription: {
      tier: 'family_office',
      isActive: true,
      contractsRemaining: 999,
      maxBeneficiaries: 999,
      maxAssetValue: 999999999,
      supportedChains: ['ethereum', 'polygon', 'solana', 'arbitrum', 'optimism', 'base', 'avalanche']
    },
    role: 'user',
    profile: {
      firstName: 'Family',
      lastName: 'Office',
      jurisdiction: 'global'
    }
  },
  {
    email: 'god@testlocal.com',
    subscription: {
      tier: 'god',
      isActive: true,
      contractsRemaining: 999999,
      maxBeneficiaries: 999999,
      maxAssetValue: 999999999999,
      supportedChains: ['ethereum', 'polygon', 'solana', 'arbitrum', 'optimism', 'base', 'avalanche']
    },
    role: 'god',
    profile: {
      firstName: 'God',
      lastName: 'Admin',
      jurisdiction: 'global'
    }
  }
];

async function seedTestAccounts() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/heir-test');
    console.log('Connected to MongoDB');

    // Default PIN for all test accounts (1234)
    const defaultPinHash = await bcrypt.hash('1234', 10);

    for (const account of testAccounts) {
      // Check if account already exists
      const existing = await User.findOne({ email: account.email });
      
      if (existing) {
        console.log(`Updating existing account: ${account.email}`);
        // Update the existing account with new permissions
        await User.findOneAndUpdate(
          { email: account.email },
          { 
            ...account,
            pinHash: defaultPinHash
          },
          { new: true }
        );
      } else {
        console.log(`Creating new account: ${account.email}`);
        // Create new account
        await User.create({
          ...account,
          pinHash: defaultPinHash
        });
      }
    }

    console.log('Test accounts seeded successfully!');
    console.log('\\nTest Accounts:');
    console.log('- basic@testlocal.com (PIN: 1234) - Basic tier');
    console.log('- standard@testlocal.com (PIN: 1234) - Standard tier');
    console.log('- premium@testlocal.com (PIN: 1234) - Premium tier');
    console.log('- family@testlocal.com (PIN: 1234) - Family Office tier');
    console.log('- god@testlocal.com (PIN: 1234) - GOD Admin tier');

  } catch (error) {
    console.error('Error seeding test accounts:', error);
  } finally {
    await mongoose.disconnect();
    process.exit(0);
  }
}

seedTestAccounts();