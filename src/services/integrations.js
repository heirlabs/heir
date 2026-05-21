export const getIntegrationsAuthHeaders = (headers = {}) => {
  if (typeof window === 'undefined') {
    return headers;
  }

  const token = localStorage.getItem('heir_jwt');
  if (!token) {
    return headers;
  }

  return {
    ...headers,
    Authorization: `Bearer ${token}`
  };
};
