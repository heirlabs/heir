/**
 * HEIR Chat Tools
 * 
 * AI-powered estate planning assistant.
 */

import type { Tool } from '@modelcontextprotocol/sdk/types.js';
import type { HeirMcpConfig } from '../types.js';
import { HeirApiClient } from '../api-client.js';

export const chatTools: Tool[] = [
  {
    name: 'heir_chat_estate_planning',
    description: 'Ask questions about estate planning, inheritance law, or get guidance on using HEIR. The AI assistant has knowledge of global inheritance laws, tax implications, and best practices.',
    inputSchema: {
      type: 'object',
      properties: {
        message: {
          type: 'string',
          description: 'Your question or request about estate planning',
        },
        context: {
          type: 'object',
          properties: {
            jurisdiction: { type: 'string', description: 'Relevant country/jurisdiction' },
            legalFramework: { type: 'string', description: 'Legal framework being used' },
            situation: { type: 'string', description: 'Brief description of estate situation' },
          },
          description: 'Optional context for more relevant answers',
        },
        conversationId: {
          type: 'string',
          description: 'ID from previous response to continue conversation',
        },
      },
      required: ['message'],
    },
  },
  {
    name: 'heir_chat_explain_template',
    description: 'Get a detailed explanation of a specific inheritance template or legal framework.',
    inputSchema: {
      type: 'object',
      properties: {
        template: {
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
          ],
          description: 'Template to explain',
        },
        aspects: {
          type: 'array',
          items: {
            type: 'string',
            enum: ['rules', 'calculations', 'examples', 'restrictions', 'all'],
          },
          description: 'Specific aspects to explain',
        },
      },
      required: ['template'],
    },
  },
  {
    name: 'heir_chat_recommend_plan',
    description: 'Get personalized estate planning recommendations based on your situation.',
    inputSchema: {
      type: 'object',
      properties: {
        jurisdiction: {
          type: 'string',
          description: 'Primary country of residence',
        },
        familySituation: {
          type: 'string',
          enum: ['single', 'married', 'married-with-children', 'divorced', 'widowed'],
          description: 'Current family status',
        },
        assetTypes: {
          type: 'array',
          items: {
            type: 'string',
            enum: ['crypto', 'real-estate', 'stocks', 'business', 'cash', 'other'],
          },
          description: 'Types of assets to plan for',
        },
        concerns: {
          type: 'array',
          items: { type: 'string' },
          description: 'Specific concerns or goals',
        },
        religiousLaw: {
          type: 'string',
          description: 'Religious law preference if any',
        },
      },
      required: ['jurisdiction', 'familySituation', 'assetTypes'],
    },
  },
];

export async function handleChatTool(
  name: string,
  args: Record<string, unknown> | undefined,
  config: HeirMcpConfig
): Promise<{ content: Array<{ type: string; text: string }>; isError?: boolean }> {
  const client = new HeirApiClient(config);

  switch (name) {
    case 'heir_chat_estate_planning': {
      if (!args?.message) {
        return {
          content: [{ type: 'text', text: JSON.stringify({ error: 'Message required' }) }],
          isError: true,
        };
      }
      const response = await client.post('/api/v1/chat', {
        message: args.message,
        context: args.context,
        conversationId: args.conversationId,
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(response, null, 2) }],
        isError: !response.success,
      };
    }

    case 'heir_chat_explain_template': {
      if (!args?.template) {
        return {
          content: [{ type: 'text', text: JSON.stringify({ error: 'Template required' }) }],
          isError: true,
        };
      }
      const response = await client.post('/api/v1/chat/explain', {
        template: args.template,
        aspects: args.aspects || ['all'],
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(response, null, 2) }],
        isError: !response.success,
      };
    }

    case 'heir_chat_recommend_plan': {
      if (!args) {
        return {
          content: [{ type: 'text', text: JSON.stringify({ error: 'Missing arguments' }) }],
          isError: true,
        };
      }
      const response = await client.post('/api/v1/chat/recommend', args);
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
