import { afterEach, describe, expect, jest, test } from '@jest/globals';
import axios from 'axios';
import healthMonitor from '../services/healthMonitor.js';

describe('health monitor', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('marks a payload-reported degraded service as degraded even with HTTP 200', async () => {
    jest.spyOn(axios, 'get').mockResolvedValue({
      status: 200,
      data: { status: 'degraded' }
    });

    const result = await healthMonitor.checkService({
      name: 'Memoir Book',
      url: 'https://example.com/api/health/memoir-book',
      expectedStatus: 200,
      payloadStatus: true
    });

    expect(result.status).toBe('degraded');
    expect(result.message).toContain('degraded');
  });

  test('marks a payload-reported unhealthy service as down', async () => {
    jest.spyOn(axios, 'get').mockResolvedValue({
      status: 200,
      data: { status: 'error' }
    });

    const result = await healthMonitor.checkService({
      name: 'Database',
      url: 'https://example.com/api/health/ready',
      expectedStatus: 200,
      payloadStatus: true
    });

    expect(result.status).toBe('down');
    expect(result.message).toContain('unhealthy');
  });
});
