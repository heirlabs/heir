/**
 * HEIR MCP Server
 * 
 * Model Context Protocol server for AI-powered estate planning tools.
 * Provides access to HEIR's contract generation, vault management,
 * legal documents, and jurisdiction information.
 * 
 * @see https://docs.heir.es/mcp
 */

export { HeirMcpServer } from './server.js';
export { createStdioTransport, createHttpTransport } from './transport.js';
export * from './tools/index.js';
export * from './types.js';
