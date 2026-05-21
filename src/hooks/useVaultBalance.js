import { useState, useEffect, useCallback } from 'react';
import { useBalance, useReadContract } from 'wagmi';

// USDC contract addresses by chain
const USDC_ADDRESSES = {
  base: '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913',
  ethereum: '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48',
  polygon: '0x2791Bca1f2de4661ED88A30C99A7a9449Aa84174'
};

// Simplified ERC20 ABI for balance checking
const ERC20_ABI = [
  {
    constant: true,
    inputs: [{ name: '_owner', type: 'address' }],
    name: 'balanceOf',
    outputs: [{ name: 'balance', type: 'uint256' }],
    type: 'function'
  },
  {
    constant: true,
    inputs: [],
    name: 'decimals',
    outputs: [{ name: '', type: 'uint8' }],
    type: 'function'
  }
];

/**
 * Hook to fetch vault balance for EVM chains (Base, Ethereum, Polygon)
 * @param {string} vaultAddress - The vault/wallet address
 * @param {string} chain - Chain name (base, ethereum, polygon)
 * @returns {Object} Balance data and loading state
 */
export function useVaultBalance(vaultAddress, chain = 'base') {
  const [balance, setBalance] = useState({
    native: 0,
    usdc: 0,
    total: 0,
    isLoading: true,
    error: null
  });

  const usdcAddress = USDC_ADDRESSES[chain];

  // Fetch native balance (ETH)
  const {
    data: nativeBalance,
    isLoading: nativeLoading,
    error: nativeError
  } = useBalance({
    address: vaultAddress,
    enabled: !!vaultAddress
  });

  // Fetch USDC balance
  const {
    data: usdcBalance,
    isLoading: usdcLoading,
    error: usdcError
  } = useReadContract({
    address: usdcAddress,
    abi: ERC20_ABI,
    functionName: 'balanceOf',
    args: [vaultAddress],
    enabled: !!vaultAddress && !!usdcAddress
  });

  useEffect(() => {
    const isLoading = nativeLoading || usdcLoading;
    const error = nativeError || usdcError;

    if (!isLoading) {
      const nativeValue = nativeBalance
        ? parseFloat(nativeBalance.formatted)
        : 0;

      // USDC has 6 decimals
      const usdcValue = usdcBalance
        ? Number(usdcBalance) / 1e6
        : 0;

      setBalance({
        native: nativeValue,
        usdc: usdcValue,
        total: usdcValue, // For funeral savings, we primarily track USDC
        isLoading: false,
        error: error?.message || null
      });
    }
  }, [nativeBalance, usdcBalance, nativeLoading, usdcLoading, nativeError, usdcError]);

  return balance;
}

/**
 * Hook to fetch vault balance for Solana
 * @param {string} vaultAddress - The Solana wallet address
 * @returns {Object} Balance data and loading state
 */
// Solana USDC token mint address
const SOLANA_USDC_MINT = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v';

export function useSolanaVaultBalance(vaultAddress) {
  const [balance, setBalance] = useState({
    sol: 0,
    usdc: 0,
    total: 0,
    isLoading: true,
    error: null
  });

  const fetchBalance = useCallback(async () => {
    if (!vaultAddress) {
      setBalance(prev => ({ ...prev, isLoading: false }));
      return;
    }

    try {
      // Fetch SOL balance
      const solResponse = await fetch('https://api.mainnet-beta.solana.com', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: 1,
          method: 'getBalance',
          params: [vaultAddress]
        })
      });

      const solData = await solResponse.json();
      const solBalance = (solData.result?.value || 0) / 1e9;

      // Fetch USDC token accounts using getTokenAccountsByOwner
      const usdcResponse = await fetch('https://api.mainnet-beta.solana.com', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: 2,
          method: 'getTokenAccountsByOwner',
          params: [
            vaultAddress,
            { mint: SOLANA_USDC_MINT },
            { encoding: 'jsonParsed' }
          ]
        })
      });

      const usdcData = await usdcResponse.json();
      let usdcBalance = 0;

      // Sum all USDC token accounts (usually just one)
      if (usdcData.result?.value && Array.isArray(usdcData.result.value)) {
        usdcBalance = usdcData.result.value.reduce((sum, account) => {
          const amount = account.account?.data?.parsed?.info?.tokenAmount;
          if (amount) {
            // USDC has 6 decimals
            return sum + (Number(amount.amount) / Math.pow(10, amount.decimals));
          }
          return sum;
        }, 0);
      }

      setBalance({
        sol: solBalance,
        usdc: usdcBalance,
        total: usdcBalance, // Primary savings tracked in USDC
        isLoading: false,
        error: null
      });
    } catch (error) {
      setBalance({
        sol: 0,
        usdc: 0,
        total: 0,
        isLoading: false,
        error: error.message
      });
    }
  }, [vaultAddress]);

  useEffect(() => {
    fetchBalance();
  }, [fetchBalance]);

  return balance;
}

