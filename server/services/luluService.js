import { createLogger } from '../utils/logger.js';

const logger = createLogger('LuluService');

class LuluService {
  constructor() {
    this.baseUrl = process.env.LULU_API_URL
      || (process.env.NODE_ENV === 'production'
        ? 'https://api.lulu.com'
        : 'https://api.sandbox.lulu.com');
    this.clientKey = process.env.LULU_CLIENT_KEY;
    this.clientSecret = process.env.LULU_CLIENT_SECRET;
    this.accessToken = null;
    this.tokenExpiry = null;
  }

  /**
   * Authenticate with Lulu using OAuth2 client_credentials grant.
   * Caches the token until expiry.
   */
  async authenticate() {
    if (this.accessToken && this.tokenExpiry && Date.now() < this.tokenExpiry) {
      return this.accessToken;
    }

    if (!this.clientKey || !this.clientSecret) {
      throw new Error('Lulu API credentials not configured. Set LULU_CLIENT_KEY and LULU_CLIENT_SECRET.');
    }

    const authUrl = `${this.baseUrl}/auth/realms/glasstree/protocol/openid-connect/token`;
    const credentials = Buffer.from(`${this.clientKey}:${this.clientSecret}`).toString('base64');

    const response = await fetch(authUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Authorization': `Basic ${credentials}`
      },
      body: 'grant_type=client_credentials'
    });

    if (!response.ok) {
      const errorBody = await response.text();
      logger.error('Lulu authentication failed', { status: response.status, body: errorBody });
      throw new Error(`Lulu authentication failed: ${response.status}`);
    }

    const data = await response.json();
    this.accessToken = data.access_token;
    // Expire 60 seconds early to avoid edge cases
    this.tokenExpiry = Date.now() + (data.expires_in - 60) * 1000;

    logger.info('Lulu authentication successful', { expiresIn: data.expires_in });
    return this.accessToken;
  }

  /**
   * Make an authenticated API request to Lulu.
   */
  async request(method, path, body) {
    const token = await this.authenticate();

    const options = {
      method,
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    };

    if (body) {
      options.body = JSON.stringify(body);
    }

    const url = `${this.baseUrl}${path}`;
    const response = await fetch(url, options);

    if (!response.ok) {
      const errorBody = await response.text();
      logger.error('Lulu API request failed', { method, path, status: response.status, body: errorBody });
      throw new Error(`Lulu API error ${response.status}: ${errorBody}`);
    }

    return response.json();
  }

  async listWebhooks() {
    const result = await this.request('GET', '/webhooks/');
    return result.results || [];
  }

  async createWebhook({ url, topics = ['PRINT_JOB_STATUS_CHANGED'] }) {
    const result = await this.request('POST', '/webhooks/', {
      url,
      topics
    });
    logger.info('Lulu webhook created', { webhookId: result.id, url, topics });
    return result;
  }

  async updateWebhook(webhookId, payload) {
    const result = await this.request('PATCH', `/webhooks/${webhookId}/`, payload);
    logger.info('Lulu webhook updated', { webhookId, payload });
    return result;
  }

  async testWebhookSubmission(webhookId, topic = 'PRINT_JOB_STATUS_CHANGED') {
    const result = await this.request('POST', `/webhooks/${webhookId}/test-submission/${topic}/`);
    logger.info('Lulu webhook test submitted', { webhookId, topic });
    return result;
  }

  async ensureWebhook({ url, topics = ['PRINT_JOB_STATUS_CHANGED'] }) {
    const webhooks = await this.listWebhooks();
    const existingByUrl = webhooks.find((hook) => hook.url === url);

    if (existingByUrl) {
      const needsUpdate = !existingByUrl.is_active
        || JSON.stringify([...(existingByUrl.topics || [])].sort()) !== JSON.stringify([...(topics || [])].sort());

      if (needsUpdate) {
        const updated = await this.updateWebhook(existingByUrl.id, {
          url,
          topics,
          is_active: true
        });
        return { action: 'updated', webhook: updated };
      }

      return { action: 'unchanged', webhook: existingByUrl };
    }

    const created = await this.createWebhook({ url, topics });
    return { action: 'created', webhook: created };
  }

  /**
   * Calculate the cost of a print job before placing the order.
   */
  async calculateCost({ podPackageId, pageCount, quantity, shippingAddress, shippingLevel }) {
    const body = {
      line_items: [{
        pod_package_id: podPackageId,
        page_count: pageCount,
        quantity: quantity || 1
      }],
      shipping_address: {
        country_code: shippingAddress.countryCode || 'US',
        state_code: shippingAddress.stateProvince || undefined,
        postcode: shippingAddress.postalCode || undefined
      },
      shipping_level: shippingLevel || 'MAIL'
    };

    const result = await this.request('POST', '/print-job-cost-calculations/', body);

    logger.info('Lulu cost calculation', {
      podPackageId,
      pageCount,
      quantity,
      totalCost: result.total_cost_incl_tax
    });

    return {
      totalCost: result.total_cost_incl_tax,
      totalCostExclTax: result.total_cost_excl_tax,
      shippingCost: result.shipping_cost,
      lineItems: result.line_item_costs,
      currency: result.currency || 'USD'
    };
  }

  /**
   * Create a print job (order) with Lulu.
   */
  async createPrintJob({
    interiorUrl,
    coverUrl,
    podPackageId,
    pageCount,
    quantity,
    lineItems,
    shippingAddress,
    shippingLevel,
    contactEmail,
    externalId
  }) {
    const normalizedLineItems = Array.isArray(lineItems) && lineItems.length > 0
      ? lineItems.map((item, index) => ({
          external_id: item.externalId || `${externalId}-item-${index + 1}`,
          printable_normalization: {
            cover: { source_url: item.coverUrl },
            interior: { source_url: item.interiorUrl }
          },
          pod_package_id: item.podPackageId,
          quantity: item.quantity || 1,
          title: item.title || 'My Life, My Legacy'
        }))
      : [{
          external_id: `${externalId}-item-1`,
          printable_normalization: {
            cover: { source_url: coverUrl },
            interior: { source_url: interiorUrl }
          },
          pod_package_id: podPackageId,
          quantity: quantity || 1,
          title: 'My Life, My Legacy'
        }];

    const body = {
      contact_email: contactEmail,
      external_id: externalId,
      line_items: normalizedLineItems,
      production_delay: 120, // 2 min delay to allow cancellation
      shipping_address: {
        name: shippingAddress.name,
        street1: shippingAddress.street1,
        street2: shippingAddress.street2 || undefined,
        city: shippingAddress.city,
        state_code: shippingAddress.stateProvince || undefined,
        country_code: shippingAddress.countryCode || 'US',
        postcode: shippingAddress.postalCode,
        phone_number: shippingAddress.phone || undefined
      },
      shipping_level: shippingLevel || 'MAIL'
    };

    const result = await this.request('POST', '/print-jobs/', body);

    logger.info('Lulu print job created', {
      printJobId: result.id,
      externalId,
      status: result.status?.name
    });

    return {
      printJobId: result.id,
      lineItemId: result.line_items?.[0]?.id,
      lineItems: (result.line_items || []).map((item) => ({
        id: item.id,
        externalId: item.external_id
      })),
      status: LuluService.normalizeStatus(result.status?.name),
      shippingAddress: result.shipping_address,
      estimatedShipDate: result.estimated_shipping_dates
    };
  }

  /**
   * Get the status of a print job.
   */
  async getPrintJobStatus(printJobId) {
    const result = await this.request('GET', `/print-jobs/${printJobId}/`);

    return {
      printJobId: result.id,
      status: LuluService.normalizeStatus(result.status?.name),
      statusMessages: result.status?.messages,
      trackingUrls: result.line_items?.flatMap(item =>
        item.tracking_urls || []
      ) || [],
      estimatedShipDate: result.estimated_shipping_dates
    };
  }

  /**
   * Cancel a print job (only within the production delay window).
   */
  async cancelPrintJob(printJobId) {
    await this.request('DELETE', `/print-jobs/${printJobId}/`);
    logger.info('Lulu print job canceled', { printJobId });
    return { canceled: true };
  }

  /**
   * Determine the pod_package_id from book type.
   */
  static getPodPackageId(bookType) {
    const packages = {
      softcover: '0850X1100FCSTDPB060UW444MXX',
      hardcover: '0850X1100FCSTDCW060UW444GXX'
    };
    return packages[bookType] || packages.softcover;
  }

  /**
   * Calculate spine width in inches based on page count.
   * Uses Lulu's formula for PB060UW (60# uncoated white) paper.
   */
  static calculateSpineWidth(pageCount) {
    return (pageCount / 444) + 0.06;
  }

  static normalizeStatus(status) {
    if (!status || typeof status !== 'string') return 'created';
    return status.trim().toLowerCase();
  }

  /**
   * Check if Lulu is configured.
   */
  static isConfigured() {
    return !!(process.env.LULU_CLIENT_KEY && process.env.LULU_CLIENT_SECRET);
  }

  getStatus() {
    return {
      configured: LuluService.isConfigured(),
      baseUrl: this.baseUrl,
      hasCachedToken: Boolean(this.accessToken && this.tokenExpiry && Date.now() < this.tokenExpiry)
    };
  }
}

export default new LuluService();
