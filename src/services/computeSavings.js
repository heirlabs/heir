import { API } from '../config';
import { CsrfService } from './csrf';

async function jsonFetch(url, options = {}) {
  const response = await fetch(url, {
    credentials: 'include',
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...(options.headers || {})
    }
  });
  let data = null;
  try {
    data = await response.json();
  } catch {
    /* no body */
  }
  if (!response.ok) {
    const message =
      (data && (data.error || data.message)) ||
      `Request failed with status ${response.status}`;
    const err = new Error(message);
    err.status = response.status;
    err.details = data;
    throw err;
  }
  return data || {};
}

async function csrfPost(url, body) {
  const csrfHeaders = await CsrfService.getHeaders();
  return jsonFetch(url, {
    method: 'POST',
    headers: csrfHeaders,
    body: body ? JSON.stringify(body) : undefined
  });
}

export const ComputeSavingsService = {
  async getConfig() {
    return jsonFetch(API.COMPUTE_SAVINGS_CONFIG);
  },

  async listPlans({ estateVaultId, estateContractAddress } = {}) {
    const params = new URLSearchParams();
    if (estateVaultId) params.set('estateVaultId', estateVaultId);
    if (estateContractAddress) params.set('estateContractAddress', estateContractAddress);
    const suffix = params.toString() ? `?${params.toString()}` : '';
    return jsonFetch(`${API.COMPUTE_SAVINGS_PLANS}${suffix}`);
  },

  async getPlan(planId, { refresh = false } = {}) {
    const suffix = refresh ? '?refresh=true' : '';
    return jsonFetch(`${API.COMPUTE_SAVINGS_PLANS}/${planId}${suffix}`);
  },

  async createPlan(payload) {
    return csrfPost(API.COMPUTE_SAVINGS_PLANS, payload);
  },

  async attachVault(planId, payload) {
    return csrfPost(`${API.COMPUTE_SAVINGS_PLANS}/${planId}/vault`, payload);
  },

  async refreshVaultBalance(planId) {
    return csrfPost(`${API.COMPUTE_SAVINGS_PLANS}/${planId}/vault/balance/refresh`);
  },

  async verifyContribution(planId, payload) {
    return csrfPost(`${API.COMPUTE_SAVINGS_PLANS}/${planId}/contributions/verify`, payload);
  },

  async prepareWithdrawal(planId, payload) {
    return csrfPost(`${API.COMPUTE_SAVINGS_PLANS}/${planId}/withdrawals/prepare`, payload);
  },

  async confirmWithdrawal(planId, ledgerEntryId, txHash) {
    return csrfPost(
      `${API.COMPUTE_SAVINGS_PLANS}/${planId}/withdrawals/${ledgerEntryId}/confirm`,
      { txHash }
    );
  },

  async quoteShroudCu(planId, amountUsd) {
    return csrfPost(`${API.COMPUTE_SAVINGS_PLANS}/${planId}/shroud/quote`, { amountUsd });
  },

  async purchaseShroudCu(planId, payload) {
    return csrfPost(`${API.COMPUTE_SAVINGS_PLANS}/${planId}/shroud/purchase`, payload);
  },

  async runShroudInference(planId, payload) {
    return csrfPost(`${API.COMPUTE_SAVINGS_PLANS}/${planId}/shroud/inference`, payload);
  },

  async listLedger(planId, { limit = 50, type = null } = {}) {
    const params = new URLSearchParams();
    params.set('limit', String(limit));
    if (type) params.set('type', type);
    return jsonFetch(`${API.COMPUTE_SAVINGS_PLANS}/${planId}/ledger?${params.toString()}`);
  },

  async reconcile(planId) {
    return csrfPost(`${API.COMPUTE_SAVINGS_PLANS}/${planId}/reconcile`);
  },

  async refreshKyc(planId) {
    return csrfPost(`${API.COMPUTE_SAVINGS_PLANS}/${planId}/kyc/refresh`);
  },

  async getMonthlyUsage(planId) {
    return jsonFetch(`${API.COMPUTE_SAVINGS_PLANS}/${planId}/usage/month`);
  },

  async setGuardians(planId, guardians) {
    const csrfHeaders = await CsrfService.getHeaders();
    return jsonFetch(`${API.COMPUTE_SAVINGS_PLANS}/${planId}/guardians`, {
      method: 'PUT',
      headers: csrfHeaders,
      body: JSON.stringify({ guardians })
    });
  },

  async listApprovals(planId, { status = null, limit = 50 } = {}) {
    const params = new URLSearchParams();
    if (status) params.set('status', status);
    if (limit) params.set('limit', String(limit));
    const suffix = params.toString() ? `?${params.toString()}` : '';
    return jsonFetch(`${API.COMPUTE_SAVINGS_PLANS}/${planId}/approvals${suffix}`);
  },

  async requestApproval(planId, payload) {
    return csrfPost(`${API.COMPUTE_SAVINGS_PLANS}/${planId}/approvals`, payload);
  },

  async decideApproval(planId, approvalId, decision, note) {
    return csrfPost(
      `${API.COMPUTE_SAVINGS_PLANS}/${planId}/approvals/${approvalId}/decide`,
      { decision, note }
    );
  },

  async cancelApproval(planId, approvalId) {
    return csrfPost(
      `${API.COMPUTE_SAVINGS_PLANS}/${planId}/approvals/${approvalId}/cancel`
    );
  },

  async transitionLifecycle(planId, target, reason) {
    return csrfPost(`${API.COMPUTE_SAVINGS_PLANS}/${planId}/lifecycle`, {
      target,
      reason
    });
  },

  async adminAdjustment(planId, payload) {
    return csrfPost(
      `${API.COMPUTE_SAVINGS_PLANS}/${planId}/admin/adjustment`,
      payload
    );
  }
};

export default ComputeSavingsService;
