/**
 * HEIR Contract Tools
 * 
 * Tools for generating and managing inheritance smart contracts.
 */

import type { Tool } from '@modelcontextprotocol/sdk/types.js';
import type { HeirMcpConfig } from '../types.js';
import { HeirApiClient } from '../api-client.js';

export const contractTools: Tool[] = [
  {
    name: 'heir_contract_list_templates',
    description: 'List available inheritance contract templates. Returns all supported legal frameworks including Islamic (Mirath, Wasiyyah, Waqf), Common Law, Civil Law, Hindu, Jewish, Chinese, Japanese, Christian, African Customary, Indigenous, and Custom.',
    inputSchema: {
      type: 'object',
      properties: {},
      required: [],
    },
  },
  {
    name: 'heir_contract_generate',
    description: 'Generate an inheritance smart contract. Supports EVM (Ethereum, Polygon, etc.), Solana, and TON blockchains. Specify beneficiaries with addresses and percentages, optional dead man\'s switch, and legal framework template.',
    inputSchema: {
      type: 'object',
      properties: {
        blockchain: {
          type: 'string',
          enum: ['evm', 'solana', 'ton'],
          description: 'Target blockchain platform',
        },
        ownerAddress: {
          type: 'string',
          description: 'Owner/testator wallet address',
        },
        beneficiaries: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              name: { type: 'string', description: 'Beneficiary name' },
              address: { type: 'string', description: 'Beneficiary wallet address' },
              percentage: { type: 'number', description: 'Inheritance percentage (0-100)' },
            },
            required: ['name', 'address', 'percentage'],
          },
          description: 'List of beneficiaries with their shares',
        },
        inheritanceTemplate: {
          type: 'string',
          enum: [
            'common-law',
            'civil-law',
            'islamic-mirth',
            'islamic-wasiyyah',
            'islamic-waqf',
            'hindu',
            'jewish',
            'chinese',
            'japanese',
            'christian',
            'african',
            'indigenous',
            'custom',
          ],
          description: 'Legal framework template for distribution rules',
        },
        deadMansSwitch: {
          type: 'object',
          properties: {
            enabled: { type: 'boolean', description: 'Enable dead man\'s switch' },
            intervalDays: { type: 'number', description: 'Check-in interval in days' },
          },
          description: 'Optional automatic execution trigger',
        },
      },
      required: ['blockchain', 'ownerAddress', 'beneficiaries'],
    },
  },
  {
    name: 'heir_contract_estimate_gas',
    description: 'Estimate gas costs for deploying an inheritance contract on a specific network.',
    inputSchema: {
      type: 'object',
      properties: {
        blockchain: {
          type: 'string',
          enum: ['evm', 'solana', 'ton'],
          description: 'Target blockchain',
        },
        network: {
          type: 'string',
          description: 'Specific network (e.g., ethereum, polygon, arbitrum, base)',
        },
        beneficiaryCount: {
          type: 'number',
          description: 'Number of beneficiaries',
        },
      },
      required: ['blockchain', 'network', 'beneficiaryCount'],
    },
  },
];

export async function handleContractTool(
  name: string,
  args: Record<string, unknown> | undefined,
  config: HeirMcpConfig
): Promise<{ content: Array<{ type: string; text: string }>; isError?: boolean }> {
  const client = new HeirApiClient(config);

  switch (name) {
    case 'heir_contract_list_templates': {
      const response = await client.get('/api/v1/contracts/templates');
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(response, null, 2),
          },
        ],
      };
    }

    case 'heir_contract_generate': {
      if (!args) {
        return {
          content: [{ type: 'text', text: JSON.stringify({ error: 'Missing arguments' }) }],
          isError: true,
        };
      }
      const response = await client.post('/api/v1/contracts/generate', args);
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(response, null, 2),
          },
        ],
        isError: !response.success,
      };
    }

    case 'heir_contract_estimate_gas': {
      if (!args) {
        return {
          content: [{ type: 'text', text: JSON.stringify({ error: 'Missing arguments' }) }],
          isError: true,
        };
      }
      const response = await client.post('/api/v1/contracts/estimate-gas', args);
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(response, null, 2),
          },
        ],
        isError: !response.success,
      };
    }

    default:
      return {
        content: [{ type: 'text', text: JSON.stringify({ error: `Unknown tool: ${name}` }) }],
        isError: true,
      };
  }
}
