import { jest, describe, it, expect, beforeEach } from '@jest/globals';
import request from 'supertest';
import express from 'express';

const createApplicationMock = jest.fn();
const isConfiguredMock = jest.fn();

jest.unstable_mockModule('../services/logtoManagement.js', () => ({
  createApplication: (...args) => createApplicationMock(...args),
  isLogtoManagementConfigured: () => isConfiguredMock(),
}));

jest.unstable_mockModule('../utils/logger.js', () => ({
  createLogger: () => ({
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
    debug: jest.fn(),
  }),
}));

const { default: oauthRegisterRouter } = await import('../routes/oauthRegister.js');

function createApp() {
  const app = express();
  app.use(express.json());
  app.use('/oauth', oauthRegisterRouter);
  return app;
}

describe('POST /oauth/register (RFC 7591 DCR proxy)', () => {
  let app;

  beforeEach(() => {
    jest.clearAllMocks();
    process.env.OAUTH_REGISTER_MAX_PER_HOUR = '1000';
    app = createApp();
    isConfiguredMock.mockReturnValue(true);
  });

  it('returns 400 when redirect_uris is missing', async () => {
    const res = await request(app).post('/oauth/register').send({ client_name: 'x' });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('invalid_redirect_uri');
  });

  it('returns 400 for non-https redirect (non-localhost)', async () => {
    const res = await request(app)
      .post('/oauth/register')
      .send({ redirect_uris: ['http://evil.com/cb'], client_name: 'bad' });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('invalid_redirect_uri');
  });

  it('returns 400 for unsupported grant_type', async () => {
    const res = await request(app)
      .post('/oauth/register')
      .send({
        redirect_uris: ['https://client.example/cb'],
        grant_types: ['client_credentials'],
      });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('invalid_client_metadata');
  });

  it('returns 503 when Logto Management is not configured', async () => {
    isConfiguredMock.mockReturnValue(false);
    const res = await request(app)
      .post('/oauth/register')
      .send({ redirect_uris: ['https://client.example/cb'] });
    expect(res.status).toBe(503);
    expect(res.body.error).toBe('server_error');
    expect(createApplicationMock).not.toHaveBeenCalled();
  });

  it('returns 201 with RFC 7591 fields on success (public client)', async () => {
    createApplicationMock.mockResolvedValue({
      id: 'app123',
      secret: 'logto-app-secret',
      oidcClientMetadata: { redirectUris: ['https://client.example/cb'] },
    });

    const res = await request(app)
      .post('/oauth/register')
      .send({
        client_name: 'Test Agent',
        redirect_uris: ['https://client.example/cb'],
        token_endpoint_auth_method: 'none',
      });

    expect(res.status).toBe(201);
    expect(res.body.client_id).toBe('app123');
    expect(res.body.redirect_uris).toEqual(['https://client.example/cb']);
    expect(res.body.grant_types).toEqual(['authorization_code', 'refresh_token']);
    expect(res.body.response_types).toEqual(['code']);
    expect(res.body.token_endpoint_auth_method).toBe('none');
    expect(res.body.client_secret).toBeUndefined();
    expect(res.body.registration_access_token).toBe('logto-app-secret');

    expect(createApplicationMock).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'SPA',
        name: 'DCR: Test Agent',
        oidcClientMetadata: {
          redirectUris: ['https://client.example/cb'],
          postLogoutRedirectUris: [],
        },
      }),
    );
  });

  it('returns 201 with client_secret for confidential client', async () => {
    createApplicationMock.mockResolvedValue({
      id: 'app456',
      secret: 'confidential-secret',
      oidcClientMetadata: { redirectUris: ['https://client.example/cb'] },
    });

    const res = await request(app)
      .post('/oauth/register')
      .send({
        redirect_uris: ['https://client.example/cb'],
        token_endpoint_auth_method: 'client_secret_post',
      });

    expect(res.status).toBe(201);
    expect(res.body.client_secret).toBe('confidential-secret');
    expect(res.body.client_secret_expires_at).toBe(0);
    expect(createApplicationMock).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'Traditional' }),
    );
  });

  it('returns 502 when Logto createApplication throws', async () => {
    createApplicationMock.mockRejectedValue(new Error('Management API error: 401'));

    const res = await request(app)
      .post('/oauth/register')
      .send({ redirect_uris: ['https://client.example/cb'] });

    expect(res.status).toBe(502);
    expect(res.body.error).toBe('server_error');
  });

  it('handles OPTIONS /oauth/register', async () => {
    const res = await request(app).options('/oauth/register');
    expect(res.status).toBe(204);
  });
});
