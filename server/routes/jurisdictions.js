import express from 'express';
import { readFileSync, existsSync, readdirSync } from 'fs';
import { join } from 'path';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const router = express.Router();
const HEIRTYPES_ROOT = join(__dirname, '../../heirtypes/jurisdictions');

/**
 * GET /api/jurisdictions/:jurisdictionId
 * Returns the JSON rules for a specific jurisdiction
 */
router.get('/:jurisdictionId', (req, res) => {
  const { jurisdictionId } = req.params;
  
  if (!jurisdictionId) {
    return res.status(400).json({ error: 'Jurisdiction ID required' });
  }

  let jsonPath;
  
  // Handle USA States (e.g., "usa-texas" -> "usa/states/texas/texas.json")
  if (jurisdictionId.startsWith('usa-') && jurisdictionId !== 'usa') {
    const state = jurisdictionId.replace('usa-', '');
    // Puerto Rico is stored outside the /states folder and includes JSON
    if (state === 'puerto-rico') {
      jsonPath = join(HEIRTYPES_ROOT, 'usa', 'puerto-rico', `puerto-rico.json`);
    } else {
      jsonPath = join(HEIRTYPES_ROOT, 'usa', 'states', state, `${state}.json`);
    }
  }
  // Handle Switzerland cantons (if JSON exists)
  else if (jurisdictionId.startsWith('switzerland-') && jurisdictionId !== 'switzerland') {
    const canton = jurisdictionId.replace('switzerland-', '');
    jsonPath = join(HEIRTYPES_ROOT, 'switzerland', 'cantons', `${canton}.json`);
  } 
  // Handle standard countries
  else {
    jsonPath = join(HEIRTYPES_ROOT, jurisdictionId, `${jurisdictionId}.json`);
  }

  try {
    if (existsSync(jsonPath)) {
      const data = readFileSync(jsonPath, 'utf8');
      const rules = JSON.parse(data);
      return res.json(rules);
    }
    
    // File not found - return empty object with basic info
    console.warn(`Jurisdiction JSON not found: ${jsonPath}`);
    return res.status(404).json({ 
      error: 'not_found',
      message: `No specific rules found for ${jurisdictionId}`,
      jurisdiction: jurisdictionId
    });
  } catch (error) {
    console.error(`Error loading jurisdiction rules for ${jurisdictionId}:`, error.message);
    return res.status(500).json({ error: 'Failed to load jurisdiction rules' });
  }
});

/**
 * GET /api/jurisdictions/:jurisdictionId/md
 * Returns the markdown rules for a specific jurisdiction
 */
router.get('/:jurisdictionId/md', (req, res) => {
  const { jurisdictionId } = req.params;
  
  if (!jurisdictionId) {
    return res.status(400).json({ error: 'Jurisdiction ID required' });
  }

  let mdPath;
  
  // Handle USA States (e.g., "usa-texas" -> "usa/states/texas/texas.md")
  if (jurisdictionId.startsWith('usa-') && jurisdictionId !== 'usa') {
    const state = jurisdictionId.replace('usa-', '');
    // Puerto Rico is stored outside the /states folder
    if (state === 'puerto-rico') {
      mdPath = join(HEIRTYPES_ROOT, 'usa', 'puerto-rico', `puerto-rico.md`);
    } else {
      mdPath = join(HEIRTYPES_ROOT, 'usa', 'states', state, `${state}.md`);
    }
  }
  // Handle Switzerland cantons (e.g., "switzerland-zurich" -> "switzerland/cantons/zurich.md")
  else if (jurisdictionId.startsWith('switzerland-') && jurisdictionId !== 'switzerland') {
    const canton = jurisdictionId.replace('switzerland-', '');
    mdPath = join(HEIRTYPES_ROOT, 'switzerland', 'cantons', `${canton}.md`);
  } 
  // Handle standard countries
  else {
    mdPath = join(HEIRTYPES_ROOT, jurisdictionId, `${jurisdictionId}.md`);
  }

  try {
    if (existsSync(mdPath)) {
      const data = readFileSync(mdPath, 'utf8');
      res.type('text/markdown');
      return res.send(data);
    }
    
    console.warn(`Jurisdiction MD not found: ${mdPath}`);
    return res.status(404).json({ 
      error: 'not_found',
      message: `No markdown rules found for ${jurisdictionId}`
    });
  } catch (error) {
    console.error(`Error loading jurisdiction markdown for ${jurisdictionId}:`, error.message);
    return res.status(500).json({ error: 'Failed to load jurisdiction rules' });
  }
});

/**
 * GET /api/jurisdictions
 * Returns list of all available jurisdictions
 */
router.get('/', (req, res) => {
  try {
    const dirs = readdirSync(HEIRTYPES_ROOT, { withFileTypes: true })
      .filter(dirent => dirent.isDirectory())
      .map(dirent => dirent.name);
    
    return res.json({ jurisdictions: dirs });
  } catch (error) {
    console.error('Error listing jurisdictions:', error.message);
    return res.status(500).json({ error: 'Failed to list jurisdictions' });
  }
});

export default router;

