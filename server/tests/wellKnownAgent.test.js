import { describe, it, expect, beforeEach } from '@jest/globals';
import request from 'supertest';
import express from 'express';
import wellKnownAgentRoutes from '../routes/wellKnownAgent.js';

describe('Well-known agent discovery routes', () => {
  let app;

  beforeEach(() => {
    app = express();
    app.use(wellKnownAgentRoutes);
  });

  it('GET /.well-known/api-catalog returns RFC 9727 linkset+json', async () => {
    const res = await request(app).get('/.well-known/api-catalog').expect(200);

    expect(res.headers['content-type']).toMatch(/application\/linkset\+json/);
    expect(res.body.linkset).toHaveLength(1);
    expect(res.body.linkset[0].anchor).toMatch(/^https:\/\//);
    expect(res.body.linkset[0]['service-desc'][0].href).toMatch(/openapi\.json$/);
    expect(res.body.linkset[0]['service-doc'][0].href).toMatch(/\/api\/docs$/);
    expect(res.body.linkset[0].status[0].href).toMatch(/\/api\/health$/);
  });

  it('GET /.well-known/oauth-protected-resource returns JSON', async () => {
    const res = await request(app)
      .get('/.well-known/oauth-protected-resource')
      .expect(200);

    expect(res.body.resource).toMatch(/^https:\/\//);
    expect(Array.isArray(res.body.authorization_servers)).toBe(true);
    expect(Array.isArray(res.body.scopes_supported)).toBe(true);
  });

  it('GET /.well-known/mcp/server-card.json returns serverInfo and transport', async () => {
    const res = await request(app)
      .get('/.well-known/mcp/server-card.json')
      .expect(200);

    expect(res.body.serverInfo?.name).toBeTruthy();
    expect(res.body.transport?.url).toMatch(/^https:\/\//);
  });

  it('GET /.well-known/agent-skills/index.json includes sha256 and skills', async () => {
    const res = await request(app)
      .get('/.well-known/agent-skills/index.json')
      .expect(200);

    expect(res.body.$schema).toBeTruthy();
    expect(res.body.skills).toHaveLength(1);
    expect(res.body.skills[0].sha256).toMatch(/^[a-f0-9]{64}$/);
    expect(res.body.skills[0].url).toMatch(/heir-platform-overview\.md$/);
  });
});
