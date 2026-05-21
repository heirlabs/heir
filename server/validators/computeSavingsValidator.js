import { z } from 'zod';

const evmAddressSchema = z
  .string()
  .regex(/^0x[a-fA-F0-9]{40}$/, 'Invalid EVM address format')
  .transform((s) => s.toLowerCase());

const txHashSchema = z
  .string()
  .regex(/^0x[a-fA-F0-9]{64}$/, 'Invalid transaction hash format');

const networkSchema = z.enum([
  'ethereum',
  'sepolia',
  'polygon',
  'amoy',
  'base',
  'base-sepolia',
  'arbitrum',
  'arbitrum-sepolia',
  'optimism'
]);

const stablecoinSchema = z.enum(['USDC', 'USDT', 'DAI', 'PYUSD']);

const beneficiarySchema = z.object({
  familyMemberId: z.string().min(1).max(120).optional(),
  linkedUserId: z.string().regex(/^[a-fA-F0-9]{24}$/).optional(),
  name: z.string().min(1).max(200),
  relationship: z.string().min(1).max(80).optional(),
  birthDate: z.string().datetime().optional(),
  isMinor: z.boolean().optional(),
  walletAddress: evmAddressSchema.optional()
});

const guardianSchema = z.object({
  userId: z.string().regex(/^[a-fA-F0-9]{24}$/).optional(),
  name: z.string().min(1).max(200),
  email: z.string().email().optional(),
  role: z.enum(['primary', 'co_guardian', 'successor']).optional()
});

const policySchema = z.object({
  minimumContributionUsd: z.number().min(0).max(1_000_000).optional(),
  maximumLifetimeContributionUsd: z.number().min(0).max(50_000_000).optional(),
  monthlyComputeSpendCapUsd: z.number().min(0).max(1_000_000).optional(),
  perRequestComputeCapUsd: z.number().min(0).max(100_000).optional(),
  maturityAge: z.number().int().min(0).max(99).optional(),
  maturityDate: z.string().datetime().optional(),
  earlyWithdrawalAllowed: z.boolean().optional(),
  earlyWithdrawalRequiresGuardians: z.boolean().optional(),
  guardianApprovalsRequiredForWithdrawal: z.number().int().min(0).max(10).optional(),
  guardianApprovalsRequiredForCompute: z.number().int().min(0).max(10).optional(),
  childMayDirectlyRedeemAfterMaturity: z.boolean().optional()
});

const estateRefSchema = z
  .object({
    vaultId: z.string().min(1).max(200).optional(),
    contractAddress: evmAddressSchema.optional(),
    network: networkSchema.optional(),
    label: z.string().max(200).optional()
  })
  .refine(
    (val) => Boolean(val.vaultId || val.contractAddress),
    { message: 'estate must include vaultId or contractAddress' }
  );

export const createPlanSchema = z.object({
  estate: estateRefSchema,
  name: z.string().min(1).max(200),
  description: z.string().max(2000).optional(),
  beneficiary: beneficiarySchema,
  guardians: z.array(guardianSchema).max(10).optional(),
  policy: policySchema.optional(),
  shroud: z
    .object({
      environment: z.enum(['dev', 'stage', 'prod']).optional(),
      accountReference: z.string().max(200).optional()
    })
    .optional(),
  compliance: z.object({
    disclosuresVersion: z.string().min(1).max(40),
    jurisdiction: z.string().max(40).optional(),
    kycRequired: z.boolean().optional()
  }),
  vault: z
    .object({
      network: networkSchema,
      stablecoinSymbol: stablecoinSchema,
      stablecoinAddress: evmAddressSchema,
      stablecoinDecimals: z.number().int().min(0).max(36).optional(),
      controllerAddresses: z.array(evmAddressSchema).max(10).optional(),
      multisigThreshold: z.number().int().min(1).max(10).optional(),
      vaultAddress: evmAddressSchema.optional(),
      deploymentTxHash: txHashSchema.optional()
    })
    .optional()
});

