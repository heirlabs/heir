import mongoose from 'mongoose';

const DeployedContractSchema = new mongoose.Schema({
  userAddress: {
    type: String,
    required: true,
    index: true
  },
  contractAddress: {
    type: String,
    required: true,
    unique: true
  },
  network: {
    type: String,
    required: true
  },
  type: {
    type: String,
    enum: ['legacy', 'will', 'trust', 'inheritance'], // Add more as needed
    default: 'inheritance'
  },
  deploymentTx: {
    type: String,
    required: true
  },
  abi: {
    type: Array, // Store ABI for interaction
    default: []
  },
  contractInfo: {
    type: Object, // Store metadata (template type, beneficiary count, etc)
    default: {}
  },
  status: {
    type: String,
    enum: ['active', 'claimed', 'terminated'],
    default: 'active'
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

export const DeployedContract = mongoose.model('DeployedContract', DeployedContractSchema);

