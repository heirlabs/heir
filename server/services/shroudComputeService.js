import { createLogger } from '../utils/logger.js';

const logger = createLogger('ShroudComputeService');

/**
 * Shroud is the confidential AI compute partner.
 *
 *   API base    : SHROUD_API_BASE (default https://shroud.us)
 *   API key env : SHROUD_API_KEY (must be prefixed shroud_dev_/shroud_stage_/shroud_prod_)
 *   USD/CU      : SHROUD_USD_PER_CU (operator-tunable estimate)
 *
 * The OpenAI-compatible chat completions endpoint at /v1/chat/completions returns
 * standard usage.{prompt,completion,total}_tokens. Shroud's actual CU pricing for AI
 * inference is model+token-priced; we estimate it via a per-1k-token rate that
 * operators can tune via env, and reconcile with usage analytics during scheduled
 * reconciliation.
 *
 * Contract assumptions we depend on (verified against the public docs):
 *   - Every successful chat completion response includes an `id` string. The caller
 *     `computeSavingsService.runShroudInference` refuses to record usage without it
 *     because the id is the dedup anchor for ledger writes; without it, retries
 *     would double-debit. If Shroud ever drops the field, every inference call will
 *     surface a SHROUD_MISSING_REQUEST_ID 502 instead of silently double-spending.
 *   - The OpenAI-compatible API does NOT support client-supplied idempotency keys
 *     today, so HEIR cannot enforce true exactly-once semantics across the
 *     `Shroud-charges` <-> `our-DB-saves` boundary. The reconciler with
 *     SHROUD_USAGE_PATH configured is the safety net for the partial-failure window.
 *
 * https://shroud.us/docs/openai-api.html
 * https://shroud.us/docs/authentication.html
 */

const ENV_PREFIXES = { dev: 'shroud_dev_', stage: 'shroud_stage_', prod: 'shroud_prod_' };
const DEFAULT_BASE = 'https://shroud.us';
const DEFAULT_USD_PER_CU = 0.02;
const DEFAULT_CU_PER_1K_TOKENS = 1.0;
const QUOTE_TTL_MS = 5 * 60 * 1000;

function fail(message, statusCode = 400, extra = {}) {
  const err = new Error(message);
  err.statusCode = statusCode;
  Object.assign(err, extra);
  return err;
}

function detectEnvironment(key) {
  if (!key) return 'unknown';
  for (const [env, prefix] of Object.entries(ENV_PREFIXES)) {
    if (key.startsWith(prefix)) return env;
  }
  return 'unknown';
}

class ShroudComputeService {
  constructor() {
    this.baseUrl = (process.env.SHROUD_API_BASE || DEFAULT_BASE).replace(/\/$/, '');
    this.apiKey = process.env.SHROUD_API_KEY || null;
    this.environment = detectEnvironment(this.apiKey);
    this.usdPerCu = Number(process.env.SHROUD_USD_PER_CU) || DEFAULT_USD_PER_CU;
    this.cuPer1kTokens = Number(process.env.SHROUD_CU_PER_1K_TOKENS) || DEFAULT_CU_PER_1K_TOKENS;
    if (!this.apiKey) {
      logger.warn('SHROUD_API_KEY not configured - Shroud compute features disabled');
    }
  }

  isAvailable() {
    return Boolean(this.apiKey);
  }

  ensureAvailable() {
    if (!this.isAvailable()) {
      throw fail('Shroud compute service not configured', 503, { code: 'SHROUD_UNCONFIGURED' });
    }
  }

  authHeaders() {
    return {
      Authorization: `Bearer ${this.apiKey}`,
      'Content-Type': 'application/json',
      Accept: 'application/json'
    };
  }

  /**
   * Quote how many CU a USD amount buys at the configured rate. Quote is
   * short-lived; long-term projections must always be labeled estimates.
   */
  quoteCu({ amountUsd }) {
    if (!Number.isFinite(amountUsd) || amountUsd <= 0) {
      throw fail('amountUsd must be positive finite number', 400);
    }
    const cuQuoted = Number((amountUsd / this.usdPerCu).toFixed(4));
    return {
      amountUsd,
      cuQuoted,
      usdPerCu: this.usdPerCu,
      expiresAt: new Date(Date.now() + QUOTE_TTL_MS).toISOString(),
      isEstimate: true,
      note:
        'CU pricing is configured locally and may differ from final Shroud workspace billing. Reconcile via Shroud Dashboard or scheduled reconciliation.'
    };
  }

  estimateCuForTokens(totalTokens) {
    if (!Number.isFinite(totalTokens) || totalTokens < 0) return 0;
    return Number(((totalTokens / 1000) * this.cuPer1kTokens).toFixed(4));
  }

  cuToUsd(cu) {
    return Number((cu * this.usdPerCu).toFixed(4));
  }

