import express from 'express';
import { readFileSync, existsSync, readdirSync } from 'fs';
import { join } from 'path';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const router = express.Router();
const HEIRTYPES_ROOT = join(__dirname, '../../heirtypes/jurisdictions');

// Helper function to get jurisdiction data
const getJurisdictionData = (jurisdictionId) => {
  let jsonPath;
  
  if (jurisdictionId.startsWith('usa-') && jurisdictionId !== 'usa') {
    const state = jurisdictionId.replace('usa-', '');
    if (state === 'puerto-rico') {
      jsonPath = join(HEIRTYPES_ROOT, 'usa', 'puerto-rico.json');
    } else {
      jsonPath = join(HEIRTYPES_ROOT, 'usa', 'states', state, `${state}.json`);
    }
  } else {
    jsonPath = join(HEIRTYPES_ROOT, jurisdictionId, `${jurisdictionId}.json`);
  }

  if (existsSync(jsonPath)) {
    return JSON.parse(readFileSync(jsonPath, 'utf8'));
  }
  return null;
};

// Helper function to list all jurisdictions
const getJurisdictions = () => {
  const jurisdictions = [];
  const countries = readdirSync(HEIRTYPES_ROOT, { withFileTypes: true })
    .filter(dirent => dirent.isDirectory())
    .map(dirent => dirent.name);
  
  for (const country of countries) {
    if (country === 'usa') {
      // Add USA states
      const statesPath = join(HEIRTYPES_ROOT, 'usa', 'states');
      if (existsSync(statesPath)) {
        const states = readdirSync(statesPath, { withFileTypes: true })
          .filter(dirent => dirent.isDirectory())
          .map(dirent => dirent.name);
        
        for (const state of states) {
          jurisdictions.push(`usa-${state}`);
        }
      }
      jurisdictions.push('usa-puerto-rico');
    }
    jurisdictions.push(country);
  }
  
  return jurisdictions;
};

// MCP Health endpoint
router.get('/health', (req, res) => {
  res.json({ status: 'healthy', service: 'heir-mcp', version: '1.0.0' });
});

// MCP Tools API endpoints
router.get('/jurisdictions', (req, res) => {
  try {
    const jurisdictions = getJurisdictions();
    res.json({ success: true, data: jurisdictions });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.get('/jurisdictions/:jurisdictionId', (req, res) => {
  try {
    const { jurisdictionId } = req.params;
    const data = getJurisdictionData(jurisdictionId);
    
    if (!data) {
      return res.status(404).json({ 
        success: false, 
        error: `Jurisdiction ${jurisdictionId} not found` 
      });
    }
    
    res.json({ success: true, data });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// MCP Schema endpoint
router.get('/schema', (req, res) => {
  res.json({
    name: 'heir-mcp',
    version: '1.0.0',
    description: 'HEIR Model Context Protocol server - AI-powered estate planning tools',
    baseUrl: 'https://mcp.heir.es',
    tools: [
      {
        name: 'get_jurisdiction',
        description: 'Get legal system info for country',
        endpoint: '/mcp/jurisdictions/{jurisdictionId}',
        method: 'GET',
      },
      {
        name: 'list_jurisdictions',
        description: 'List all supported jurisdictions',
        endpoint: '/mcp/jurisdictions',
        method: 'GET',
      },
    ],
    authentication: {
      type: 'bearer',
      description: 'API key authentication using Bearer token',
    },
  });
});

export default router;