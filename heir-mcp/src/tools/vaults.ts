/**
 * HEIR Vault Tools
 * 
 * Tools for managing secure inheritance vaults.
 */

import type { Tool } from '@modelcontextprotocol/sdk/types.js';
import type { HeirMcpConfig } from '../types.js';
import { HeirApiClient } from '../api-client.js';

export const vaultTools: Tool[] = [
  {
    name: 'heir_vault_list',
    description: 'List all vaults owned by the authenticated user. Returns vault IDs, names, status, and beneficiary summaries.',
    inputSchema: {
      type: 'object',
      properties: {
        status: {
          type: 'string',
          enum: ['draft', 'active', 'executed', 'all'],
          description: 'Filter by vault status',
        },
        limit: {
          type: 'number',
          description: 'Maximum number of vaults to return',
        },
      },
      required: [],
    },
  },
  {
    name: 'heir_vault_get',
    description: 'Get detailed information about a specific vault including beneficiaries, assets, and configuration.',
    inputSchema: {
      type: 'object',
      properties: {
        vaultId: {
          type: 'string',
          description: 'Vault ID to retrieve',
        },
      },
      required: ['vaultId'],
    },
  },
  {
    name: 'heir_vault_create',
    description: 'Create a new inheritance vault. Vaults securely store estate plan configuration before contract deployment.',
    inputSchema: {
      type: 'object',
      properties: {
        name: {
          type: 'string',
          description: 'Vault name for identification',
        },
        description: {
          type: 'string',
          description: 'Optional vault description',
        },
        blockchain: {
          type: 'string',
          enum: ['evm', 'solana', 'ton'],
          description: 'Target blockchain for eventual deployment',
        },
        beneficiaries: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              name: { type: 'string' },
              email: { type: 'string' },
              relationship: { type: 'string' },
              percentage: { type: 'number' },
            },
            required: ['name', 'percentage'],
          },
          description: 'Initial beneficiary list',
        },
      },
      required: ['name', 'blockchain'],
    },
  },
  {
    name: 'heir_vault_update',
    description: 'Update an existing vault\'s configuration, beneficiaries, or assets.',
    inputSchema: {
      type: 'object',
      properties: {
        vaultId: {
          type: 'string',
          description: 'Vault ID to update',
        },
        name: {
          type: 'string',
          description: 'Updated vault name',
        },
        beneficiaries: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              name: { type: 'string' },
              email: { type: 'string' },
              relationship: { type: 'string' },
              percentage: { type: 'number' },
              address: { type: 'string' },
            },
          },
          description: 'Updated beneficiary list',
        },
      },
      required: ['vaultId'],
    },
  },
];

export async function handleVaultTool(
  name: string,
  args: Record<string, unknown> | undefined,
  config: HeirMcpConfig
): Promise<{ content: Array<{ type: string; text: string }>; isError?: boolean }> {
  const client = new HeirApiClient(config);

  if (!config.apiKey) {
    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify({
            error: 'API key required for vault operations. Set HEIR_API_KEY environment variable.',
          }),
        },
      ],
      isError: true,
    };
  }

  switch (name) {
    case 'heir_vault_list': {
      const params = new URLSearchParams();
      if (args?.status && args.status !== 'all') {
        params.set('status', args.status as string);
      }
      if (args?.limit) {
        params.set('limit', String(args.limit));
      }
      const queryString = params.toString();
      const endpoint = `/api/v1/user/vaults${queryString ? `?${queryString}` : ''}`;
      const response = await client.get(endpoint);
      return {
        content: [{ type: 'text', text: JSON.stringify(response, null, 2) }],
        isError: !response.success,
      };
    }

    case 'heir_vault_get': {
      if (!args?.vaultId) {
        return {
          content: [{ type: 'text', text: JSON.stringify({ error: 'vaultId required' }) }],
          isError: true,
        };
      }
      const response = await client.get(`/api/v1/user/vaults/${args.vaultId}`);
      return {
        content: [{ type: 'text', text: JSON.stringify(response, null, 2) }],
        isError: !response.success,
      };
    }

    case 'heir_vault_create': {
      if (!args) {
        return {
          content: [{ type: 'text', text: JSON.stringify({ error: 'Missing arguments' }) }],
          isError: true,
        };
      }
      const response = await client.post('/api/v1/user/vaults', args);
      return {
        content: [{ type: 'text', text: JSON.stringify(response, null, 2) }],
        isError: !response.success,
      };
    }

    case 'heir_vault_update': {
      if (!args?.vaultId) {
        return {
          content: [{ type: 'text', text: JSON.stringify({ error: 'vaultId required' }) }],
          isError: true,
        };
      }
      const { vaultId, ...updateData } = args;
      const response = await client.post(`/api/v1/user/vaults/${vaultId}`, updateData);
      return {
        content: [{ type: 'text', text: JSON.stringify(response, null, 2) }],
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
