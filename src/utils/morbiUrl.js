/**
 * Morbi API base URL normalization and validation.
 * Used by MorbiChat and StatusH200 to ensure only safe http(s) URLs are used for fetch.
 */

/**
 * Normalize and validate a Morbi API base URL.
 * - Trims and strips trailing slash.
 * - Allows only http: or https: protocols.
 * - Rejects empty, non-URL strings, and dangerous protocols (e.g. javascript:, data:).
 * @param {string} [url] - Raw URL from env or default
 * @returns {string} Normalized URL without trailing slash, or '' if invalid
 */
export function normalizeMorbiBaseUrl(url) {
  const raw = (url || '').trim();
  if (!raw) return '';
  const normalized = raw.endsWith('/') ? raw.slice(0, -1) : raw;
  try {
    const parsed = new URL(normalized);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return '';
    if (!parsed.hostname || parsed.hostname.length === 0) return '';
    return normalized;
  } catch {
    return '';
  }
}
