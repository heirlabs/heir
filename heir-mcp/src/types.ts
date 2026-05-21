/**
 * HEIR MCP Types
 */

export interface HeirMcpConfig {
  /** HEIR API key (heir_pk_*, heir_pt_*, or heir_sk_*) */
  apiKey?: string;
  /** Base URL for HEIR API (default: https://api.heir.es) */
  apiBaseUrl?: string;
  /** Enable specific tool categories */
  tools?: ('contracts' | 'vaults' | 'legal' | 'jurisdictions' | 'chat' | 'all')[];
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: unknown;
  };
  meta?: {
    requestId: string;
    timestamp: string;
  };
}

// Contract types
export interface ContractTemplate {
  type: string;
  name: string;
  description: string;
}

export interface GenerateContractInput {
  blockchain: 'evm' | 'solana' | 'ton';
  ownerAddress: string;
  beneficiaries: Array<{
    name: string;
    address: string;
    percentage: number;
  }>;
  inheritanceTemplate?: string;
  deadMansSwitch?: {
    enabled: boolean;
    intervalDays: number;
  };
  assets?: Array<{
    type: string;
    address?: string;
    symbol?: string;
  }>;
}

export interface GeneratedContract {
  contractCode: string;
  contractInfo: {
    blockchain: string;
    distribution: Record<string, number>;
  };
  compiled?: {
    abi: unknown[];
    bytecode: string;
  };
  analysis?: {
    warnings: string[];
    suggestions: string[];
  };
}

// Vault types
export interface Vault {
  id: string;
  name: string;
  ownerAddress: string;
  beneficiaries: Array<{
    name: string;
    address: string;
    percentage: number;
  }>;
  status: 'draft' | 'active' | 'executed';
  createdAt: string;
  updatedAt: string;
}

// Jurisdiction types
export interface Jurisdiction {
  code: string;
  name: string;
  region: string;
  legalSystem: string;
  inheritanceLaw: {
    type: string;
    forcedHeirship: boolean;
    testamentaryFreedom: number;
    description: string;
  };
  taxInfo?: {
    inheritanceTax: boolean;
    rates?: string;
  };
}

// Legal document types
export interface LegalDocumentInput {
  type: 'will' | 'trust' | 'poa';
  jurisdiction: string;
  testator: {
    name: string;
    address?: string;
    dateOfBirth?: string;
  };
  beneficiaries: Array<{
    name: string;
    relationship: string;
    share?: number;
  }>;
  executor?: {
    name: string;
    address?: string;
  };
  assets?: Array<{
    description: string;
    value?: number;
  }>;
}

export interface GeneratedLegalDocument {
  documentType: string;
  content: string;
  jurisdiction: string;
  generatedAt: string;
  warnings?: string[];
}
