/**
 * Thin facade for Logto Management API used by OAuth Dynamic Client Registration.
 * Reuses M2M credentials from logtoService.js.
 */

import LogtoService from './logtoService.js';

/**
 * @returns {boolean}
 */
export function isLogtoManagementConfigured() {
  return !!(
    process.env.LOGTO_ENDPOINT &&
    process.env.LOGTO_MANAGEMENT_API_APP_ID &&
    process.env.LOGTO_MANAGEMENT_API_APP_SECRET
  );
}

/**
 * @param {object} payload - Logto application create body
 * @returns {Promise<object>}
 */
export async function createApplication(payload) {
  return LogtoService.createOidcApplication(payload);
}
