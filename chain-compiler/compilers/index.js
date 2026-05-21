import { compileAndDeploySolana, solanaHealth } from './solana.js';
import { compileAndDeployTon, tonHealth } from './ton.js';
import { compileAndDeployMidnight, midnightHealth, validateCompactSyntax } from './midnight.js';

export async function health() {
  const [solana, ton, midnight] = await Promise.allSettled([
    solanaHealth(),
    tonHealth(),
    midnightHealth()
  ]);
  
  return {
    chains: {
      solana: solana.status === 'fulfilled' ? solana.value.ready : false,
      ton: ton.status === 'fulfilled' ? ton.value.ready : false,
      midnight: midnight.status === 'fulfilled' ? midnight.value.ready : false,
    },
    tools: {
      solana: solana.status === 'fulfilled' ? solana.value : { ready: false, error: solana.reason?.message || String(solana.reason) },
      ton: ton.status === 'fulfilled' ? ton.value : { ready: false, error: ton.reason?.message || String(ton.reason) },
      midnight: midnight.status === 'fulfilled' ? midnight.value : { ready: false, error: midnight.reason?.message || String(midnight.reason) },
    },
  };
}

export async function compile({ chain, network, code, data, requestId }) {
  switch (chain) {
    case 'solana':
      return await compileAndDeploySolana({ network, code, requestId });
    case 'ton':
      return await compileAndDeployTon({ network, code, data, requestId });
    case 'midnight':
      return await compileAndDeployMidnight({ network, code, data, requestId });
    default:
      throw new Error(`Unsupported chain: ${chain}`);
  }
}

// Export Midnight-specific utilities
export { validateCompactSyntax };


