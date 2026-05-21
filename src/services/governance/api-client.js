import { API } from '../../config';
import { CsrfService } from '../csrf';

const GOVERNANCE_API = `${API.URL}/api/governance`;

export async function apiRequest(method, path, body = null) {
  const csrfHeaders = await CsrfService.getHeaders();
  const options = {
    method,
    headers: { 'Content-Type': 'application/json', ...csrfHeaders },
    credentials: 'include',
  };
  if (body) options.body = JSON.stringify(body);
  const response = await fetch(`${GOVERNANCE_API}${path}`, options);
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || `Request failed: ${response.status}`);
  return data;
}
