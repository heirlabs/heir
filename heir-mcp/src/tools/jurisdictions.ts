/**
 * HEIR Jurisdiction Tools
 * 
 * Tools for querying legal jurisdiction information.
 */

import type { Tool } from '@modelcontextprotocol/sdk/types.js';
import type { HeirMcpConfig } from '../types.js';
import { HeirApiClient } from '../api-client.js';

export const jurisdictionTools: Tool[] = [
  {
    name: 'heir_jurisdiction_list',
    description: 'List all supported jurisdictions with their legal system types. Returns country codes, names, regions, and inheritance law classifications.',
    inputSchema: {
      type: 'object',
      properties: {
        region: {
          type: 'string',
          enum: ['north-america', 'europe', 'middle-east', 'asia-pacific', 'latin-america', 'africa'],
          description: 'Filter by geographic region',
        },
        legalSystem: {
          type: 'string',
          enum: ['common-law', 'civil-law', 'islamic', 'mixed'],
          description: 'Filter by legal system type',
        },
      },
      required: [],
    },
  },
  {
    name: 'heir_jurisdiction_get',
    description: 'Get detailed inheritance law information for a specific jurisdiction including forced heirship rules, testamentary freedom, tax implications, and required formalities.',
    inputSchema: {
      type: 'object',
      properties: {
        code: {
          type: 'string',
          description: 'ISO 3166-1 alpha-2 country code (e.g., US, GB, SA, AE)',
        },
      },
      required: ['code'],
    },
  },
  {
    name: 'heir_jurisdiction_compare',
    description: 'Compare inheritance laws between two or more jurisdictions. Useful for international estate planning.',
    inputSchema: {
      type: 'object',
      properties: {
        codes: {
          type: 'array',
          items: { type: 'string' },
          description: 'Array of country codes to compare',
          minItems: 2,
          maxItems: 5,
        },
        aspects: {
          type: 'array',
          items: {
            type: 'string',
            enum: ['forced-heirship', 'tax', 'formalities', 'recognition', 'all'],
          },
          description: 'Specific aspects to compare',
        },
      },
      required: ['codes'],
    },
  },
  {
    name: 'heir_jurisdiction_search',
    description: 'Search jurisdictions by specific criteria like tax-friendly, no forced heirship, or specific legal features.',
    inputSchema: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description: 'Search query (e.g., "no inheritance tax", "full testamentary freedom")',
        },
        features: {
          type: 'array',
          items: {
            type: 'string',
            enum: [
              'no-inheritance-tax',
              'no-forced-heirship',
              'recognizes-foreign-wills',
              'sharia-compliant',
              'common-law',
              'civil-law',
            ],
          },
          description: 'Required features',
        },
      },
      required: [],
    },
  },
];

export async function handleJurisdictionTool(
  name: string,
  args: Record<string, unknown> | undefined,
  config: HeirMcpConfig
): Promise<{ content: Array<{ type: string; text: string }>; isError?: boolean }> {
  const client = new HeirApiClient(config);

  switch (name) {
    case 'heir_jurisdiction_list': {
      const params = new URLSearchParams();
      if (args?.region) params.set('region', args.region as string);
      if (args?.legalSystem) params.set('legalSystem', args.legalSystem as string);
      const queryString = params.toString();
      const endpoint = `/api/v1/jurisdictions${queryString ? `?${queryString}` : ''}`;
      const response = await client.get(endpoint);
      return {
        content: [{ type: 'text', text: JSON.stringify(response, null, 2) }],
        isError: !response.success,
      };
    }

    case 'heir_jurisdiction_get': {
      if (!args?.code) {
        return {
          content: [{ type: 'text', text: JSON.stringify({ error: 'Country code required' }) }],
          isError: true,
        };
      }
      const response = await client.get(`/api/v1/jurisdictions/${args.code}`);
      return {
        content: [{ type: 'text', text: JSON.stringify(response, null, 2) }],
        isError: !response.success,
      };
    }

    case 'heir_jurisdiction_compare': {
      if (!args?.codes || !Array.isArray(args.codes) || args.codes.length < 2) {
        return {
          content: [{ type: 'text', text: JSON.stringify({ error: 'At least 2 country codes required' }) }],
          isError: true,
        };
      }
      const response = await client.post('/api/v1/jurisdictions/compare', args);
      return {
        content: [{ type: 'text', text: JSON.stringify(response, null, 2) }],
        isError: !response.success,
      };
    }

    case 'heir_jurisdiction_search': {
      const response = await client.post('/api/v1/jurisdictions/search', args || {});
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
