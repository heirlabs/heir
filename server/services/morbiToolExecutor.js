/**
 * Morbi Tool Executor
 *
 * Provides HEIR platform tools to Morbi chat via OpenAI-style tool calling.
 * Executes tools using swarmToolExecutor TOOL_HANDLERS.
 */

import { readFileSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
import { createLogger } from '../utils/logger.js';
import { TOOL_HANDLERS } from './swarmToolExecutor.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const logger = createLogger('MorbiToolExecutor');

/** Tools excluded from Morbi (high-impact, require explicit user action) */
const EXCLUDED_TOOLS = new Set([
  'stripe_create_checkout',
  'heir_add_beneficiaries',
  'heir_add_assets',
  'heir_configure_dead_mans_switch',
  'heir_start_session',
  'swarm_estate_planning_workflow',
  'swarm_create_estate_draft',
  'swarm_update_beneficiaries',
  'swarm_set_inheritance_rules',
  'swarm_configure_switch',
  'swarm_launch_builder',
  'swarm_add_asset',
  'swarm_get_summary',
]);

let MORBI_TOOL_DEFINITIONS;
try {
  const toolsPath = join(__dirname, 'morbiTools.json');
  MORBI_TOOL_DEFINITIONS = JSON.parse(readFileSync(toolsPath, 'utf8'));
} catch (err) {
  logger.error('Failed to load morbiTools.json', { error: err.message });
  MORBI_TOOL_DEFINITIONS = [];
}

/**
 * Get OpenAI-format tool definitions for Morbi API
 */
export function getToolDefinitions() {
  return MORBI_TOOL_DEFINITIONS;
}

/**
 * Execute a Morbi tool call
 * @param {string} toolName - Tool name (must match TOOL_HANDLERS)
 * @param {string|object} args - JSON string or parsed object from OpenAI tool call
 * @param {object} user - Authenticated user (for tools that need lead context)
 * @returns {Promise<string>} Stringified result for appending to messages
 */
export async function executeMorbiTool(toolName, args, user = null) {
  if (EXCLUDED_TOOLS.has(toolName)) {
    logger.warn('Attempted to execute excluded tool', { toolName });
    return JSON.stringify({ error: `Tool ${toolName} is not available in chat. Use the HEIR platform directly.` });
  }

  const handler = TOOL_HANDLERS[toolName];
  if (!handler) {
    logger.warn('Unknown tool requested', { toolName });
    return JSON.stringify({ error: `Unknown tool: ${toolName}` });
  }

  let params = args;
  if (typeof args === 'string') {
    try {
      params = JSON.parse(args);
    } catch (e) {
      logger.warn('Failed to parse tool args', { toolName, error: e.message });
      return JSON.stringify({ error: 'Invalid tool arguments' });
    }
  }

  if (!params || typeof params !== 'object') {
    params = {};
  }

  try {
    const result = await handler(params, user);
    return JSON.stringify(result);
  } catch (error) {
    logger.error('Tool execution failed', { toolName, error: error.message });
    return JSON.stringify({ error: error.message });
  }
}

export default {
  getToolDefinitions,
  executeMorbiTool,
};
