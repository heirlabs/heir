import express from 'express';
import TONService from '../services/tonService.js';
import { verifyAuth } from '../middleware/auth.js';

const router = express.Router();
const tonService = new TONService();

/**
 * TON Smart Contract Routes
 * 
 * Handles TON blockchain contract generation, deployment, and interaction
 */

// Generate TON contract
router.post('/generate', verifyAuth, async (req, res) => {
  try {
    const { contractData } = req.body;
    
    // Validate required fields
    if (!contractData || !contractData.blockchain || contractData.blockchain !== 'ton') {
      return res.status(400).json({
        error: 'Invalid contract data. Blockchain must be "ton".'
      });
    }

    if (!contractData.ownerAddress) {
      return res.status(400).json({
        error: 'Owner address is required for TON contracts.'
      });
    }

    if (!contractData.beneficiaries || contractData.beneficiaries.length === 0) {
      return res.status(400).json({
        error: 'At least one beneficiary is required.'
      });
    }

    if (!contractData.assets || contractData.assets.length === 0) {
      return res.status(400).json({
        error: 'At least one asset is required.'
      });
    }

    // Validate TON addresses
    if (!tonService.isValidAddress(contractData.ownerAddress)) {
      return res.status(400).json({
        error: 'Invalid TON owner address format.'
      });
    }

    for (const beneficiary of contractData.beneficiaries) {
      if (!tonService.isValidAddress(beneficiary.address)) {
        return res.status(400).json({
          error: `Invalid TON address for beneficiary: ${beneficiary.name}`
        });
      }
    }

    // Add metadata
    contractData.metadata = {
      ...contractData.metadata,
      userId: req.user.userId,
      createdAt: new Date().toISOString(),
      blockchain: 'ton',
      version: '1.0.0'
    };

    const contract = await tonService.generateContract(contractData);

    res.json({
      success: true,
      contract,
      message: 'TON contract generated successfully'
    });

  } catch (error) {
    console.error('TON contract generation error:', error);
    res.status(500).json({
      error: 'Failed to generate TON contract',
      message: error.message
    });
  }
});

// Deploy contract to testnet
router.post('/deploy/testnet', verifyAuth, async (req, res) => {
  try {
    const { contractData, deployerMnemonic } = req.body;

    if (!contractData || !deployerMnemonic) {
      return res.status(400).json({
        error: 'Contract data and deployer mnemonic are required.'
      });
    }

    // Validate mnemonic format (should be 24 words)
    const mnemonicWords = deployerMnemonic.trim().split(' ');
    if (mnemonicWords.length !== 24) {
      return res.status(400).json({
        error: 'Invalid mnemonic. Must be 24 words.'
      });
    }

    const deploymentResult = await tonService.deployContract(
      contractData, 
      deployerMnemonic, 
      'testnet'
    );

    res.json({
      success: true,
      deployment: deploymentResult,
      message: 'Contract deployed successfully to TON testnet'
    });

  } catch (error) {
    console.error('TON testnet deployment error:', error);
    res.status(500).json({
      error: 'Failed to deploy to TON testnet',
      message: error.message
    });
  }
});

// Deploy contract to mainnet
router.post('/deploy/mainnet', verifyAuth, async (req, res) => {
  try {
    const { contractData, deployerMnemonic, confirmMainnet } = req.body;

    if (!contractData || !deployerMnemonic) {
      return res.status(400).json({
        error: 'Contract data and deployer mnemonic are required.'
      });
    }

    if (!confirmMainnet) {
      return res.status(400).json({
        error: 'Mainnet deployment requires explicit confirmation.'
      });
    }

    // Additional validation for mainnet deployment
    const mnemonicWords = deployerMnemonic.trim().split(' ');
    if (mnemonicWords.length !== 24) {
      return res.status(400).json({
        error: 'Invalid mnemonic. Must be 24 words.'
      });
    }

    const deploymentResult = await tonService.deployContract(
      contractData, 
      deployerMnemonic, 
      'mainnet'
    );

    res.json({
      success: true,
      deployment: deploymentResult,
      message: 'Contract deployed successfully to TON mainnet'
    });

  } catch (error) {
    console.error('TON mainnet deployment error:', error);
    res.status(500).json({
      error: 'Failed to deploy to TON mainnet',
      message: error.message
    });
  }
});

// Get contract state
router.get('/state/:address', verifyAuth, async (req, res) => {
  try {
    const { address } = req.params;
    const { network = 'testnet' } = req.query;

    if (!tonService.isValidAddress(address)) {
      return res.status(400).json({
        error: 'Invalid TON contract address.'
      });
    }

    const state = await tonService.getContractState(address, network);

    res.json({
      success: true,
      state,
      message: 'Contract state retrieved successfully'
    });

  } catch (error) {
    console.error('Error getting TON contract state:', error);
    res.status(500).json({
      error: 'Failed to get contract state',
      message: error.message
    });
  }
});

