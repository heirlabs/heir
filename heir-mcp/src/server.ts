/**
 * HEIR MCP Server
 * 
 * Main server implementation using the Model Context Protocol SDK.
 */

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  ListResourcesRequestSchema,
  ReadResourceRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import type { HeirMcpConfig } from './types.js';
import { contractTools, handleContractTool } from './tools/contracts.js';
import { vaultTools, handleVaultTool } from './tools/vaults.js';
import { jurisdictionTools, handleJurisdictionTool } from './tools/jurisdictions.js';
import { legalTools, handleLegalTool } from './tools/legal.js';
import { chatTools, handleChatTool } from './tools/chat.js';
import { documentationResources, handleDocumentationResource } from './resources/documentation.js';

export class HeirMcpServer {
  private server: Server;
  private config: HeirMcpConfig;

  constructor(config: HeirMcpConfig = {}) {
    this.config = {
      apiBaseUrl: 'https://api.heir.es',
      tools: ['all'],
      ...config,
    };

    this.server = new Server(
      {
        name: 'heir-mcp',
        version: '1.0.0',
      },
      {
        capabilities: {
          tools: {},
          resources: {},
        },
      }
    );

    this.setupHandlers();
  }

  private getEnabledTools() {
    const enabledCategories = this.config.tools || ['all'];
    const allTools = [
      ...contractTools,
      ...vaultTools,
      ...jurisdictionTools,
      ...legalTools,
      ...chatTools,
    ];

    if (enabledCategories.includes('all')) {
      return allTools;
    }

    return allTools.filter(tool => {
      if (enabledCategories.includes('contracts') && tool.name.startsWith('heir_contract')) return true;
      if (enabledCategories.includes('vaults') && tool.name.startsWith('heir_vault')) return true;
      if (enabledCategories.includes('jurisdictions') && tool.name.startsWith('heir_jurisdiction')) return true;
      if (enabledCategories.includes('legal') && tool.name.startsWith('heir_legal')) return true;
      if (enabledCategories.includes('chat') && tool.name.startsWith('heir_chat')) return true;
      return false;
    });
  }

  private setupHandlers() {
    // List available tools
    this.server.setRequestHandler(ListToolsRequestSchema, async () => ({
      tools: this.getEnabledTools(),
    }));

    // Handle tool calls
    this.server.setRequestHandler(CallToolRequestSchema, async (request) => {
      const { name, arguments: args } = request.params;
      
      try {
        // Route to appropriate handler
        if (name.startsWith('heir_contract')) {
          return handleContractTool(name, args, this.config);
        }
        if (name.startsWith('heir_vault')) {
          return handleVaultTool(name, args, this.config);
        }
        if (name.startsWith('heir_jurisdiction')) {
          return handleJurisdictionTool(name, args, this.config);
        }
        if (name.startsWith('heir_legal')) {
          return handleLegalTool(name, args, this.config);
        }
        if (name.startsWith('heir_chat')) {
          return handleChatTool(name, args, this.config);
        }

        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ error: `Unknown tool: ${name}` }),
            },
          ],
          isError: true,
        };
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Unknown error';
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({ error: message }),
            },
          ],
          isError: true,
        };
      }
    });

    // List available resources
    this.server.setRequestHandler(ListResourcesRequestSchema, async () => ({
      resources: documentationResources,
    }));

    // Read resources
    this.server.setRequestHandler(ReadResourceRequestSchema, async (request) => {
      const { uri } = request.params;
      return handleDocumentationResource(uri);
    });
  }

  async runStdio(): Promise<void> {
    const transport = new StdioServerTransport();
    await this.server.connect(transport);
    console.error('HEIR MCP server running on stdio');
  }

  getServer(): Server {
    return this.server;
  }
}