export const attachVaultSchema = z.object({
  network: networkSchema,
  stablecoinSymbol: stablecoinSchema,
  stablecoinAddress: evmAddressSchema,
  stablecoinDecimals: z.number().int().min(0).max(36).optional(),
  vaultAddress: evmAddressSchema,
  deploymentTxHash: txHashSchema.optional(),
  controllerAddresses: z.array(evmAddressSchema).max(10).optional(),
  multisigThreshold: z.number().int().min(1).max(10).optional()
});

export const verifyContributionSchema = z.object({
  txHash: txHashSchema,
  expectedFromAddress: evmAddressSchema.optional(),
  minConfirmations: z.number().int().min(1).max(50).optional()
});

export const prepareWithdrawalSchema = z.object({
  destinationAddress: evmAddressSchema,
  amountRaw: z.string().regex(/^\d+$/, 'amountRaw must be base units integer'),
  reason: z.string().max(500).optional(),
  approvalId: z.string().regex(/^[a-fA-F0-9]{24}$/).optional()
});

export const setGuardiansSchema = z.object({
  guardians: z
    .array(
      z.object({
        userId: z.string().regex(/^[a-fA-F0-9]{24}$/).optional(),
        name: z.string().min(1).max(200),
        email: z.string().email().optional(),
        role: z.enum(['primary', 'co_guardian', 'successor']).optional(),
        invitedAt: z.string().datetime().optional(),
        acceptedAt: z.string().datetime().optional()
      })
    )
    .max(10)
});

export const requestApprovalSchema = z.object({
  operation: z.enum(['withdrawal', 'high_cost_inference', 'cu_purchase', 'plan_close', 'admin_adjustment']),
  operationPayload: z.record(z.any()),
  requiredApprovals: z.number().int().min(1).max(10).optional(),
  expiresInHours: z.number().int().min(1).max(720).optional()
});

export const approvalDecisionSchema = z.object({
  decision: z.enum(['approve', 'reject']),
  note: z.string().max(500).optional()
});

export const lifecycleSchema = z.object({
  target: z.enum(['active', 'paused', 'matured', 'closed']),
  reason: z.string().max(500).optional()
});

export const adminAdjustmentSchema = z.object({
  amountUsd: z.number().nonnegative().max(10_000_000),
  direction: z.enum(['credit', 'debit', 'neutral']),
  reason: z.string().min(5).max(500)
});

export const shroudWebhookSchema = z.object({
  type: z.string().min(1).max(80),
  planId: z.string().regex(/^[a-fA-F0-9]{24}$/).optional(),
  data: z.record(z.any()).optional()
});

export const shroudQuoteSchema = z.object({
  amountUsd: z.number().min(0.01).max(100_000)
});

export const shroudPurchaseSchema = z.object({
  amountUsd: z.number().min(0.01).max(100_000),
  cuQuoted: z.number().min(0).optional(),
  externalReference: z.string().max(200).optional()
});

export const shroudInferenceSchema = z.object({
  model: z.string().min(1).max(120),
  messages: z
    .array(
      z.object({
        role: z.enum(['system', 'user', 'assistant', 'tool']),
        content: z.string().max(50_000)
      })
    )
    .min(1)
    .max(50),
  maxTokens: z.number().int().min(1).max(8192).optional(),
  temperature: z.number().min(0).max(2).optional(),
  selectiveDisclosureFields: z.array(z.string().max(80)).max(20).optional(),
  approvalId: z.string().regex(/^[a-fA-F0-9]{24}$/).optional()
});

export const adjustmentSchema = z.object({
  amountUsd: z.number(),
  direction: z.enum(['credit', 'debit']),
  reason: z.string().min(5).max(500)
});

export const reconciliationRequestSchema = z.object({
  force: z.boolean().optional()
});

export function parseOrThrow(schema, data) {
  const result = schema.safeParse(data);
  if (!result.success) {
    const error = new Error(
      `Invalid request: ${result.error.errors.map((e) => `${e.path.join('.')}: ${e.message}`).join('; ')}`
    );
    error.statusCode = 400;
    error.details = result.error.errors;
    throw error;
  }
  return result.data;
}
