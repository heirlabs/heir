/**
 * HEIR Documentation Resources
 * 
 * Provides access to HEIR documentation as MCP resources.
 */

import type { Resource } from '@modelcontextprotocol/sdk/types.js';

export const documentationResources: Resource[] = [
  {
    uri: 'heir://docs/overview',
    name: 'HEIR Overview',
    description: 'Overview of the HEIR digital inheritance platform',
    mimeType: 'text/markdown',
  },
  {
    uri: 'heir://docs/quickstart',
    name: 'Quick Start Guide',
    description: 'Get started with HEIR in 5 minutes',
    mimeType: 'text/markdown',
  },
  {
    uri: 'heir://docs/templates',
    name: 'Inheritance Templates',
    description: 'Guide to all 11+ legal inheritance frameworks',
    mimeType: 'text/markdown',
  },
  {
    uri: 'heir://docs/api',
    name: 'API Reference',
    description: 'Complete HEIR API documentation',
    mimeType: 'text/markdown',
  },
];

const documentationContent: Record<string, string> = {
  'heir://docs/overview': `# HEIR - Digital Inheritance Platform

HEIR is a comprehensive digital inheritance platform that combines smart contracts with legal frameworks to secure your digital and traditional assets for future generations.

## Key Features

- **Multi-Chain Support**: Deploy on Ethereum, Polygon, Solana, TON, and more
- **11+ Legal Frameworks**: Islamic, Common Law, Civil Law, and regional systems
- **Dead Man's Switch**: Automatic execution after inactivity period
- **Legal Documents**: Generate wills, trusts, and POA documents
- **100+ Jurisdictions**: Global coverage with local law compliance

## How It Works

1. **Create a Vault**: Store your estate plan configuration
2. **Add Beneficiaries**: Specify who inherits what percentage
3. **Choose Framework**: Select the legal template for distribution
4. **Deploy Contract**: Generate and deploy your smart contract
5. **Stay Active**: Check in periodically or designate executors

## Getting Started

\`\`\`bash
# Install the MCP server
npx @morbidcorp/heir --tools=all

# Or with API key for full access
HEIR_API_KEY=heir_pk_xxx npx @morbidcorp/heir
\`\`\`

Learn more at https://docs.heir.es
`,

  'heir://docs/quickstart': `# HEIR Quick Start

Get your digital estate plan set up in 5 minutes.

## Step 1: Get an API Key

Visit https://heir.es/developers to create an account and get your API key.

## Step 2: Install MCP Server

\`\`\`bash
# Run with npx (no install needed)
npx @morbidcorp/heir --tools=all --api-key=YOUR_KEY

# Or set environment variable
export HEIR_API_KEY=heir_pk_xxx
npx @morbidcorp/heir
\`\`\`

## Step 3: Generate Your First Contract

Use the \`heir_contract_generate\` tool:

\`\`\`json
{
  "blockchain": "evm",
  "ownerAddress": "0x...",
  "beneficiaries": [
    { "name": "Spouse", "address": "0x...", "percentage": 50 },
    { "name": "Child 1", "address": "0x...", "percentage": 25 },
    { "name": "Child 2", "address": "0x...", "percentage": 25 }
  ],
  "inheritanceTemplate": "common-law",
  "deadMansSwitch": {
    "enabled": true,
    "intervalDays": 365
  }
}
\`\`\`

## Step 4: Deploy

Use the heir.es web app or the embed wizard to deploy your contract.

## Need Help?

- Documentation: https://docs.heir.es
- Support: support@heir.es
- Community: https://t.me/heir_es
`,

  'heir://docs/templates': `# HEIR Inheritance Templates

HEIR supports 11+ legal frameworks for inheritance distribution.

## Common Law
- **Regions**: US, UK, Canada, Australia
- **Testamentary Freedom**: Full (can leave to anyone)
- **Forced Heirship**: None (except some US states)

## Civil Law
- **Regions**: EU, Latin America
- **Testamentary Freedom**: Limited (typically 25-50%)
- **Forced Heirship**: Yes - children/spouse have reserved portions

## Islamic Law

### Mirath (Fixed Shares)
- Spouse: 1/4 or 1/8
- Daughters: 1/2 or 2/3
- Sons: Residue (2x daughter share)
- Parents: 1/6 each

### Wasiyyah (Will-Based)
- Up to 1/3 can be willed freely
- Cannot bequeath to legal heirs
- Requires witnesses

### Waqf (Religious Endowment)
- Charitable trust structure
- Perpetual endowment
- Benefits designated causes

## Other Frameworks

- **Hindu Law**: Mitakshara and Dayabhaga schools
- **Jewish Law**: Halakhic inheritance rules
- **Chinese Traditional**: Family-centered succession
- **Japanese Family Law**: House succession system
- **Christian Canon Law**: Church-influenced rules
- **African Customary**: Tribal and community traditions
- **Indigenous**: Native community customs

## Using Templates

\`\`\`json
{
  "inheritanceTemplate": "islamic-mirth",
  "beneficiaries": [...]
}
\`\`\`

The contract will automatically calculate correct shares based on the selected framework.
`,

  'heir://docs/api': `# HEIR API Reference

Base URL: \`https://api.heir.es/api/v1\`

## Authentication

\`\`\`bash
# Bearer token
Authorization: Bearer heir_pk_xxx

# Or X-API-Key header
X-API-Key: heir_pk_xxx
\`\`\`

## Endpoints

### Contracts

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /contracts/templates | List templates |
| POST | /contracts/generate | Generate contract |
| POST | /contracts/estimate-gas | Estimate costs |

### Vaults

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /user/vaults | List vaults |
| GET | /user/vaults/:id | Get vault |
| POST | /user/vaults | Create vault |
| PUT | /user/vaults/:id | Update vault |

### Legal Documents

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /legal/will | Generate will |
| POST | /legal/trust | Generate trust |
| POST | /legal/poa | Generate POA |

### Jurisdictions

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /jurisdictions | List all |
| GET | /jurisdictions/:code | Get details |
| POST | /jurisdictions/compare | Compare |

## Rate Limits

| Tier | Requests/15min |
|------|----------------|
| Public | 100 |
| Partner | 1,000 |
| Internal | 10,000 |

Full documentation: https://docs.heir.es/api
`,
};

export async function handleDocumentationResource(
  uri: string
): Promise<{ contents: Array<{ uri: string; mimeType: string; text: string }> }> {
  const content = documentationContent[uri];
  
  if (!content) {
    return {
      contents: [
        {
          uri,
          mimeType: 'text/plain',
          text: `Documentation not found: ${uri}`,
        },
      ],
    };
  }

  return {
    contents: [
      {
        uri,
        mimeType: 'text/markdown',
        text: content,
      },
    ],
  };
}