// TON jetton master addresses
const TON_USDT_MASTER = 'EQCxE6mUtQJKFnGfaROTKOt1lZbDiiX1kCixRv7Nw2Id_sDs'; // USDT on TON
const TON_USDE_MASTER = 'EQAvDfWFG0oYX19jwNDNBBL1rKNT9XfaGP9HyTb5nb2Eml6y'; // USDe on TON

/**
 * Hook to fetch vault balance for TON
 * @param {string} vaultAddress - The TON wallet address
 * @returns {Object} Balance data and loading state
 */
export function useTonVaultBalance(vaultAddress) {
  const [balance, setBalance] = useState({
    ton: 0,
    usdt: 0,
    usde: 0,
    total: 0,
    isLoading: true,
    error: null
  });

  const fetchBalance = useCallback(async () => {
    if (!vaultAddress) {
      setBalance(prev => ({ ...prev, isLoading: false }));
      return;
    }

    try {
      // Fetch TON balance
      const accountResponse = await fetch(
        `https://tonapi.io/v2/accounts/${vaultAddress}`
      );

      if (!accountResponse.ok) {
        throw new Error('Account not found');
      }

      const accountData = await accountResponse.json();
      const tonBalance = Number(accountData.balance) / 1e9;

      // Fetch jetton balances using tonapi.io jettons endpoint
      const jettonsResponse = await fetch(
        `https://tonapi.io/v2/accounts/${vaultAddress}/jettons`
      );

      let usdtBalance = 0;
      let usdeBalance = 0;

      if (jettonsResponse.ok) {
        const jettonsData = await jettonsResponse.json();

        if (jettonsData.balances && Array.isArray(jettonsData.balances)) {
          for (const jetton of jettonsData.balances) {
            const masterAddress = jetton.jetton?.address;
            const balance = jetton.balance;
            const decimals = jetton.jetton?.decimals || 6;

            if (masterAddress === TON_USDT_MASTER) {
              usdtBalance = Number(balance) / Math.pow(10, decimals);
            } else if (masterAddress === TON_USDE_MASTER) {
              usdeBalance = Number(balance) / Math.pow(10, decimals);
            }
          }
        }
      }

      // Total is USDT + USDe (stablecoins for funeral savings)
      const total = usdtBalance + usdeBalance;

      setBalance({
        ton: tonBalance,
        usdt: usdtBalance,
        usde: usdeBalance,
        total: total,
        isLoading: false,
        error: null
      });
    } catch (error) {
      setBalance({
        ton: 0,
        usdt: 0,
        usde: 0,
        total: 0,
        isLoading: false,
        error: error.message
      });
    }
  }, [vaultAddress]);

  useEffect(() => {
    fetchBalance();
  }, [fetchBalance]);

  return balance;
}

/**
 * Unified hook that selects the right balance fetcher based on chain
 * @param {string} vaultAddress - The wallet/vault address
 * @param {string} chain - Chain identifier
 * @returns {Object} Balance data
 */
export function useMultiChainBalance(vaultAddress, chain = 'base') {
  // For EVM chains, use wagmi hooks
  const evmBalance = useVaultBalance(
    chain === 'solana' || chain === 'ton' ? null : vaultAddress,
    chain
  );

  // For Solana
  const solanaBalance = useSolanaVaultBalance(
    chain === 'solana' ? vaultAddress : null
  );

  // For TON
  const tonBalance = useTonVaultBalance(
    chain === 'ton' ? vaultAddress : null
  );

  // Return the appropriate balance based on chain
  switch (chain) {
    case 'solana':
      return solanaBalance;
    case 'ton':
      return tonBalance;
    default:
      return evmBalance;
  }
}

export default useVaultBalance;
