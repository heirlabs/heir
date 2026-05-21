#!/usr/bin/env node

/**
 * HEIR Estate Planning MCP Server
 * Provides AI agents and Cursor IDE with comprehensive estate planning tools
 *
 * Supports two transport modes:
 * - STDIO (default): For local Claude Code / Cursor IDE usage
 * - HTTP/SSE: For Railway hosting (set MCP_TRANSPORT=http)
 */

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  ListResourcesRequestSchema,
  ReadResourceRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { execSync } from 'child_process';
import { createServer } from 'http';

// Import estate planning modules
import { calculateMultiReligionDistribution } from './services/multiReligionDistributor.js';

// Import real contract generators
import { generateSolidityContract } from './generators/solidity.js';
import { generateSolanaContract } from './generators/solana.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ============================================================================
// CONFIGURATION
// ============================================================================
const CONFIG = {
  CALCULATOR_TIMEOUT: parseInt(process.env.HEIR_CALCULATOR_TIMEOUT || '30000', 10),
  MAX_BUFFER_SIZE: parseInt(process.env.HEIR_MAX_BUFFER_SIZE || String(1024 * 1024), 10),
  LOG_LEVEL: process.env.HEIR_LOG_LEVEL || 'info',
  VERSION: '2.0.0',
  DATA_PATH: process.env.HEIR_DATA_PATH || path.join(__dirname, 'data'),
  SCRIPTS_PATH: process.env.HEIR_SCRIPTS_PATH || path.join(__dirname, 'scripts'),
  // Transport configuration
  TRANSPORT: process.env.MCP_TRANSPORT || 'stdio', // 'stdio' or 'http'
  HTTP_PORT: parseInt(process.env.PORT || process.env.MCP_HTTP_PORT || '3000', 10),
  HTTP_HOST: process.env.MCP_HTTP_HOST || '0.0.0.0'
};

// ============================================================================
// STRUCTURED LOGGING
// ============================================================================
const LOG_LEVELS = { error: 0, warn: 1, info: 2, debug: 3 };
const currentLogLevel = LOG_LEVELS[CONFIG.LOG_LEVEL] ?? LOG_LEVELS.info;

function log(level, message, context = {}) {
  if (LOG_LEVELS[level] > currentLogLevel) return;

  const entry = {
    timestamp: new Date().toISOString(),
    level,
    service: 'heir-mcp',
    version: CONFIG.VERSION,
    message,
    ...context
  };

  // MCP servers must write logs to stderr (stdout is for protocol messages)
  console.error(JSON.stringify(entry));
}

// ============================================================================
// STARTUP METRICS
// ============================================================================
const startTime = Date.now();
let requestCount = 0;
let errorCount = 0;

// ============================================================================
// DATA CACHING
// ============================================================================
let jurisdictionCache = null;
let frameworkCache = null;
let taxRatesCache = null;

function loadAllJurisdictionsOnce() {
  if (jurisdictionCache) return jurisdictionCache;

  const jurisdictionsPath = path.join(CONFIG.DATA_PATH, 'jurisdictions');
  const files = fs.readdirSync(jurisdictionsPath);
  jurisdictionCache = {};

  for (const file of files) {
    if (file.endsWith('.json')) {
      const code = file.replace('.json', '');
      jurisdictionCache[code] = JSON.parse(fs.readFileSync(path.join(jurisdictionsPath, file), 'utf-8'));
    }
  }

  log('info', 'Jurisdiction cache loaded', { count: Object.keys(jurisdictionCache).length });
  return jurisdictionCache;
}

function loadAllFrameworksOnce() {
  if (frameworkCache) return frameworkCache;

  const rulesPath = path.join(CONFIG.DATA_PATH, 'rules');
  const files = fs.readdirSync(rulesPath);
  frameworkCache = {};

  for (const file of files) {
    if (file.endsWith('.json')) {
      const framework = file.replace('.json', '');
      frameworkCache[framework] = JSON.parse(fs.readFileSync(path.join(rulesPath, file), 'utf-8'));
    }
  }

  log('info', 'Framework cache loaded', { count: Object.keys(frameworkCache).length });
  return frameworkCache;
}

function loadTaxRatesOnce() {
  if (taxRatesCache) return taxRatesCache;

  const taxRatesPath = path.join(CONFIG.DATA_PATH, 'tax-rates-detailed.json');
  taxRatesCache = JSON.parse(fs.readFileSync(taxRatesPath, 'utf-8'));

  log('info', 'Tax rates cache loaded');
  return taxRatesCache;
}

// Format uptime in human-readable form
function formatUptime(seconds) {
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;

  const parts = [];
  if (days > 0) parts.push(`${days}d`);
  if (hours > 0) parts.push(`${hours}h`);
  if (minutes > 0) parts.push(`${minutes}m`);
  parts.push(`${secs}s`);

  return parts.join(' ');
}

// Helper function to execute Python calculators
function executePythonCalculator(script, args) {
  const scriptPath = path.join(CONFIG.SCRIPTS_PATH, script);

  if (!fs.existsSync(scriptPath)) {
    log('error', 'Calculator script not found', { script, path: scriptPath });
    throw new Error(`Calculator script not found: ${script}. Expected at: ${scriptPath}`);
  }

  const command = `python3 "${scriptPath}" ${args}`;
  const startMs = Date.now();

  try {
    const result = execSync(command, {
      encoding: 'utf-8',
      timeout: CONFIG.CALCULATOR_TIMEOUT,
      maxBuffer: CONFIG.MAX_BUFFER_SIZE
    });

    const durationMs = Date.now() - startMs;
    log('debug', 'Calculator executed', { script, durationMs });

    try {
      return JSON.parse(result);
    } catch (parseError) {
      log('error', 'Calculator returned invalid JSON', { script, output: result.substring(0, 200) });
      throw new Error(`Calculator returned invalid JSON: ${result.substring(0, 200)}`);
    }
  } catch (error) {
    const durationMs = Date.now() - startMs;
    const stderr = error.stderr ? error.stderr.toString() : '';
    const stdout = error.stdout ? error.stdout.toString() : '';

    if (error.killed) {
      log('error', 'Calculator timeout', { script, timeoutMs: CONFIG.CALCULATOR_TIMEOUT, durationMs });
      throw new Error(`Calculator timed out after ${CONFIG.CALCULATOR_TIMEOUT / 1000} seconds: ${script}`);
    }

    if (stderr) {
      const errorMatch = stderr.match(/(?:Error|Exception):\s*(.+)/i);
      const errorDetail = errorMatch ? errorMatch[1] : stderr.substring(0, 200);
      log('error', 'Calculator error', { script, errorDetail, durationMs });
      throw new Error(`Calculator error in ${script}: ${errorDetail}`);
    }

    if (stdout) {
      log('error', 'Calculator failed', { script, output: stdout.substring(0, 200), durationMs });
      throw new Error(`Calculator failed with output: ${stdout.substring(0, 200)}`);
    }

    log('error', 'Calculator unknown error', { script, message: error.message, durationMs });
    throw new Error(`Calculator error in ${script}: ${error.message}`);
  }
}

// Helper function to load jurisdiction data (uses cache if available)
function loadJurisdictionData(code) {
  const cache = loadAllJurisdictionsOnce();
  if (cache[code]) {
    return cache[code];
  }

  // Fallback to direct file read if not in cache
  const dataPath = path.join(CONFIG.DATA_PATH, 'jurisdictions', `${code}.json`);
  if (fs.existsSync(dataPath)) {
    return JSON.parse(fs.readFileSync(dataPath, 'utf-8'));
  }
  return null;
}

