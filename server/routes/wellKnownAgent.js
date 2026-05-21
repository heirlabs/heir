/**
 * Agent discovery: RFC 9727 API catalog, OAuth/OIDC discovery hints, MCP server card,
 * agent skills index (RFC draft). Public GET endpoints only.
 *
 * Assumptions (production):
 * - PUBLIC_SITE_ORIGIN / PUBLIC_API_ORIGIN match the deployed marketing and API hosts
 *   (defaults: heir.es / api.heir.es).
 * - OIDC/OAuth proxy routes require LOGTO_ENDPOINT; without it, openid/oauth-as return 404.
 * - Skill markdown is read from public/.well-known/...; deployment must include repo `public/`
 *   next to `server/` or set cwd so fallbacks resolve (see resolveSkillMarkdownPath).
 * - MCP card points at API /mcp; actual remote MCP branding may use mcp.heir.es — verify URLs.
 */
import express from 'express';
import { createHash } from 'crypto';
import { existsSync, readFileSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

const SITE_ORIGIN = process.env.PUBLIC_SITE_ORIGIN || 'https://heir.es';
const API_ORIGIN = process.env.PUBLIC_API_ORIGIN || 'https://api.heir.es';

/** RFC 8288 Link header for HTML home and API root */
export const AGENT_LINK_HEADER_VALUE = [
  `<${SITE_ORIGIN}/.well-known/api-catalog>; rel="api-catalog"`,
  `<${API_ORIGIN}/api/docs>; rel="service-doc"`,
  `<${API_ORIGIN}/api/docs/openapi.json>; rel="service-desc"`,
  `<${SITE_ORIGIN}/.well-known/agent-skills/index.json>; rel="https://github.com/cloudflare/agent-skills-discovery-rfc"`,
  `<${SITE_ORIGIN}/.well-known/mcp/server-card.json>; rel="https://modelcontextprotocol.io"`,
].join(', ');

export function setAgentDiscoveryLinkHeaders(res) {
  res.set('Link', AGENT_LINK_HEADER_VALUE);
}

const router = express.Router();

const linksetProfile =
  'application/linkset+json; profile="https://www.rfc-editor.org/info/rfc9727"';

function apiCatalogPayload() {
  return {
    linkset: [
      {
        anchor: `${API_ORIGIN}/`,
        'service-desc': [
          {
            href: `${API_ORIGIN}/api/docs/openapi.json`,
            type: 'application/json',
          },
        ],
        'service-doc': [
          {
            href: `${API_ORIGIN}/api/docs`,
            type: 'text/html',
          },
        ],
        status: [
          {
            href: `${API_ORIGIN}/api/health`,
            type: 'application/json',
          },
        ],
      },
    ],
  };
}

router.get('/.well-known/api-catalog', (req, res) => {
  res.set('Content-Type', linksetProfile);
  res.set('Cache-Control', 'public, max-age=3600');
  res.json(apiCatalogPayload());
});

router.get('/.well-known/openid-configuration', async (req, res) => {
  const endpoint = process.env.LOGTO_ENDPOINT;
  if (!endpoint) {
    return res.status(404).json({
      error: 'not_found',
      message: 'OpenID Connect discovery is not configured for this deployment.',
    });
  }
  const upstreamUrl = `${endpoint.replace(/\/$/, '')}/oidc/.well-known/openid-configuration`;
  try {
    const upstream = await fetch(upstreamUrl, { redirect: 'follow' });
    if (!upstream.ok) {
      return res.status(502).json({
        error: 'bad_gateway',
        message: 'Upstream OIDC discovery returned an error.',
      });
    }
    const data = await upstream.json();
    res.set('Content-Type', 'application/json');
    res.set('Cache-Control', 'public, max-age=300');
    return res.json(data);
  } catch {
    return res.status(502).json({
      error: 'bad_gateway',
      message: 'Failed to fetch OpenID Connect discovery document.',
    });
  }
});

router.get('/.well-known/oauth-authorization-server', async (req, res) => {
  const endpoint = process.env.LOGTO_ENDPOINT;
  if (!endpoint) {
    return res.status(404).json({
      error: 'not_found',
      message: 'OAuth authorization server metadata is not configured.',
    });
  }
  const base = `${endpoint.replace(/\/$/, '')}/oidc`;
  const tryUrls = [
    `${base}/.well-known/oauth-authorization-server`,
    `${endpoint.replace(/\/$/, '')}/oidc/.well-known/openid-configuration`,
  ];
  for (const url of tryUrls) {
    try {
      const upstream = await fetch(url, { redirect: 'follow' });
      if (upstream.ok) {
        const data = await upstream.json();
        res.set('Content-Type', 'application/json');
        res.set('Cache-Control', 'public, max-age=300');
        return res.json(data);
      }
    } catch {
      // try next
    }
  }
  return res.status(502).json({
    error: 'bad_gateway',
    message: 'Failed to fetch OAuth authorization server metadata.',
  });
});

router.get('/.well-known/oauth-protected-resource', (req, res) => {
  const endpoint = process.env.LOGTO_ENDPOINT;
  const issuer = endpoint ? `${endpoint.replace(/\/$/, '')}/oidc` : null;
  const body = {
    resource: `${API_ORIGIN}/`,
    authorization_servers: issuer ? [issuer] : [],
    scopes_supported: ['openid', 'profile', 'email', 'offline_access'],
    bearer_methods_supported: ['header'],
    resource_documentation: `${API_ORIGIN}/api/docs`,
  };
  res.set('Content-Type', 'application/json');
  res.set('Cache-Control', 'public, max-age=3600');
  res.json(body);
});

router.get('/.well-known/mcp/server-card.json', (req, res) => {
  const card = {
    serverInfo: {
      name: 'HEIR MCP',
      version: '1.0.0',
      description: 'HEIR Model Context Protocol tools for jurisdictions and estate planning metadata.',
    },
    transport: {
      type: 'https',
      url: `${API_ORIGIN}/mcp`,
    },
    capabilities: {
      tools: {
        list: `${API_ORIGIN}/mcp/schema`,
        health: `${API_ORIGIN}/mcp/health`,
      },
    },
  };
  res.set('Content-Type', 'application/json');
  res.set('Cache-Control', 'public, max-age=3600');
  res.json(card);
});

function sha256HexOfFile(absPath) {
  const buf = readFileSync(absPath);
  return createHash('sha256').update(buf).digest('hex');
}

/** Resolve skill markdown for Docker/Railway layouts (cwd may be server/ only). */
function resolveSkillMarkdownPath() {
  const rel = '.well-known/agent-skills/heir-platform-overview.md';
  const candidates = [
    join(__dirname, '../../public', rel),
    join(process.cwd(), 'public', rel),
    join(process.cwd(), '..', 'public', rel),
  ];
  for (const p of candidates) {
    if (existsSync(p)) {
      return p;
    }
  }
  return candidates[0];
}

router.get('/.well-known/agent-skills/index.json', (req, res) => {
  const resolved = resolveSkillMarkdownPath();
  let digest = '';
  try {
    digest = sha256HexOfFile(resolved);
  } catch {
    digest = '';
  }

  const skillUrl = `${SITE_ORIGIN}/.well-known/agent-skills/heir-platform-overview.md`;
  const body = {
    $schema: 'https://agentskills.io/schemas/v0.2.0/index.json',
    skills: [
      {
        name: 'heir-platform-overview',
        type: 'https://schema.org/TechArticle',
        description:
          'Overview of HEIR.ES digital inheritance platform capabilities for AI agents.',
        url: skillUrl,
        sha256: digest || 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
      },
    ],
  };
  res.set('Content-Type', 'application/json');
  res.set('Cache-Control', 'public, max-age=300');
  res.json(body);
});

export default router;
