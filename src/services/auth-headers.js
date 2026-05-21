const TOKEN_KEYS = ['token', 'authToken'];

export function getAuthHeaders({ includeContentType = false } = {}) {
  let token;
  for (const key of TOKEN_KEYS) {
    token = localStorage.getItem(key);
    if (token) break;
  }

  const headers = {};
  if (token) headers['Authorization'] = `Bearer ${token}`;
  if (includeContentType) headers['Content-Type'] = 'application/json';
  return headers;
}
