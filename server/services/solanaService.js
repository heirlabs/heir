import fetch from 'node-fetch';
import { createLogger } from '../utils/logger.js';

const logger = createLogger('SolanaService');

/**
 * Solana Deployment Service (Main Backend)
 *
 * The main backend should stay lightweight. It delegates Solana compilation/deploy
 * to the `chain-compiler` Railway service via internal HTTP.
 */
class SolanaService {
  constructor() {
    this.compilerUrl = process.env.COMPILER_SERVICE_URL || '';
    this.compilerSecret = process.env.COMPILER_SERVICE_SECRET || '';
  }

  #compilerBaseUrl() {
    return this.compilerUrl.replace(/\/+$/, '');
  }

  #hasCompilerConfig() {
    return !!this.compilerUrl && !!this.compilerSecret;
  }

  async #getHealth() {
    const url = this.#compilerBaseUrl();
    const res = await fetch(`${url}/health`);
    let data;
    try {
      data = await res.json();
    } catch (parseError) {
      if (res.ok) {
        throw new Error('Compiler health response was not valid JSON');
      }
      data = {};
    }
    if (!res.ok) {
      throw new Error(data?.error || `Compiler health failed (${res.status})`);
    }
    return data;
  }

  async isConfigured() {
    const cfg = {
      hasCompilerUrl: !!this.compilerUrl,
      hasCompilerSecret: !!this.compilerSecret,
      ready: false,
    };

    if (!this.#hasCompilerConfig()) return cfg;

    try {
      const health = await this.#getHealth();
      const solanaReady = !!health?.chains?.solana || !!health?.tools?.solana?.ready;
      return { ...cfg, ready: solanaReady, health };
    } catch (err) {
      logger.warn('Compiler health check failed', { error: err.message });
      return { ...cfg, ready: false, error: err.message };
    }
  }

  async buildAndDeploy(contractCode, network = 'devnet') {
    if (!this.#hasCompilerConfig()) {
      throw new Error('Compiler service not configured (COMPILER_SERVICE_URL / COMPILER_SERVICE_SECRET)');
    }

    const url = this.#compilerBaseUrl();
    const res = await fetch(`${url}/compile`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-secret': this.compilerSecret,
      },
      body: JSON.stringify({
        chain: 'solana',
        network,
        code: contractCode,
      }),
    });

    let data;
    try {
      data = await res.json();
    } catch (parseError) {
      if (res.ok) {
        throw new Error('Solana compiler response was not valid JSON');
      }
      data = {};
    }
    if (!res.ok || !data.success) {
      throw new Error(data?.error || data?.message || `Compiler service error (${res.status})`);
    }

    return {
      programId: data.programId,
      explorerUrl: data.explorerUrl,
      network: data.network || network,
      requestId: data.requestId,
    };
  }

  /**
   * Get estimated deployment cost in SOL
   */
  async getDeploymentCost(network = 'devnet') {
    // Solana program deployment costs are based on:
    // 1. Account rent (based on program size ~200KB for Anchor)
    // 2. Transaction fees
    
    // Typical Anchor program is ~200KB, rent is ~1.4 SOL
    const estimatedRent = 1.5; // SOL
    const txFees = 0.01; // SOL
    const buffer = 0.5; // SOL buffer for safety
    
    const totalSOL = estimatedRent + txFees + buffer;
    
    // Get current SOL price (best-effort)
    let solPrice = 100;
    try {
      const priceRes = await fetch('https://api.coingecko.com/api/v3/simple/price?ids=solana&vs_currencies=usd');
      const priceData = await priceRes.json();
      solPrice = priceData?.solana?.usd || 100;
    } catch {
      logger.warn('Could not fetch SOL price, using default');
    }
    
    return {
      rentExemption: estimatedRent,
      txFee: txFees,
      buffer,
      totalSOL,
      solPrice,
      totalUSD: totalSOL * solPrice,
      network
    };
  }

  /**
   * Check deployer balance
   */
  async getDeployerBalance(network = 'devnet') {
    return {
      balance: null,
      address: null,
      configured: false,
      message: 'Deployer wallet is managed by the compiler service'
    };
  }

}

export default SolanaService;
