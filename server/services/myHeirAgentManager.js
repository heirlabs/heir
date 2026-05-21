const MYHEIR_ELIZA_SERVER_URL =
  process.env.ELIZA_SERVER_URL_MYHEIR || process.env.ELIZA_SERVER_URL;
const MYHEIR_ELIZA_SERVER_AUTH_TOKEN =
  process.env.ELIZA_SERVER_AUTH_TOKEN_MYHEIR || process.env.ELIZA_SERVER_AUTH_TOKEN;

// Configuration constants
const REQUEST_TIMEOUT_MS = parseInt(process.env.ELIZA_REQUEST_TIMEOUT_MS) || 10000;
const JOB_TIMEOUT_MS = parseInt(process.env.ELIZA_JOB_TIMEOUT_MS) || 20000;

const buildHeaders = (extra = {}) => {
  const headers = { 'Content-Type': 'application/json', ...extra };
  if (MYHEIR_ELIZA_SERVER_AUTH_TOKEN) {
    headers['X-API-KEY'] = MYHEIR_ELIZA_SERVER_AUTH_TOKEN;
  }
  return headers;
};

const requestEliza = async (path, options = {}) => {
  if (!MYHEIR_ELIZA_SERVER_URL) {
    throw new Error('ELIZA_SERVER_URL_MYHEIR is not configured');
  }
  
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  
  try {
    const response = await fetch(`${MYHEIR_ELIZA_SERVER_URL}${path}`, {
      ...options,
      headers: buildHeaders(options.headers || {}),
      signal: controller.signal,
    });
    clearTimeout(timeoutId);
    
    let data;
    try {
      data = await response.json();
    } catch (parseError) {
      if (response.ok) {
        throw new Error('ElizaOS response was not valid JSON');
      }
      data = {};
    }
    if (!response.ok) {
      const message = data?.error?.message || data?.error || response.statusText;
      throw new Error(message || 'ElizaOS request failed');
    }
    return data;
  } catch (error) {
    clearTimeout(timeoutId);
    if (error.name === 'AbortError') {
      throw new Error('ElizaOS request timed out');
    }
    throw error;
  }
};

export const ensureMyHeirAgent = async ({ user, character }) => {
  if (!user) {
    throw new Error('User is required to provision agent');
  }

  if (!character) {
    throw new Error('Character configuration is required');
  }

  // Check if ElizaOS is available
  if (!MYHEIR_ELIZA_SERVER_URL) {
    console.log('[MyHeirAgent] ElizaOS not configured, skipping agent creation');
    throw new Error('ElizaOS server URL not configured - agent creation unavailable');
  }

  try {
    if (user.agentId) {
      await requestEliza(`/api/agents/${user.agentId}`, {
        method: 'PATCH',
        body: JSON.stringify(character),
      });
      await requestEliza(`/api/agents/${user.agentId}/start`, { method: 'POST' });
      return user.agentId;
    }

    const created = await requestEliza('/api/agents', {
      method: 'POST',
      body: JSON.stringify({ characterJson: character }),
    });
    const agentId = created?.data?.id;
    if (!agentId) {
      throw new Error('Failed to create MyHeir agent - no agent ID returned');
    }
    user.agentId = agentId;
    await user.save();
    await requestEliza(`/api/agents/${agentId}/start`, { method: 'POST' });
    return agentId;
  } catch (error) {
    console.error('[MyHeirAgent] Agent operation failed:', error.message);
    throw new Error(`Agent creation failed: ${error.message}`);
  }
};

const waitForJobResult = async (jobId, { timeoutMs = JOB_TIMEOUT_MS, intervalMs = 1000 } = {}) => {
  const startedAt = Date.now();
  while (Date.now() - startedAt < timeoutMs) {
    const job = await requestEliza(`/api/messaging/jobs/${jobId}`, { method: 'GET' });
    if (job.status === 'completed') {
      return job.result;
    }
    if (job.status === 'failed' || job.status === 'timeout') {
      throw new Error(job.error || 'MyHeir job failed');
    }
    await new Promise((resolve) => setTimeout(resolve, intervalMs));
  }
  throw new Error('MyHeir job timed out waiting for response');
};

export const sendMyHeirMessage = async ({ agentId, userId, content, metadata }) => {
  if (!agentId) {
    throw new Error('Agent ID is required to send message');
  }
  if (!userId) {
    throw new Error('User ID is required to send message');
  }
  const response = await requestEliza('/api/messaging/jobs', {
    method: 'POST',
    body: JSON.stringify({
      agentId,
      userId,
      content,
      metadata,
    }),
  });
  const jobId = response.jobId;
  if (!jobId) {
    throw new Error('MyHeir job could not be created');
  }
  return waitForJobResult(jobId);
};