  /** Internal fetch wrapper that translates network/status errors to typed errors. */
  async _request(path, init = {}) {
    this.ensureAvailable();
    const url = `${this.baseUrl}${path}`;
    let response;
    try {
      response = await fetch(url, { ...init, headers: this.authHeaders() });
    } catch (error) {
      throw fail(`Shroud unreachable: ${error.message}`, 503);
    }
    if (response.status === 401) {
      throw fail('Shroud rejected the API key', 502, { code: 'SHROUD_UNAUTHORIZED' });
    }
    if (response.status === 429) {
      throw fail('Shroud rate-limited or CU exhausted', 429, { code: 'SHROUD_RATE_LIMIT' });
    }
    if (!response.ok) {
      const text = await response.text().catch(() => '');
      throw fail(
        `Shroud ${init.method || 'GET'} ${path} failed: ${response.status} ${text}`,
        response.status >= 500 ? 502 : response.status
      );
    }
    return response;
  }

  /** GET /v1/models */
  async listModels() {
    const response = await this._request('/v1/models');
    const json = await response.json();
    return json.data || [];
  }

  /**
   * POST /v1/chat/completions on Shroud's OpenAI-compatible endpoint and report
   * usage metadata + estimated CU/USD spend. Message content is intentionally not
   * persisted by this service.
   */
  async chatCompletion({ model, messages, maxTokens = 512, temperature = 0.7 }) {
    if (!model) throw fail('model required', 400);
    if (!Array.isArray(messages) || messages.length === 0) {
      throw fail('messages required', 400);
    }

    const response = await this._request('/v1/chat/completions', {
      method: 'POST',
      body: JSON.stringify({
        model,
        messages,
        max_tokens: maxTokens,
        temperature,
        stream: false
      })
    });
    const json = await response.json();
    const usage = json.usage || {};
    const promptTokens = usage.prompt_tokens || 0;
    const completionTokens = usage.completion_tokens || 0;
    const totalTokens = usage.total_tokens || promptTokens + completionTokens;
    const cuEstimated = this.estimateCuForTokens(totalTokens);

    return {
      requestId: json.id || null,
      model: json.model || model,
      choice: json.choices?.[0]?.message || null,
      finishReason: json.choices?.[0]?.finish_reason || null,
      usage: { promptTokens, completionTokens, totalTokens },
      cuEstimated,
      usdEstimated: this.cuToUsd(cuEstimated),
      isEstimate: true,
      receivedAt: new Date().toISOString()
    };
  }

  /**
   * Record a prepaid CU reservation. Shroud handles workspace billing on its own
   * side; HEIR records the conversion in its ledger and optionally notifies a
   * partner billing webhook (`SHROUD_PURCHASE_WEBHOOK`). Webhook errors are logged
   * but do not fail the reservation.
   */
  async recordCuReservation({ planId, amountUsd, externalReference = null }) {
    this.ensureAvailable();
    const cu = this.quoteCu({ amountUsd });
    const webhook = process.env.SHROUD_PURCHASE_WEBHOOK;

    // Default state: no webhook configured -> partner side was not notified, but we
    // still record the local reservation. Callers SHOULD inspect partnerWebhookOk
    // when storing the reservation in their ledger so support can spot orphans.
    let partnerResponse = null;
    let partnerWebhookOk = null;
    let partnerWebhookError = null;
    if (webhook) {
      try {
        const response = await fetch(webhook, {
          method: 'POST',
          headers: this.authHeaders(),
          body: JSON.stringify({
            planId,
            amountUsd,
            cuQuoted: cu.cuQuoted,
            externalReference
          })
        });
        if (response.ok) {
          partnerResponse = await response.json().catch(() => null);
          partnerWebhookOk = true;
        } else {
          partnerWebhookOk = false;
          partnerWebhookError = `status ${response.status}`;
          const text = await response.text().catch(() => '');
          logger.warn('Shroud purchase webhook returned non-OK', {
            status: response.status,
            body: text.slice(0, 200)
          });
        }
      } catch (error) {
        partnerWebhookOk = false;
        partnerWebhookError = error.message;
        logger.warn('Shroud purchase webhook call failed', { error: error.message });
      }
    }
    return {
      ...cu,
      planId,
      externalReference,
      partnerResponse,
      partnerWebhookConfigured: Boolean(webhook),
      partnerWebhookOk,
      partnerWebhookError
    };
  }

  /**
   * Optional usage snapshot for reconciliation. Returns null when not configured
   * or when the upstream call fails (the reconciler degrades gracefully).
   */
  async fetchUsageSnapshot() {
    if (!this.isAvailable()) return null;
    const path = process.env.SHROUD_USAGE_PATH;
    if (!path) return null;
    try {
      const response = await fetch(`${this.baseUrl}${path}`, {
        method: 'GET',
        headers: this.authHeaders()
      });
      if (!response.ok) {
        logger.warn('Shroud usage snapshot returned non-OK', { status: response.status });
        return null;
      }
      const json = await response.json();
      return { fetchedAt: new Date().toISOString(), data: json };
    } catch (error) {
      logger.warn('Shroud usage snapshot failed', { error: error.message });
      return null;
    }
  }
}

const shroudComputeService = new ShroudComputeService();
export default shroudComputeService;
export { detectEnvironment, ENV_PREFIXES };