// Send proof of life
router.post('/proof-of-life', verifyAuth, async (req, res) => {
  try {
    const { contractAddress, ownerMnemonic, network = 'testnet' } = req.body;

    if (!contractAddress || !ownerMnemonic) {
      return res.status(400).json({
        error: 'Contract address and owner mnemonic are required.'
      });
    }

    if (!tonService.isValidAddress(contractAddress)) {
      return res.status(400).json({
        error: 'Invalid TON contract address.'
      });
    }

    const result = await tonService.sendProofOfLife(
      contractAddress, 
      ownerMnemonic, 
      network
    );

    res.json({
      success: true,
      result,
      message: 'Proof of life sent successfully'
    });

  } catch (error) {
    console.error('TON proof of life error:', error);
    res.status(500).json({
      error: 'Failed to send proof of life',
      message: error.message
    });
  }
});

// Claim inheritance
router.post('/claim-inheritance', verifyAuth, async (req, res) => {
  try {
    const { contractAddress, beneficiaryMnemonic, network = 'testnet' } = req.body;

    if (!contractAddress || !beneficiaryMnemonic) {
      return res.status(400).json({
        error: 'Contract address and beneficiary mnemonic are required.'
      });
    }

    if (!tonService.isValidAddress(contractAddress)) {
      return res.status(400).json({
        error: 'Invalid TON contract address.'
      });
    }

    const result = await tonService.claimInheritance(
      contractAddress, 
      beneficiaryMnemonic, 
      network
    );

    res.json({
      success: true,
      result,
      message: 'Inheritance claimed successfully'
    });

  } catch (error) {
    console.error('TON inheritance claim error:', error);
    res.status(500).json({
      error: 'Failed to claim inheritance',
      message: error.message
    });
  }
});

// Get beneficiary information
router.get('/beneficiary/:contractAddress/:beneficiaryAddress', verifyAuth, async (req, res) => {
  try {
    const { contractAddress, beneficiaryAddress } = req.params;
    const { network = 'testnet' } = req.query;

    if (!tonService.isValidAddress(contractAddress) || !tonService.isValidAddress(beneficiaryAddress)) {
      return res.status(400).json({
        error: 'Invalid TON address format.'
      });
    }

    const beneficiaryInfo = await tonService.getBeneficiaryShare(
      contractAddress, 
      beneficiaryAddress, 
      network
    );

    res.json({
      success: true,
      beneficiary: beneficiaryInfo,
      message: 'Beneficiary information retrieved successfully'
    });

  } catch (error) {
    console.error('Error getting TON beneficiary info:', error);
    res.status(500).json({
      error: 'Failed to get beneficiary information',
      message: error.message
    });
  }
});

// Generate new TON wallet
router.post('/wallet/generate', verifyAuth, async (req, res) => {
  try {
    const wallet = await tonService.generateWallet();

    res.json({
      success: true,
      wallet: {
        address: wallet.address,
        mnemonic: wallet.mnemonic,
        network: wallet.network
      },
      message: 'TON wallet generated successfully',
      warning: 'Store the mnemonic phrase securely. It cannot be recovered if lost.'
    });

  } catch (error) {
    console.error('TON wallet generation error:', error);
    res.status(500).json({
      error: 'Failed to generate TON wallet',
      message: error.message
    });
  }
});

// Validate TON address
router.post('/validate-address', async (req, res) => {
  try {
    const { address } = req.body;

    if (!address) {
      return res.status(400).json({
        error: 'Address is required.'
      });
    }

    const isValid = tonService.isValidAddress(address);

    res.json({
      success: true,
      isValid,
      address,
      message: isValid ? 'Valid TON address' : 'Invalid TON address'
    });

  } catch (error) {
    console.error('TON address validation error:', error);
    res.status(500).json({
      error: 'Failed to validate TON address',
      message: error.message
    });
  }
});

// Get network information
router.get('/network/:network', async (req, res) => {
  try {
    const { network } = req.params;

    if (!['testnet', 'mainnet'].includes(network)) {
      return res.status(400).json({
        error: 'Invalid network. Must be "testnet" or "mainnet".'
      });
    }

    const networkInfo = tonService.getNetworkInfo(network);

    res.json({
      success: true,
      network: networkInfo,
      message: 'Network information retrieved successfully'
    });

  } catch (error) {
    console.error('Error getting TON network info:', error);
    res.status(500).json({
      error: 'Failed to get network information',
      message: error.message
    });
  }
});

// Get deployment cost estimate
router.post('/estimate-cost', async (req, res) => {
  try {
    const { beneficiaries, assets } = req.body;

    if (!beneficiaries || !assets) {
      return res.status(400).json({
        error: 'Beneficiaries and assets arrays are required.'
      });
    }

    const numBeneficiaries = Array.isArray(beneficiaries) ? beneficiaries.length : 0;
    const numAssets = Array.isArray(assets) ? assets.length : 0;

    const estimate = {
      deployment: 0.05 + (numBeneficiaries * 0.001) + (numAssets * 0.0005),
      proofOfLife: 0.01,
      claimInheritance: 0.02,
      emergencyWithdrawal: 0.015,
      currency: 'TON',
      breakdown: {
        baseCost: 0.05,
        beneficiaryCost: numBeneficiaries * 0.001,
        assetCost: numAssets * 0.0005
      }
    };

    res.json({
      success: true,
      estimate,
      message: 'Cost estimate calculated successfully'
    });

  } catch (error) {
    console.error('TON cost estimation error:', error);
    res.status(500).json({
      error: 'Failed to estimate costs',
      message: error.message
    });
  }
});

export default router;