#!/usr/bin/env node
/**
 * HEIR MCP CLI
 * 
 * Command-line interface for running the HEIR MCP server.
 * 
 * Usage:
 *   npx @morbidcorp/heir --tools=all
 *   npx @morbidcorp/heir --tools=contracts,vaults --api-key=heir_pk_xxx
 */

import { HeirMcpServer } from './server.js';
import type { HeirMcpConfig } from './types.js';

function parseArgs(): HeirMcpConfig {
  const args = process.argv.slice(2);
  const config: HeirMcpConfig = {};

  for (const arg of args) {
    if (arg.startsWith('--api-key=')) {
      config.apiKey = arg.replace('--api-key=', '');
    } else if (arg.startsWith('--tools=')) {
      const toolsStr = arg.replace('--tools=', '');
      config.tools = toolsStr.split(',') as HeirMcpConfig['tools'];
    } else if (arg.startsWith('--api-url=')) {
      config.apiBaseUrl = arg.replace('--api-url=', '');
    }
  }

  // Check environment variables
  if (!config.apiKey && process.env.HEIR_API_KEY) {
    config.apiKey = process.env.HEIR_API_KEY;
  }
  if (!config.apiBaseUrl && process.env.HEIR_API_URL) {
    config.apiBaseUrl = process.env.HEIR_API_URL;
  }

  return config;
}

async function main() {
  const config = parseArgs();
  
  console.error('Starting HEIR MCP server...');
  console.error(`API URL: ${config.apiBaseUrl || 'https://api.heir.es'}`);
  console.error(`Tools: ${config.tools?.join(', ') || 'all'}`);
  console.error(`API Key: ${config.apiKey ? '***' + config.apiKey.slice(-4) : 'not set'}`);

  const server = new HeirMcpServer(config);
  await server.runStdio();
}

main().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});