// Helper function to load legal framework rules (uses cache if available)
function loadFrameworkRules(framework) {
  const cache = loadAllFrameworksOnce();
  if (cache[framework]) {
    return cache[framework];
  }

  // Fallback to direct file read if not in cache
  const rulesPath = path.join(CONFIG.DATA_PATH, 'rules', `${framework}.json`);
  if (fs.existsSync(rulesPath)) {
    return JSON.parse(fs.readFileSync(rulesPath, 'utf-8'));
  }
  return null;
}

class HeirMcpServer {
  constructor() {
    this.server = new Server(
      {
        name: 'heir-estate-planning',
        version: '2.0.0',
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

  setupHandlers() {
    // List available tools
    this.server.setRequestHandler(ListToolsRequestSchema, async () => ({
      tools: [
        // Jurisdiction & Framework Tools
        {
          name: 'heir_get_jurisdiction',
          description: 'Get comprehensive jurisdiction data including legal system, inheritance rules, and tax information',
          inputSchema: {
            type: 'object',
            properties: {
              code: { type: 'string', description: 'Jurisdiction code (e.g., "us-ca", "france", "uae")' }
            },
            required: ['code']
          }
        },
        {
          name: 'heir_search_jurisdictions',
          description: 'Search jurisdictions by criteria like legal system, forced heirship, or tax rates',
          inputSchema: {
            type: 'object',
            properties: {
              legalSystem: { type: 'string', enum: ['common', 'civil', 'islamic', 'mixed'] },
              hasForcedHeirship: { type: 'boolean' },
              maxTaxRate: { type: 'number' },
              region: { type: 'string' }
            }
          }
        },
        {
          name: 'heir_compare_frameworks',
          description: 'Compare multiple legal frameworks side by side',
          inputSchema: {
            type: 'object',
            properties: {
              frameworks: {
                type: 'array',
                items: { type: 'string' },
                description: 'List of frameworks to compare'
              }
            },
            required: ['frameworks']
          }
        },

        // Calculator Tools
        {
          name: 'heir_calculate_islamic',
          description: 'Calculate Islamic (Faraid) inheritance shares with support for all madhabs',
          inputSchema: {
            type: 'object',
            properties: {
              madhab: { type: 'string', enum: ['hanafi', 'shafii', 'maliki', 'hanbali', 'jafari'] },
              husband: { type: 'integer', minimum: 0, maximum: 1 },
              wives: { type: 'integer', minimum: 0, maximum: 4 },
              sons: { type: 'integer', minimum: 0 },
              daughters: { type: 'integer', minimum: 0 },
              father: { type: 'integer', minimum: 0, maximum: 1 },
              mother: { type: 'integer', minimum: 0, maximum: 1 },
              paternalGrandfather: { type: 'integer', minimum: 0, maximum: 1 },
              paternalGrandmother: { type: 'integer', minimum: 0, maximum: 1 },
              maternalGrandmother: { type: 'integer', minimum: 0, maximum: 1 },
              fullBrothers: { type: 'integer', minimum: 0 },
              fullSisters: { type: 'integer', minimum: 0 },
              paternalBrothers: { type: 'integer', minimum: 0 },
              paternalSisters: { type: 'integer', minimum: 0 },
              maternalBrothers: { type: 'integer', minimum: 0 },
              maternalSisters: { type: 'integer', minimum: 0 },
              wasiyyah: { type: 'number', minimum: 0, maximum: 33.33 }
            },
            required: ['madhab']
          }
        },
        {
          name: 'heir_calculate_common_law',
          description: 'Calculate Common Law distribution (per stirpes or per capita)',
          inputSchema: {
            type: 'object',
            properties: {
              method: { type: 'string', enum: ['per_stirpes', 'per_capita', 'per_capita_at_each_generation'] },
              spouseAlive: { type: 'boolean' },
              children: { type: 'integer', minimum: 0 },
              deceasedChildrenWithIssue: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    childName: { type: 'string' },
                    grandchildren: { type: 'integer' }
                  }
                }
              },
              parents: { type: 'integer', minimum: 0, maximum: 2 },
              siblings: { type: 'integer', minimum: 0 }
            },
            required: ['method']
          }
        },
        {
          name: 'heir_calculate_forced_heirship',
          description: 'Calculate forced heirship shares for Civil Law jurisdictions',
          inputSchema: {
            type: 'object',
            properties: {
              system: { type: 'string', enum: ['french', 'german', 'spanish', 'italian', 'brazilian'] },
              children: { type: 'integer', minimum: 0 },
              spouseAlive: { type: 'boolean' },
              parents: { type: 'integer', minimum: 0, maximum: 2 }
            },
            required: ['system']
          }
        },
        {
          name: 'heir_calculate_estate_tax',
          description: 'Calculate federal estate tax (US) with 2026 sunset provisions',
          inputSchema: {
            type: 'object',
            properties: {
              grossEstate: { type: 'number', minimum: 0 },
              maritalDeduction: { type: 'number', minimum: 0 },
              charitableDeduction: { type: 'number', minimum: 0 },
              debts: { type: 'number', minimum: 0 },
              priorGifts: { type: 'number', minimum: 0 },
              year: { type: 'integer', minimum: 2024, maximum: 2030 },
              usePortedExemption: { type: 'boolean' }
            },
            required: ['grossEstate']
          }
        },
        {
          name: 'heir_calculate_multi_religion',
          description: 'Calculate distribution for beneficiaries of different religions',
          inputSchema: {
            type: 'object',
            properties: {
              beneficiaries: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    name: { type: 'string' },
                    relationship: { type: 'string' },
                    religion: { type: 'string' }
                  }
                }
              },
              ownerReligion: { type: 'string' },
              jurisdiction: { type: 'string' }
            },
            required: ['beneficiaries']
          }
        },

        // Contract Generation Tools
        {
          name: 'heir_generate_contract',
          description: 'Generate smart contract code for inheritance vault',
          inputSchema: {
            type: 'object',
            properties: {
              framework: { type: 'string' },
              chain: { type: 'string', enum: ['ethereum', 'polygon', 'arbitrum', 'optimism', 'base', 'solana', 'ton'] },
              owner: { type: 'string' },
              beneficiaries: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    name: { type: 'string' },
                    address: { type: 'string' },
                    percentage: { type: 'number' },
                    relationship: { type: 'string' }
                  }
                }
              },
              deadManSwitch: {
                type: 'object',
                properties: {
                  enabled: { type: 'boolean' },
                  checkInInterval: { type: 'integer' },
                  gracePeriod: { type: 'integer' }
                }
              },
              deathVerification: {
                type: 'object',
                properties: {
                  method: { type: 'string', enum: ['oracle', 'multisig', 'hybrid'] },
                  threshold: { type: 'integer' }
                }
              }
            },
            required: ['framework', 'chain', 'beneficiaries']
          }
        },
        {
          name: 'heir_estimate_gas',
          description: 'Estimate gas costs for contract deployment',
          inputSchema: {
            type: 'object',
            properties: {
              chain: { type: 'string' },
              contractType: { type: 'string', enum: ['inheritance_vault', 'dynasty_trust', 'waqf', 'business_succession'] },
              beneficiaryCount: { type: 'integer' },
              assetCount: { type: 'integer' }
            },
            required: ['chain', 'contractType']
          }
        },

        // Estate Planning Tools
        {
          name: 'heir_validate_plan',
          description: 'Validate an estate plan for completeness and compliance',
          inputSchema: {
            type: 'object',
            properties: {
              jurisdiction: { type: 'string' },
              framework: { type: 'string' },
              beneficiaries: { type: 'array' },
              assets: { type: 'array' },
              testatorAge: { type: 'integer' },
              hasWill: { type: 'boolean' }
            },
            required: ['jurisdiction', 'beneficiaries']
          }
        },
        {
          name: 'heir_suggest_optimizations',
          description: 'Suggest tax and legal optimizations for estate plan',
          inputSchema: {
            type: 'object',
            properties: {
              jurisdiction: { type: 'string' },
              estateValue: { type: 'number' },
              beneficiaries: { type: 'array' },
              currentStructure: { type: 'string' }
            },
            required: ['jurisdiction', 'estateValue']
          }
        },
        {
          name: 'heir_estate_interview',
          description: 'Conduct AI-powered estate planning interview',
          inputSchema: {
            type: 'object',
            properties: {
              stage: { type: 'string', enum: ['initial', 'family', 'assets', 'wishes', 'review'] },
              previousAnswers: { type: 'object' },
              question: { type: 'string' }
            },
            required: ['stage']
          }
        },

        // Document Generation Tools
        {
          name: 'heir_generate_will',
          description: 'Generate will parameters for legal document creation',
          inputSchema: {
            type: 'object',
            properties: {
              jurisdiction: { type: 'string' },
              testator: { type: 'object' },
              executor: { type: 'object' },
              beneficiaries: { type: 'array' },
              specificBequests: { type: 'array' },
              guardians: { type: 'object' }
            },
            required: ['jurisdiction', 'testator', 'beneficiaries']
          }
        },
        {
          name: 'heir_generate_trust',
          description: 'Generate trust structure and parameters',
          inputSchema: {
            type: 'object',
            properties: {
              trustType: { type: 'string', enum: ['revocable', 'irrevocable', 'dynasty', 'charitable', 'special_needs'] },
              jurisdiction: { type: 'string' },
              grantor: { type: 'object' },
              trustee: { type: 'object' },
              beneficiaries: { type: 'array' },
              terms: { type: 'object' }
            },
            required: ['trustType', 'jurisdiction']
          }
        },

        // Analysis Tools
        {
          name: 'heir_analyze_conflicts',
          description: 'Analyze potential conflicts in cross-border estates',
          inputSchema: {
            type: 'object',
            properties: {
              jurisdictions: { type: 'array', items: { type: 'string' } },
              assetLocations: { type: 'array' },
              beneficiaryLocations: { type: 'array' },
              testatorNationality: { type: 'string' },
              testatorResidence: { type: 'string' }
            },
            required: ['jurisdictions']
          }
        },
        {
          name: 'heir_risk_assessment',
          description: 'Assess risks in estate plan',
          inputSchema: {
            type: 'object',
            properties: {
              planDetails: { type: 'object' },
              jurisdiction: { type: 'string' },
              estateValue: { type: 'number' },
              complexity: { type: 'string', enum: ['simple', 'moderate', 'complex'] }
            },
            required: ['planDetails']
          }
        },

        // Operations Tools
        {
          name: 'heir_health',
          description: 'Check server health status, uptime, and metrics',
          inputSchema: {
            type: 'object',
            properties: {
              includeMetrics: { type: 'boolean', description: 'Include detailed metrics' }
            }
          }
        }
      ]
    }));

    // List available resources
    this.server.setRequestHandler(ListResourcesRequestSchema, async () => ({
      resources: [
        {
          uri: 'heir://jurisdictions',
          name: 'Jurisdiction Database',
          description: 'Complete database of 255 jurisdictions with inheritance rules',
          mimeType: 'application/json'
        },
        {
          uri: 'heir://frameworks',
          name: 'Legal Frameworks',
          description: 'All 11 legal framework rule sets',
          mimeType: 'application/json'
        },
        {
          uri: 'heir://examples',
          name: 'Example Estate Plans',
          description: 'Pre-built example estate plans for common scenarios',
          mimeType: 'application/json'
        },
        {
          uri: 'heir://tax-rates',
          name: 'Global Tax Rates',
          description: 'Estate and inheritance tax rates for all jurisdictions',
          mimeType: 'application/json'
        }
      ]
    }));

    // Read resources
    this.server.setRequestHandler(ReadResourceRequestSchema, async (request) => {
      const { uri } = request.params;
      
      switch (uri) {
        case 'heir://jurisdictions':
          return {
            contents: [{
              uri,
              mimeType: 'application/json',
              text: JSON.stringify(this.loadAllJurisdictions(), null, 2)
            }]
          };
        
        case 'heir://frameworks':
          return {
            contents: [{
              uri,
              mimeType: 'application/json',
              text: JSON.stringify(this.loadAllFrameworks(), null, 2)
            }]
          };
        
        case 'heir://examples':
          return {
            contents: [{
              uri,
              mimeType: 'application/json',
              text: JSON.stringify(this.loadExamples(), null, 2)
            }]
          };
        
        case 'heir://tax-rates':
          const taxRates = JSON.parse(
            fs.readFileSync(path.join(__dirname, 'data/tax-rates-detailed.json'), 'utf-8')
          );
          return {
            contents: [{
              uri,
              mimeType: 'application/json',
              text: JSON.stringify(taxRates, null, 2)
            }]
          };
        
        default:
          throw new Error(`Resource not found: ${uri}`);
      }
    });

    // Handle tool calls
    this.server.setRequestHandler(CallToolRequestSchema, async (request) => {
      const { name, arguments: args } = request.params;
      requestCount++;
      const requestStart = Date.now();
      log('debug', 'Tool called', { tool: name, requestCount });

      try {
        switch (name) {
          // Jurisdiction Tools
          case 'heir_get_jurisdiction':
            return { content: [{ type: 'text', text: JSON.stringify(this.getJurisdiction(args), null, 2) }] };
          
          case 'heir_search_jurisdictions':
            return { content: [{ type: 'text', text: JSON.stringify(this.searchJurisdictions(args), null, 2) }] };
          
          case 'heir_compare_frameworks':
            return { content: [{ type: 'text', text: JSON.stringify(this.compareFrameworks(args), null, 2) }] };

          // Calculator Tools
          case 'heir_calculate_islamic':
            return { content: [{ type: 'text', text: JSON.stringify(this.calculateIslamic(args), null, 2) }] };
          
          case 'heir_calculate_common_law':
            return { content: [{ type: 'text', text: JSON.stringify(this.calculateCommonLaw(args), null, 2) }] };
          
          case 'heir_calculate_forced_heirship':
            return { content: [{ type: 'text', text: JSON.stringify(this.calculateForcedHeirship(args), null, 2) }] };
          
          case 'heir_calculate_estate_tax':
            return { content: [{ type: 'text', text: JSON.stringify(this.calculateEstateTax(args), null, 2) }] };
          
          case 'heir_calculate_multi_religion':
            return { content: [{ type: 'text', text: JSON.stringify(this.calculateMultiReligion(args), null, 2) }] };

          // Contract Generation Tools
          case 'heir_generate_contract':
            return { content: [{ type: 'text', text: JSON.stringify(await this.generateContract(args), null, 2) }] };
          
          case 'heir_estimate_gas':
            return { content: [{ type: 'text', text: JSON.stringify(this.estimateGas(args), null, 2) }] };

          // Estate Planning Tools
          case 'heir_validate_plan':
            return { content: [{ type: 'text', text: JSON.stringify(this.validatePlan(args), null, 2) }] };
          
          case 'heir_suggest_optimizations':
            return { content: [{ type: 'text', text: JSON.stringify(this.suggestOptimizations(args), null, 2) }] };
          
          case 'heir_estate_interview':
            return { content: [{ type: 'text', text: JSON.stringify(this.estateInterview(args), null, 2) }] };

          // Document Generation Tools
          case 'heir_generate_will':
            return { content: [{ type: 'text', text: JSON.stringify(this.generateWill(args), null, 2) }] };
          
          case 'heir_generate_trust':
            return { content: [{ type: 'text', text: JSON.stringify(this.generateTrust(args), null, 2) }] };

          // Analysis Tools
          case 'heir_analyze_conflicts':
            return { content: [{ type: 'text', text: JSON.stringify(this.analyzeConflicts(args), null, 2) }] };
          
          case 'heir_risk_assessment':
            return { content: [{ type: 'text', text: JSON.stringify(this.riskAssessment(args), null, 2) }] };

          // Operations Tools
          case 'heir_health':
            return { content: [{ type: 'text', text: JSON.stringify(this.healthCheck(args), null, 2) }] };

          default:
            errorCount++;
            log('warn', 'Unknown tool called', { tool: name });
            throw new Error(`Unknown tool: ${name}`);
        }
      } catch (error) {
        errorCount++;
        log('error', 'Tool execution failed', { tool: name, error: error.message });
        return {
          content: [{
            type: 'text',
            text: JSON.stringify({
              error: error.message,
              errorCode: 'TOOL_EXECUTION_ERROR',
              tool: name
            }, null, 2)
          }]
        };
      }
    });
  }

  // Tool implementations

  // Health check for operations monitoring
  healthCheck(args) {
    const { includeMetrics = true } = args || {};
    const uptimeMs = Date.now() - startTime;
    const uptimeSeconds = Math.floor(uptimeMs / 1000);

    const response = {
      status: 'healthy',
      version: CONFIG.VERSION,
      uptime: {
        seconds: uptimeSeconds,
        formatted: formatUptime(uptimeSeconds)
      },
      timestamp: new Date().toISOString()
    };

    if (includeMetrics) {
      response.metrics = {
        requestCount,
        errorCount,
        errorRate: requestCount > 0 ? (errorCount / requestCount * 100).toFixed(2) + '%' : '0%',
        cacheStatus: {
          jurisdictions: jurisdictionCache ? Object.keys(jurisdictionCache).length : 0,
          frameworks: frameworkCache ? Object.keys(frameworkCache).length : 0,
          taxRates: taxRatesCache ? 'loaded' : 'not loaded'
        }
      };
      response.config = {
        calculatorTimeout: CONFIG.CALCULATOR_TIMEOUT,
        maxBufferSize: CONFIG.MAX_BUFFER_SIZE,
        logLevel: CONFIG.LOG_LEVEL
      };
    }

    log('info', 'Health check', { status: response.status, uptime: uptimeSeconds });
    return response;
  }

  getJurisdiction(args) {
    const { code } = args;
    const data = loadJurisdictionData(code);
    if (!data) {
      throw new Error(`Jurisdiction not found: ${code}`);
    }
    return data;
  }

  searchJurisdictions(args) {
    // Use cache instead of reading files each time
    const allJurisdictions = loadAllJurisdictionsOnce();
    const results = [];

    for (const [code, data] of Object.entries(allJurisdictions)) {
      let matches = true;
      if (args.legalSystem && data.legalSystem !== args.legalSystem) matches = false;
      if (args.hasForcedHeirship !== undefined && data.forcedHeirship?.applies !== args.hasForcedHeirship) matches = false;
      if (args.maxTaxRate && data.estateTax?.maxRate > args.maxTaxRate) matches = false;
      if (args.region && data.region !== args.region) matches = false;

      if (matches) {
        results.push({
          code: data.code || code,
          name: data.name,
          legalSystem: data.legalSystem,
          forcedHeirship: data.forcedHeirship?.applies,
          maxTaxRate: data.estateTax?.maxRate
        });
      }
    }

    return { results, count: results.length };
  }

  compareFrameworks(args) {
    const { frameworks } = args;
    const comparison = {};

    for (const framework of frameworks) {
      const rules = loadFrameworkRules(framework);
      if (rules) {
        comparison[framework] = {
          name: rules.name,
          description: rules.description,
          keyFeatures: rules.keyFeatures,
          distributionMethod: rules.distributionMethod,
          forcedHeirship: rules.forcedHeirship,
          spouseRights: rules.spouseRights
        };
      }
    }

    return comparison;
  }

  calculateIslamic(args) {
    // Build command arguments for Python calculator
    const cmdArgs = Object.entries(args)
      .filter(([key, value]) => value !== undefined && value !== null)
      .map(([key, value]) => `--${key.toLowerCase()} ${value}`)
      .join(' ');
    
    return executePythonCalculator('islamic-faraid.py', cmdArgs);
  }

  calculateCommonLaw(args) {
    const cmdArgs = Object.entries(args)
      .filter(([key, value]) => value !== undefined && value !== null)
      .map(([key, value]) => {
        if (key === 'spouseAlive') return `--spouse-alive ${value}`;
        if (key === 'deceasedChildrenWithIssue') return ''; // Handle complex structure separately
        return `--${key.toLowerCase()} ${value}`;
      })
      .filter(arg => arg !== '')
      .join(' ');
    
    return executePythonCalculator('common-law-distribution.py', cmdArgs);
  }

  calculateForcedHeirship(args) {
    const cmdArgs = Object.entries(args)
      .filter(([key, value]) => value !== undefined && value !== null)
      .map(([key, value]) => {
        if (key === 'spouseAlive') return `--spouse-alive ${value}`;
        return `--${key.toLowerCase()} ${value}`;
      })
      .join(' ');
    
    return executePythonCalculator('forced-heirship.py', cmdArgs);
  }

  calculateEstateTax(args) {
    const cmdArgs = Object.entries(args)
      .filter(([key, value]) => value !== undefined && value !== null)
      .map(([key, value]) => `--${key.replace(/([A-Z])/g, '-$1').toLowerCase()} ${value}`)
      .join(' ');
    
    return executePythonCalculator('estate-tax-federal.py', cmdArgs);
  }

  calculateMultiReligion(args) {
    const { beneficiaries, ownerReligion, jurisdiction } = args;
    const template = {
      type: 'multiReligion',
      religions: [...new Set(beneficiaries.map(b => b.religion))],
      ownerReligion
    };
    
    return calculateMultiReligionDistribution(beneficiaries, template, jurisdiction);
  }

  async generateContract(args) {
    const { framework, chain, owner, beneficiaries, deadManSwitch, deathVerification } = args;

    // Input validation
    const validationErrors = [];

    // Validate chain is supported
    const supportedChains = ['ethereum', 'polygon', 'arbitrum', 'optimism', 'base', 'solana'];
    if (!supportedChains.includes(chain)) {
      return {
        success: false,
        error: `Unsupported chain: ${chain}. Supported chains: ${supportedChains.join(', ')}`,
        contractCode: null,
        warnings: [`Chain '${chain}' is not currently supported for contract generation`],
        analysis: { framework, chain, beneficiaryCount: beneficiaries?.length || 0 }
      };
    }

    // Validate beneficiaries
    if (!beneficiaries || beneficiaries.length === 0) {
      validationErrors.push('At least one beneficiary is required');
    } else {
      // Check for null/empty addresses
      const invalidAddresses = beneficiaries.filter((b, i) => !b.address || b.address.trim() === '');
      if (invalidAddresses.length > 0) {
        validationErrors.push(`${invalidAddresses.length} beneficiary(ies) have missing addresses`);
      }

      // Validate percentages sum to 100
      const totalPercentage = beneficiaries.reduce((sum, b) => sum + (b.percentage || 0), 0);
      if (Math.abs(totalPercentage - 100) > 0.01) {
        validationErrors.push(`Beneficiary percentages sum to ${totalPercentage}%, must equal 100%`);
      }
    }

    if (validationErrors.length > 0) {
      return {
        success: false,
        error: 'Input validation failed',
        validationErrors,
        contractCode: null,
        warnings: validationErrors,
        analysis: { framework, chain, beneficiaryCount: beneficiaries?.length || 0 }
      };
    }

    // Map MCP args to generator input format
    const input = {
      blockchain: chain,
      ownerAddress: owner || '0x0000000000000000000000000000000000000000',
      beneficiaries: beneficiaries.map(b => ({
        name: b.name || 'Beneficiary',
        address: b.address,
        percentage: b.percentage,
        relationship: b.relationship || 'beneficiary'
      })),
      inheritanceTemplate: {
        type: framework || 'common-law',
        params: {}
      },
      deadMansSwitch: deadManSwitch?.enabled ? {
        lockupPeriod: (deadManSwitch.checkInInterval || 365) * 86400, // days to seconds
        gracePeriod: (deadManSwitch.gracePeriod || 30) * 86400
      } : {
        lockupPeriod: 365 * 86400, // 1 year default
        gracePeriod: 30 * 86400   // 30 days default
      },
      useOracle: deathVerification?.method === 'oracle',
      ownership: deathVerification?.method === 'multisig' ? {
        mode: 'multisig',
        threshold: deathVerification.threshold || 2,
        signers: [] // Would need to be provided
      } : { mode: 'single' }
    };

    try {
      // Call appropriate generator based on chain
      let result;
      if (chain === 'solana') {
        result = generateSolanaContract(input);
      } else {
        // EVM chains: ethereum, polygon, arbitrum, optimism, base
        result = generateSolidityContract(input);
      }

      return {
        success: true,
        contractCode: result.code,
        deploymentCost: this.estimateGas({
          chain,
          contractType: 'inheritance_vault',
          beneficiaryCount: beneficiaries.length
        }),
        warnings: result.securityReport?.warnings || [],
        analysis: {
          framework,
          chain,
          beneficiaryCount: beneficiaries.length,
          totalPercentage: beneficiaries.reduce((sum, b) => sum + b.percentage, 0),
          securityReport: result.securityReport,
          contractHash: result.contractHash
        }
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
        contractCode: null,
        warnings: [`Contract generation failed: ${error.message}`],
        analysis: {
          framework,
          chain,
          beneficiaryCount: beneficiaries.length
        }
      };
    }
  }

  estimateGas(args) {
    const { chain, contractType, beneficiaryCount = 1, assetCount = 1 } = args;
    
    // Base gas estimates per chain
    const gasEstimates = {
      ethereum: { base: 500000, perBeneficiary: 50000, perAsset: 20000, gasPrice: 30 },
      polygon: { base: 300000, perBeneficiary: 30000, perAsset: 10000, gasPrice: 0.1 },
      arbitrum: { base: 350000, perBeneficiary: 35000, perAsset: 15000, gasPrice: 0.5 },
      optimism: { base: 350000, perBeneficiary: 35000, perAsset: 15000, gasPrice: 0.5 },
      base: { base: 320000, perBeneficiary: 32000, perAsset: 12000, gasPrice: 0.2 },
      solana: { base: 5000, perBeneficiary: 500, perAsset: 200, gasPrice: 0.001 }
    };
    
    const estimate = gasEstimates[chain] || gasEstimates.ethereum;
    const totalGas = estimate.base + (beneficiaryCount * estimate.perBeneficiary) + (assetCount * estimate.perAsset);
    const costInGwei = totalGas * estimate.gasPrice;
    const costInUSD = (costInGwei * 0.0001).toFixed(2); // Rough conversion
    
    return {
      chain,
      contractType,
      estimatedGas: totalGas,
      gasPrice: `${estimate.gasPrice} Gwei`,
      estimatedCost: `$${costInUSD}`,
      breakdown: {
        baseCost: estimate.base,
        beneficiaryCost: beneficiaryCount * estimate.perBeneficiary,
        assetCost: assetCount * estimate.perAsset
      }
    };
  }

  validatePlan(args) {
    const { jurisdiction, framework, beneficiaries, assets, testatorAge, hasWill } = args;
    const errors = [];
    const warnings = [];
    const suggestions = [];

    // Validate beneficiary percentages
    if (beneficiaries && beneficiaries.length > 0) {
      const totalPercentage = beneficiaries.reduce((sum, b) => sum + (b.percentage || 0), 0);
      if (Math.abs(totalPercentage - 100) > 0.01) {
        errors.push(`Beneficiary percentages sum to ${totalPercentage}%, must equal 100%`);
      }
    }

    // Check jurisdiction requirements
    const jurisdictionData = loadJurisdictionData(jurisdiction);
    if (jurisdictionData) {
      if (jurisdictionData.forcedHeirship?.applies) {
        warnings.push(`${jurisdiction} has forced heirship rules that may limit testamentary freedom`);
      }
      if (jurisdictionData.willFormalities?.witnesses > 0 && !hasWill) {
        warnings.push(`${jurisdiction} requires ${jurisdictionData.willFormalities.witnesses} witnesses for valid will`);
      }
    }

    // Age-based suggestions
    if (testatorAge && testatorAge < 18) {
      errors.push('Testator must be 18 or older in most jurisdictions');
    } else if (testatorAge && testatorAge > 75) {
      suggestions.push('Consider including medical capacity documentation');
    }

    return {
      valid: errors.length === 0,
      errors,
      warnings,
      suggestions,
      compliance: {
        jurisdiction: jurisdictionData ? 'verified' : 'unknown',
        framework: framework ? 'selected' : 'missing'
      }
    };
  }

  suggestOptimizations(args) {
    const { jurisdiction, estateValue, beneficiaries, currentStructure } = args;
    const suggestions = [];

    // Calculate current tax liability using real calculator
    let currentTaxResult;
    try {
      currentTaxResult = this.calculateEstateTax({ grossEstate: estateValue });
    } catch (e) {
      // Fallback calculation if Python script fails
      const exemption = 13610000; // 2024 exemption
      const taxableAmount = Math.max(0, estateValue - exemption);
      currentTaxResult = {
        taxDue: Math.round(taxableAmount * 0.40),
        exemptionUsed: exemption,
        taxableEstate: taxableAmount
      };
    }

    const currentTaxLiability = currentTaxResult.taxDue || currentTaxResult.tax_due || 0;

    // Dynasty Trust optimization - removes assets from estate across generations
    if (estateValue > 13610000) {
      // Calculate savings: GST exemption can shelter $13.61M from generation-skipping tax
      const gstExemption = 13610000;
      const shelterableAmount = Math.min(estateValue - gstExemption, gstExemption);
      const dynastySavings = Math.round(shelterableAmount * 0.40); // 40% estate tax avoided

      suggestions.push({
        type: 'tax',
        priority: 'high',
        suggestion: 'Consider establishing a Dynasty Trust to minimize estate tax across generations',
        potentialSavings: dynastySavings,
        potentialSavingsFormatted: `$${dynastySavings.toLocaleString()}`,
        calculation: {
          method: 'GST exemption utilization',
          shelterableAmount,
          taxRate: 0.40
        }
      });
    }

    // Annual gifting strategy - $18,000 per recipient per year
    if (estateValue > 5000000) {
      const beneficiaryCount = beneficiaries?.length || 2;
      const annualExclusion = 18000;
      const yearsOfGifting = 10; // Assume 10-year planning horizon
      const totalGiftable = annualExclusion * beneficiaryCount * yearsOfGifting;
      const giftingSavings = Math.round(Math.min(totalGiftable, estateValue * 0.1) * 0.40);

      suggestions.push({
        type: 'tax',
        priority: 'medium',
        suggestion: `Implement annual gifting strategy using $${annualExclusion.toLocaleString()} annual exclusion`,
        potentialSavings: giftingSavings,
        potentialSavingsFormatted: `$${giftingSavings.toLocaleString()}`,
        calculation: {
          method: 'Annual exclusion gifting',
          annualExclusion,
          beneficiaryCount,
          yearsAssumed: yearsOfGifting,
          totalGiftable
        }
      });
    }

    // Structure optimizations - probate avoidance
    if (!currentStructure || currentStructure === 'simple_will') {
      // Probate costs typically 3-7% of estate value
      const probateCostRate = 0.05; // 5% average
      const probateSavings = Math.round(estateValue * probateCostRate);

      suggestions.push({
        type: 'structure',
        priority: 'medium',
        suggestion: 'Consider a revocable living trust to avoid probate',
        potentialSavings: probateSavings,
        potentialSavingsFormatted: `$${probateSavings.toLocaleString()}`,
        benefits: ['Privacy', 'Faster distribution', 'Avoid ancillary probate'],
        calculation: {
          method: 'Probate cost avoidance',
          estimatedProbateRate: probateCostRate
        }
      });
    }

    // Charitable giving - CRT provides income tax deduction + estate tax reduction
    if (estateValue > 10000000) {
      // Assume 20% charitable allocation
      const charitableAmount = estateValue * 0.20;
      const incomeTaxDeduction = Math.round(charitableAmount * 0.30); // ~30% present value
      const estateTaxSavings = Math.round(charitableAmount * 0.40);
      const totalCharitableSavings = incomeTaxDeduction + estateTaxSavings;

      suggestions.push({
        type: 'charitable',
        priority: 'low',
        suggestion: 'Establish a Charitable Remainder Trust for tax benefits',
        potentialSavings: totalCharitableSavings,
        potentialSavingsFormatted: `$${totalCharitableSavings.toLocaleString()}`,
        benefits: ['Income tax deduction', 'Estate tax reduction', 'Lifetime income'],
        calculation: {
          method: 'CRT tax benefits',
          charitableAmount,
          incomeTaxDeduction,
          estateTaxSavings
        }
      });
    }

    // Calculate total estimated savings
    const totalEstimatedSavings = suggestions.reduce((sum, s) => sum + (s.potentialSavings || 0), 0);

    return {
      currentTaxLiability,
      currentTaxLiabilityFormatted: `$${currentTaxLiability.toLocaleString()}`,
      suggestions,
      estimatedTotalSavings: totalEstimatedSavings,
      estimatedTotalSavingsFormatted: `$${totalEstimatedSavings.toLocaleString()}`,
      projectedTaxAfterOptimizations: Math.max(0, currentTaxLiability - totalEstimatedSavings),
      jurisdiction,
      estateValue,
      estateValueFormatted: `$${estateValue.toLocaleString()}`
    };
  }

  estateInterview(args) {
    const { stage, previousAnswers = {}, question } = args;

    // Base interview structure with conditional questions
    const baseInterviews = {
      initial: {
        questions: [
          { id: 'goal', text: 'What is your primary goal for estate planning?', type: 'select', options: ['Wealth transfer', 'Tax minimization', 'Asset protection', 'Business succession', 'Charitable giving'] },
          { id: 'international', text: 'Do you have international assets or beneficiaries?', type: 'boolean' },
          { id: 'netWorth', text: 'What is your approximate net worth?', type: 'range', options: ['Under $1M', '$1M-$5M', '$5M-$10M', '$10M-$50M', 'Over $50M'] },
          { id: 'minorChildren', text: 'Do you have minor children?', type: 'boolean' }
        ],
        nextStage: 'family'
      },
      family: {
        questions: [
          { id: 'maritalStatus', text: 'What is your marital status?', type: 'select', options: ['Single', 'Married', 'Divorced', 'Widowed', 'Domestic Partnership'] },
          { id: 'childrenCount', text: 'How many children do you have?', type: 'number' },
          { id: 'specialNeeds', text: 'Are any beneficiaries special needs individuals?', type: 'boolean' },
          { id: 'charitable', text: 'Do you want to include charitable gifts?', type: 'boolean' }
        ],
        nextStage: 'assets'
      },
      assets: {
        questions: [
          { id: 'assetTypes', text: 'What types of assets do you own?', type: 'multiselect', options: ['Real estate', 'Stocks/Bonds', 'Retirement accounts', 'Life insurance', 'Business interests', 'Cryptocurrency', 'Collectibles', 'Cash/Savings'] },
          { id: 'ownsBusiness', text: 'Do you own a business?', type: 'boolean' },
          { id: 'hasDigitalAssets', text: 'Do you have cryptocurrency or digital assets?', type: 'boolean' },
          { id: 'multiStateProperty', text: 'Do you have real estate in multiple states/countries?', type: 'boolean' }
        ],
        nextStage: 'wishes'
      },
      wishes: {
        questions: [
          { id: 'executor', text: 'Who should manage your estate?', type: 'text' },
          { id: 'distributionWishes', text: 'Any specific distribution wishes?', type: 'text' },
          { id: 'distributionTiming', text: 'Preference for immediate vs staged distribution?', type: 'select', options: ['Immediate', 'Staged over time', 'Age-based milestones', 'Discretionary by trustee'] },
          { id: 'guardians', text: 'Guardian preferences for minor children?', type: 'text', conditional: 'minorChildren' }
        ],
        nextStage: 'review'
      },
      review: {
        summary: true,
        recommendations: true
      }
    };

    // Get current stage config
    const currentInterview = baseInterviews[stage];

    if (!currentInterview) {
      return { error: `Invalid stage: ${stage}`, validStages: Object.keys(baseInterviews) };
    }

    // Handle review stage - generate comprehensive analysis
    if (currentInterview.summary) {
      const analysis = this.analyzeInterviewAnswers(previousAnswers);
      return {
        stage: 'complete',
        summary: previousAnswers,
        analysis,
        recommendations: this.generateRecommendations(previousAnswers),
        suggestedFramework: analysis.suggestedFramework,
        suggestedStructures: analysis.suggestedStructures,
        riskFactors: analysis.riskFactors,
        nextSteps: analysis.nextSteps
      };
    }

    // Filter questions based on previous answers (conditional logic)
    const filteredQuestions = currentInterview.questions.filter(q => {
      if (!q.conditional) return true;
      return previousAnswers[q.conditional] === true;
    });

    // Add adaptive follow-up questions based on previous answers
    const adaptiveQuestions = this.getAdaptiveQuestions(stage, previousAnswers);

    return {
      stage,
      questions: filteredQuestions,
      adaptiveQuestions,
      nextStage: currentInterview.nextStage,
      progress: (Object.keys(baseInterviews).indexOf(stage) + 1) / Object.keys(baseInterviews).length,
      answeredSoFar: Object.keys(previousAnswers).length,
      context: this.getStageContext(stage, previousAnswers)
    };
  }

  // Generate adaptive follow-up questions based on answers
  getAdaptiveQuestions(stage, answers) {
    const adaptive = [];

    if (stage === 'family' && answers.international) {
      adaptive.push({
        id: 'internationalJurisdictions',
        text: 'Which countries are involved in your estate?',
        type: 'multiselect',
        reason: 'International assets require cross-border planning'
      });
    }

    if (stage === 'assets' && answers.netWorth === 'Over $50M') {
      adaptive.push({
        id: 'dynastyInterest',
        text: 'Are you interested in multi-generational wealth transfer (dynasty trust)?',
        type: 'boolean',
        reason: 'High net worth estates benefit from generation-skipping strategies'
      });
    }

    if (stage === 'assets' && answers.ownsBusiness) {
      adaptive.push({
        id: 'businessSuccessionPlan',
        text: 'Do you have a business succession plan in place?',
        type: 'boolean',
        reason: 'Business interests require specialized succession planning'
      });
    }

    if (stage === 'wishes' && answers.specialNeeds) {
      adaptive.push({
        id: 'specialNeedsTrust',
        text: 'Would you like to establish a Special Needs Trust to preserve government benefits?',
        type: 'boolean',
        reason: 'Special needs beneficiaries require protected trusts'
      });
    }

    return adaptive;
  }

  // Provide context for each stage
  getStageContext(stage, answers) {
    const contexts = {
      initial: 'We\'ll start by understanding your goals and situation.',
      family: 'Now let\'s learn about your family structure to ensure proper beneficiary planning.',
      assets: 'Understanding your assets helps us recommend the right structures.',
      wishes: 'Finally, let\'s capture your specific wishes for distribution.'
    };
    return contexts[stage] || '';
  }

  // Analyze all answers to provide comprehensive recommendations
  analyzeInterviewAnswers(answers) {
    const analysis = {
      complexity: 'simple',
      suggestedFramework: 'common-law',
      suggestedStructures: [],
      riskFactors: [],
      nextSteps: []
    };

    // Determine complexity
    let complexityScore = 0;
    if (answers.international) complexityScore += 2;
    if (answers.ownsBusiness) complexityScore += 2;
    if (answers.specialNeeds) complexityScore += 1;
    if (answers.multiStateProperty) complexityScore += 1;
    if (['$10M-$50M', 'Over $50M'].includes(answers.netWorth)) complexityScore += 2;

    if (complexityScore >= 4) analysis.complexity = 'complex';
    else if (complexityScore >= 2) analysis.complexity = 'moderate';

    // Suggest structures based on answers
    if (['$5M-$10M', '$10M-$50M', 'Over $50M'].includes(answers.netWorth)) {
      analysis.suggestedStructures.push('Revocable Living Trust');
      analysis.nextSteps.push('Consult with estate planning attorney');
    }

    if (answers.netWorth === 'Over $50M' || answers.dynastyInterest) {
      analysis.suggestedStructures.push('Dynasty Trust');
      analysis.suggestedStructures.push('Family Limited Partnership');
    }

    if (answers.charitable) {
      analysis.suggestedStructures.push('Charitable Remainder Trust');
      analysis.suggestedStructures.push('Donor Advised Fund');
    }

    if (answers.specialNeeds) {
      analysis.suggestedStructures.push('Special Needs Trust');
      analysis.riskFactors.push('Ensure distributions don\'t disqualify beneficiary from government benefits');
    }

    if (answers.ownsBusiness) {
      analysis.suggestedStructures.push('Buy-Sell Agreement');
      analysis.nextSteps.push('Get business valuation');
      analysis.riskFactors.push('Business succession requires careful planning to avoid forced liquidation');
    }

    if (answers.hasDigitalAssets) {
      analysis.suggestedStructures.push('Digital Asset Trust/Vault');
      analysis.nextSteps.push('Document wallet locations and access procedures');
      analysis.riskFactors.push('Digital assets can be permanently lost without proper access planning');
    }

    if (answers.international) {
      analysis.riskFactors.push('Cross-border estates face potential conflicts of law');
      analysis.nextSteps.push('Consult with international estate planning specialist');
    }

    if (answers.minorChildren) {
      analysis.nextSteps.push('Designate guardians in will');
      analysis.suggestedStructures.push('Testamentary Trust for Minors');
    }

    return analysis;
  }

  generateWill(args) {
    const { jurisdiction, testator, executor, beneficiaries, specificBequests, guardians } = args;
    
    return {
      documentType: 'Last Will and Testament',
      jurisdiction,
      sections: {
        revocation: 'I revoke all prior wills and codicils',
        executor: {
          primary: executor?.primary,
          alternate: executor?.alternate
        },
        guardianship: guardians,
        distributions: {
          specific: specificBequests || [],
          residuary: beneficiaries
        },
        powers: {
          executor: ['pay debts', 'sell property', 'distribute assets'],
          trustee: guardians ? ['manage minor assets', 'make distributions'] : []
        }
      },
      formalities: this.getWillFormalities(jurisdiction),
      warnings: [],
      nextSteps: [
        'Review with qualified attorney',
        'Execute with required witnesses',
        'Store in secure location',
        'Inform executor of location'
      ]
    };
  }

  generateTrust(args) {
    const { trustType, jurisdiction, grantor, trustee, beneficiaries, terms } = args;
    
    const trustStructures = {
      revocable: {
        modifiable: true,
        taxEntity: 'grantor',
        assetProtection: 'none',
        estateTaxBenefit: 'none'
      },
      irrevocable: {
        modifiable: false,
        taxEntity: 'separate',
        assetProtection: 'strong',
        estateTaxBenefit: 'removes from estate'
      },
      dynasty: {
        modifiable: false,
        taxEntity: 'separate',
        assetProtection: 'maximum',
        estateTaxBenefit: 'multi-generational',
        duration: 'perpetual or rule against perpetuities'
      },
      charitable: {
        modifiable: false,
        taxEntity: 'exempt',
        assetProtection: 'strong',
        estateTaxBenefit: 'charitable deduction'
      },
      special_needs: {
        modifiable: true,
        taxEntity: 'grantor or separate',
        assetProtection: 'preserves benefits',
        estateTaxBenefit: 'varies'
      }
    };

    return {
      trustType,
      structure: trustStructures[trustType],
      parties: {
        grantor,
        trustee,
        beneficiaries,
        protector: terms?.protector
      },
      terms: {
        distributionStandard: terms?.standard || 'HEMS (Health, Education, Maintenance, Support)',
        discretionary: terms?.discretionary || false,
        spendthrift: terms?.spendthrift !== false,
        duration: trustStructures[trustType].duration
      },
      taxImplications: {
        incomeTax: trustStructures[trustType].taxEntity,
        estateTax: trustStructures[trustType].estateTaxBenefit,
        giftTax: trustType === 'irrevocable' ? 'potential at funding' : 'none'
      },
      jurisdiction,
      warnings: [],
      documentation: [
        'Trust agreement',
        'Pour-over will',
        'Asset transfer documents',
        'Tax elections if applicable'
      ]
    };
  }

  analyzeConflicts(args) {
    const { jurisdictions, assetLocations, beneficiaryLocations, testatorNationality, testatorResidence } = args;
    
    const conflicts = [];
    const recommendations = [];

    // Check for forced heirship conflicts
    for (const jurisdiction of jurisdictions) {
      const data = loadJurisdictionData(jurisdiction);
      if (data?.forcedHeirship?.applies) {
        conflicts.push({
          type: 'forced_heirship',
          jurisdiction,
          description: `${jurisdiction} has forced heirship rules that may override will provisions`,
          severity: 'high'
        });
      }
    }

    // Check for choice of law options
    if (jurisdictions.includes('eu') || jurisdictions.some(j => j.startsWith('eu-'))) {
      recommendations.push({
        type: 'choice_of_law',
        description: 'EU Succession Regulation allows choice of nationality law',
        benefit: 'Can avoid forced heirship by choosing common law nationality'
      });
    }

    // Check for tax conflicts
    if (jurisdictions.length > 1) {
      conflicts.push({
        type: 'double_taxation',
        description: 'Multiple jurisdictions may claim tax on same assets',
        severity: 'medium',
        solution: 'Check for tax treaties between jurisdictions'
      });
    }

    return {
      hasConflicts: conflicts.length > 0,
      conflicts,
      recommendations,
      complexityScore: this.calculateComplexityScore(jurisdictions, assetLocations),
      suggestedApproach: conflicts.length > 2 ? 'parallel_wills' : 'single_international_will'
    };
  }

  riskAssessment(args) {
    const { planDetails, jurisdiction, estateValue, complexity } = args;
    
    const risks = [];
    const mitigations = {};
    
    // Will contest risk
    if (!planDetails.medicalCapacity && complexity !== 'simple') {
      risks.push({
        type: 'will_contest',
        likelihood: 'medium',
        impact: 'high',
        description: 'Lack of capacity documentation increases contest risk'
      });
      mitigations.will_contest = ['Obtain medical capacity evaluation', 'Video record will signing'];
    }

    // Tax risk
    if (estateValue > 5000000 && !planDetails.taxPlanning) {
      risks.push({
        type: 'tax_exposure',
        likelihood: 'high',
        impact: 'high',
        description: 'Significant tax liability without planning',
        estimatedCost: this.calculateEstateTax({ grossEstate: estateValue }).taxDue
      });
      mitigations.tax_exposure = ['Implement gifting strategy', 'Consider trust structures'];
    }

    // Beneficiary risk
    if (planDetails.beneficiaries?.some(b => b.age < 25)) {
      risks.push({
        type: 'beneficiary_mismanagement',
        likelihood: 'medium',
        impact: 'medium',
        description: 'Young beneficiaries may mismanage inheritance'
      });
      mitigations.beneficiary_mismanagement = ['Create trust with staged distributions', 'Appoint financial advisor'];
    }

    // Digital asset risk
    if (planDetails.hasDigitalAssets && !planDetails.digitalAssetPlan) {
      risks.push({
        type: 'digital_asset_loss',
        likelihood: 'high',
        impact: 'high',
        description: 'Digital assets may be lost without proper access plan'
      });
      mitigations.digital_asset_loss = ['Document wallet locations', 'Use digital asset vault service'];
    }

    const overallRisk = this.calculateOverallRisk(risks);

    return {
      overallRisk,
      risks,
      mitigations,
      recommendations: this.generateRiskRecommendations(overallRisk, risks),
      requiredActions: risks.filter(r => r.likelihood === 'high' && r.impact === 'high')
        .map(r => mitigations[r.type]?.[0]).filter(Boolean)
    };
  }

  // Helper methods - use cached versions for performance
  loadAllJurisdictions() {
    return loadAllJurisdictionsOnce();
  }

  loadAllFrameworks() {
    return loadAllFrameworksOnce();
  }

  loadExamples() {
    return {
      single_crypto: {
        name: 'Single Crypto Holder',
        description: 'Simple crypto inheritance for unmarried individual',
        jurisdiction: 'us-ca',
        framework: 'common-law',
        beneficiaries: [
          { name: 'Parent 1', relationship: 'parent', percentage: 50 },
          { name: 'Parent 2', relationship: 'parent', percentage: 50 }
        ]
      },
      married_children: {
        name: 'Married with Children',
        description: 'Standard family estate plan',
        jurisdiction: 'us-ny',
        framework: 'common-law',
        beneficiaries: [
          { name: 'Spouse', relationship: 'spouse', percentage: 50 },
          { name: 'Child 1', relationship: 'child', percentage: 25 },
          { name: 'Child 2', relationship: 'child', percentage: 25 }
        ]
      },
      islamic_international: {
        name: 'Islamic International',
        description: 'Sharia-compliant cross-border estate',
        jurisdiction: 'uae',
        framework: 'islamic',
        madhab: 'hanafi',
        beneficiaries: 'calculated_per_faraid'
      },
      business_succession: {
        name: 'Business Succession',
        description: 'Family business transfer plan',
        jurisdiction: 'us-de',
        framework: 'common-law',
        structure: 'buy_sell_agreement',
        beneficiaries: 'per_operating_agreement'
      }
    };
  }

  getWillFormalities(jurisdiction) {
    const jurisdictionData = loadJurisdictionData(jurisdiction);
    return jurisdictionData?.willFormalities || {
      witnesses: 2,
      notarization: false,
      minAge: 18,
      capacity: 'sound mind'
    };
  }

  calculateComplexityScore(jurisdictions, assetLocations) {
    let score = 0;
    score += jurisdictions.length * 10;
    score += assetLocations?.length * 5 || 0;
    if (jurisdictions.some(j => j !== jurisdictions[0])) score += 20; // Different legal systems
    return Math.min(100, score);
  }

  calculateOverallRisk(risks) {
    const highRisks = risks.filter(r => r.likelihood === 'high' && r.impact === 'high').length;
    const mediumRisks = risks.filter(r => r.likelihood === 'medium' || r.impact === 'medium').length;
    
    if (highRisks >= 2) return 'critical';
    if (highRisks >= 1) return 'high';
    if (mediumRisks >= 3) return 'medium';
    return 'low';
  }

  generateRecommendations(answers) {
    const recommendations = [];
    
    if (answers.netWorth > 10000000) {
      recommendations.push('Consider dynasty trust for multi-generational wealth transfer');
    }
    if (answers.hasMinorChildren) {
      recommendations.push('Establish testamentary trust for minor beneficiaries');
    }
    if (answers.hasInternationalAssets) {
      recommendations.push('Consult international estate planning attorney');
    }
    if (answers.hasBusinessInterests) {
      recommendations.push('Implement buy-sell agreement for business succession');
    }
    
    return recommendations;
  }

  generateRiskRecommendations(overallRisk, risks) {
    const recommendations = [];
    
    if (overallRisk === 'critical') {
      recommendations.push('Immediate professional review required');
    }
    if (risks.some(r => r.type === 'will_contest')) {
      recommendations.push('Document testamentary capacity with medical evaluation');
    }
    if (risks.some(r => r.type === 'tax_exposure')) {
      recommendations.push('Engage tax planning professional immediately');
    }
    
    return recommendations;
  }

  async start() {
    // Preload caches at startup for better performance
    log('info', 'Preloading data caches...');
    loadAllJurisdictionsOnce();
    loadAllFrameworksOnce();
    loadTaxRatesOnce();

    if (CONFIG.TRANSPORT === 'http') {
      await this.startHttpServer();
    } else {
      await this.startStdioServer();
    }
  }

  async startStdioServer() {
    const transport = new StdioServerTransport();
    await this.server.connect(transport);

    log('info', 'HEIR MCP Server started (stdio mode)', {
      version: CONFIG.VERSION,
      config: {
        calculatorTimeout: CONFIG.CALCULATOR_TIMEOUT,
        maxBufferSize: CONFIG.MAX_BUFFER_SIZE,
        logLevel: CONFIG.LOG_LEVEL
      }
    });
  }

  async startHttpServer() {
    // Create StreamableHTTP transport for Railway hosting
    const transport = new StreamableHTTPServerTransport({
      sessionIdGenerator: () => `heir-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
    });

    // Connect the MCP server to this transport
    await this.server.connect(transport);

    // Create HTTP server
    const httpServer = createServer(async (req, res) => {
      // CORS headers for cross-origin requests
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, mcp-session-id');

      if (req.method === 'OPTIONS') {
        res.writeHead(204);
        res.end();
        return;
      }

      // Health check endpoint
      if (req.url === '/health' && req.method === 'GET') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(this.healthCheck({ includeMetrics: true })));
        return;
      }

      // MCP endpoint
      if (req.url === '/mcp' || req.url === '/') {
        try {
          await transport.handleRequest(req, res);
        } catch (error) {
          log('error', 'HTTP request handling error', { error: error.message });
          if (!res.headersSent) {
            res.writeHead(500, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ error: error.message }));
          }
        }
        return;
      }

      // 404 for other routes
      res.writeHead(404, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({
        error: 'Not found',
        endpoints: {
          mcp: '/mcp or /',
          health: '/health'
        }
      }));
    });

    httpServer.listen(CONFIG.HTTP_PORT, CONFIG.HTTP_HOST, () => {
      log('info', 'HEIR MCP Server started (http mode)', {
        version: CONFIG.VERSION,
        host: CONFIG.HTTP_HOST,
        port: CONFIG.HTTP_PORT,
        endpoints: {
          mcp: `http://${CONFIG.HTTP_HOST}:${CONFIG.HTTP_PORT}/mcp`,
          health: `http://${CONFIG.HTTP_HOST}:${CONFIG.HTTP_PORT}/health`
        },
        config: {
          calculatorTimeout: CONFIG.CALCULATOR_TIMEOUT,
          maxBufferSize: CONFIG.MAX_BUFFER_SIZE,
          logLevel: CONFIG.LOG_LEVEL
        }
      });

      // Also log to console for Railway visibility
      console.log(`HEIR MCP Server listening on http://${CONFIG.HTTP_HOST}:${CONFIG.HTTP_PORT}`);
    });
  }
}

// Start the server
const server = new HeirMcpServer();
server.start().catch((error) => {
  log('error', 'Server startup failed', { error: error.message });
  process.exit(1);
});