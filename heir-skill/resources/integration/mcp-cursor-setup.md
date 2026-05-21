# HEIR MCP Setup for Cursor IDE

## Overview

This guide explains how to configure HEIR MCP tools in Cursor IDE for seamless AI-assisted estate planning workflows.

## Prerequisites

- Cursor IDE (latest version)
- HEIR API key (obtain from [heir.es/dashboard](https://heir.es/dashboard))
- Node.js 18+ (for MCP server)

## Installation

### Step 1: Install HEIR MCP Server

```bash
npm install -g @morbidcorp/heir
```

Or add to your project:

```bash
npm install @morbidcorp/heir
```

### Step 2: Configure Cursor

Add to your Cursor settings (`~/.cursor/settings.json`):

```json
{
  "mcpServers": {
    "heir": {
      "command": "npx",
      "args": ["-y", "@morbidcorp/heir", "--tools=all"],
      "env": {
        "HEIR_API_KEY": "your-api-key-here"
      }
    }
  }
}
```

### Step 3: Verify Installation

Restart Cursor and check that HEIR tools appear in the MCP tools list.

## Configuration Options

### Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `HEIR_API_KEY` | Yes | Your HEIR API key |
| `HEIR_API_URL` | No | Custom API URL (default: production) |
| `HEIR_LOG_LEVEL` | No | Logging level: debug, info, warn, error |
| `HEIR_CACHE_TTL` | No | Cache TTL in seconds (default: 3600) |

### Full Configuration Example

```json
{
  "mcpServers": {
    "heir": {
      "command": "npx",
      "args": ["-y", "@morbidcorp/heir", "--tools=all"],
      "env": {
        "HEIR_API_KEY": "heir_live_abc123...",
        "HEIR_API_URL": "https://api.heir.es/v1",
        "HEIR_LOG_LEVEL": "info",
        "HEIR_CACHE_TTL": "3600"
      },
      "settings": {
        "defaultChain": "polygon",
        "defaultFramework": "common_law",
        "includeDisclaimers": true
      }
    }
  }
}
```

## Available Tools After Setup

Once configured, these tools become available:

| Tool | Description |
|------|-------------|
| `heir_get_jurisdiction` | Get jurisdiction inheritance laws |
| `heir_calculate_shares` | Calculate inheritance distribution |
| `heir_generate_contract` | Generate smart contract code |
| `heir_estimate_gas` | Estimate deployment costs |
| `heir_validate_beneficiaries` | Validate distribution |
| `heir_list_frameworks` | List legal frameworks |
| `heir_search_jurisdictions` | Search jurisdictions |
| `heir_get_tax_estimate` | Estimate inheritance tax |
| `heir_explain_framework` | Explain framework rules |

## Usage in Cursor

### Natural Language Queries

With HEIR MCP configured, you can ask Claude naturally:

```
"What are the inheritance rules in France?"
→ Claude uses heir_get_jurisdiction

"Calculate Islamic inheritance for a family with wife and 2 sons"
→ Claude uses heir_calculate_shares

"Generate an inheritance contract for Polygon with 3 beneficiaries"
→ Claude uses heir_generate_contract
```

### Example Conversation

```
User: I need to set up inheritance for my crypto. I'm in California, 
      married with two kids. What are my options?

Claude: [Uses heir_get_jurisdiction("usa-california")]
        
        California follows common law with full testamentary freedom. 
        As a community property state, your spouse has automatic rights 
        to half of marital property.
        
        [Uses heir_calculate_shares for common_law]
        
        A typical distribution might be:
        - Spouse: 50% ($X)
        - Child 1: 25% ($X)
        - Child 2: 25% ($X)
        
        Would you like me to generate a contract? I'll need:
        1. Wallet addresses for each beneficiary
        2. Your preferred blockchain (I recommend Polygon for cost)
        3. Check-in interval for the dead man's switch

User: Yes, use Polygon. Spouse wallet is 0x123..., kids are 0x456... and 0x789...
      Check-in every 30 days.

Claude: [Uses heir_validate_beneficiaries]
        [Uses heir_estimate_gas]
        [Uses heir_generate_contract]
        
        Contract generated! Here's the deployment info:
        - Chain: Polygon
        - Estimated cost: $0.05
        - Check-in interval: 30 days
        - Grace period: 14 days
        
        [Provides contract code and deployment instructions]
```

## Cursor-Specific Features

### Code Generation Integration

HEIR contract generation integrates with Cursor's code features:

```
1. Generate contract → Code appears in editor
2. Highlight issues → Claude explains and fixes
3. Add tests → Claude generates test suite
4. Deploy → Instructions provided
```

### Context Awareness

The MCP server maintains context across queries:

```
User: "Use the same family structure but calculate for Islamic law"
→ Claude remembers previous family configuration
→ Recalculates using Islamic framework
```

### Multi-File Projects

For complex estates, Claude can generate:
- Main inheritance contract
- Test files
- Deployment scripts
- Documentation

## Troubleshooting

### Tool Not Appearing

1. Check API key is valid
2. Restart Cursor completely
3. Check logs: `HEIR_LOG_LEVEL=debug`

### Rate Limit Errors

```json
{
  "error": "RATE_LIMITED",
  "retryAfter": 3600
}
```

Solution: Upgrade API tier or wait for reset.

### Authentication Errors

```json
{
  "error": "UNAUTHORIZED",
  "message": "Invalid API key"
}
```

Solution: 
1. Verify key in dashboard
2. Check for typos
3. Ensure key has required scopes

### Connection Errors

```json
{
  "error": "CONNECTION_ERROR",
  "message": "Unable to reach HEIR API"
}
```

Solution:
1. Check internet connection
2. Verify API URL
3. Check [status.heir.es](https://status.heir.es)

## Advanced Configuration

### Custom MCP Server

For advanced users, run custom server:

```javascript
// custom-heir-mcp.js
const { HeirMCPServer } = require('@morbidcorp/heir');

const server = new HeirMCPServer({
  apiKey: process.env.HEIR_API_KEY,
  cache: {
    enabled: true,
    ttl: 7200
  },
  hooks: {
    beforeRequest: (req) => {
      console.log('Request:', req.tool);
    },
    afterResponse: (res) => {
      console.log('Response received');
    }
  }
});

server.start();
```

Configure Cursor to use custom server:

```json
{
  "mcpServers": {
    "heir": {
      "command": "node",
      "args": ["./custom-heir-mcp.js"],
      "env": {
        "HEIR_API_KEY": "..."
      }
    }
  }
}
```

### Multiple Environments

Configure both production and staging:

```json
{
  "mcpServers": {
    "heir-prod": {
      "command": "npx",
      "args": ["-y", "@morbidcorp/heir", "--tools=all"],
      "env": {
        "HEIR_API_KEY": "heir_live_...",
        "HEIR_API_URL": "https://api.heir.es/v1"
      }
    },
    "heir-staging": {
      "command": "npx",
      "args": ["-y", "@morbidcorp/heir", "--tools=all"],
      "env": {
        "HEIR_API_KEY": "heir_test_...",
        "HEIR_API_URL": "https://staging-api.heir.es/v1"
      }
    }
  }
}
```

## Security Best Practices

### 1. Never Commit API Keys

```bash
# .gitignore
.env
.cursor/settings.json
```

Use environment variables:
```bash
export HEIR_API_KEY="heir_live_..."
```

### 2. Use Appropriate Scopes

Request only needed scopes:
- Read-only work: `read:jurisdictions`, `read:frameworks`
- Development: Add `write:contracts`
- Production deployment: Add `write:deploy`

### 3. Rotate Keys Regularly

Dashboard → API Keys → Rotate

### 4. Monitor Usage

Dashboard → Usage → Check for anomalies

## Integration with HEIR Claude Skill

The MCP tools work alongside the HEIR Claude Skill:

```
HEIR Skill: Knowledge about inheritance law, frameworks, jurisdictions
HEIR MCP: Tools to calculate, generate, and deploy

Combined: Full estate planning assistance
```

### Skill + MCP Workflow

```
1. User asks about inheritance law
   → Skill provides knowledge
   
2. User wants specific calculation
   → MCP tool: heir_calculate_shares
   
3. User wants contract
   → MCP tool: heir_generate_contract
   
4. User has follow-up question
   → Skill provides explanation
```

## Support

- **Documentation:** [docs.heir.es/mcp](https://docs.heir.es/mcp)
- **Issues:** [github.com/heirlabs/mcp-server/issues](https://github.com/heirlabs/mcp-server/issues)
- **Discord:** [discord.gg/heir](https://discord.gg/heir)
- **Email:** support@heir.es
