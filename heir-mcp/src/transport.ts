/**
 * Transport utilities for HEIR MCP Server
 */

import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';

export function createStdioTransport(): StdioServerTransport {
  return new StdioServerTransport();
}

export function createHttpTransport(_port: number = 3002) {
  // HTTP transport implementation for remote server
  // This would be used for mcp.heir.es
  throw new Error('HTTP transport not yet implemented - use stdio for local development');
}
