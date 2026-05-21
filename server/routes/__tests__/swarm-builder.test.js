import request from 'supertest';
import express from 'express';
import { vi } from 'vitest';
import swarmBuilderRoutes from '../swarm-builder.js';
import SwarmConfiguration from '../../models/SwarmConfiguration.js';

// Mock dependencies
vi.mock('../../middleware/auth.js', () => ({
  verifyAuth: (req, res, next) => {
    req.user = { _id: 'test-user-id' };
    next();
  }
}));

vi.mock('../../models/SwarmConfiguration.js');
vi.mock('../../utils/logger.js', () => ({
  createLogger: () => ({
    info: vi.fn(),
    error: vi.fn(),
    warn: vi.fn()
  })
}));

const app = express();
app.use(express.json());
app.use('/api/swarm/builder', swarmBuilderRoutes);

describe('Swarm Builder API', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('POST /create', () => {
    // Happy path
    test('creates swarm configuration with valid data', async () => {
      const validSwarmData = {
        name: 'Test Swarm',
        description: 'Test swarm description',
        selectedAgents: [
          { id: 'agent1', name: 'Agent 1', role: 'specialist' },
          { id: 'agent2', name: 'Agent 2', role: 'orchestrator' }
        ],
        leadAgent: { id: 'agent2', name: 'Agent 2' },
        branding: {
          primaryColor: '#6366f1',
          accentColor: '#8b5cf6',
          firmName: 'Test Firm'
        }
      };

      SwarmConfiguration.mockImplementation(() => ({
        save: vi.fn().mockResolvedValue({
          id: 'test-swarm-id',
          name: 'Test Swarm',
          agentCount: 2,
          embedUrl: 'https://api.heir.es/api/embed/swarm/test-swarm-id',
          createdAt: new Date()
        })
      }));

      const response = await request(app)
        .post('/api/swarm/builder/create')
        .send(validSwarmData);

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('id');
    });

    // Edge cases and validation
    test('rejects empty selectedAgents array', async () => {
      const invalidData = {
        name: 'Test Swarm',
        selectedAgents: []
      };

      const response = await request(app)
        .post('/api/swarm/builder/create')
        .send(invalidData);

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('At least one agent must be selected');
    });

    test('rejects too many agents (>20)', async () => {
      const tooManyAgents = Array.from({ length: 21 }, (_, i) => ({
        id: `agent${i}`,
        name: `Agent ${i}`,
        role: 'specialist'
      }));

      const invalidData = {
        name: 'Test Swarm',
        selectedAgents: tooManyAgents
      };

      const response = await request(app)
        .post('/api/swarm/builder/create')
        .send(invalidData);

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('Maximum 20 agents allowed per swarm');
    });

    test('rejects invalid agent structure', async () => {
      const invalidData = {
        name: 'Test Swarm',
        selectedAgents: [
          { id: 123, name: null } // Invalid types
        ]
      };

      const response = await request(app)
        .post('/api/swarm/builder/create')
        .send(invalidData);

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('Invalid agent data structure');
    });

    test('rejects invalid color formats', async () => {
      const invalidData = {
        name: 'Test Swarm',
        selectedAgents: [{ id: 'agent1', name: 'Agent 1', role: 'specialist' }],
        branding: {
          primaryColor: 'invalid-color'
        }
      };

      const response = await request(app)
        .post('/api/swarm/builder/create')
        .send(invalidData);

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('Invalid primary color format');
    });

    test('rejects lead agent not in selected agents', async () => {
      const invalidData = {
        name: 'Test Swarm',
        selectedAgents: [{ id: 'agent1', name: 'Agent 1', role: 'specialist' }],
        leadAgent: { id: 'agent2', name: 'Agent 2' } // Not in selected agents
      };

      const response = await request(app)
        .post('/api/swarm/builder/create')
        .send(invalidData);

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('Lead agent must be selected in the agents list');
    });

    // Error handling
    test('handles database save failure', async () => {
      const validData = {
        name: 'Test Swarm',
        selectedAgents: [{ id: 'agent1', name: 'Agent 1', role: 'specialist' }]
      };

      SwarmConfiguration.mockImplementation(() => ({
        save: vi.fn().mockRejectedValue(new Error('Database error'))
      }));

      const response = await request(app)
        .post('/api/swarm/builder/create')
        .send(validData);

      expect(response.status).toBe(500);
      expect(response.body.error).toBe('Failed to create swarm configuration');
    });

    // XSS and injection protection
    test('sanitizes text inputs', async () => {
      const maliciousData = {
        name: '<script>alert("xss")</script>'.repeat(10), // Long malicious input
        description: '<img src=x onerror=alert(1)>'.repeat(20),
        selectedAgents: [{ id: 'agent1', name: 'Agent 1', role: 'specialist' }]
      };

      SwarmConfiguration.mockImplementation(() => ({
        save: vi.fn().mockResolvedValue({
          id: 'test-id',
          name: 'Sanitized Name',
          createdAt: new Date()
        })
      }));

      const response = await request(app)
        .post('/api/swarm/builder/create')
        .send(maliciousData);

      expect(response.status).toBe(201);
      // Verify that constructor was called with sanitized data
      const constructorCall = SwarmConfiguration.mock.calls[0][0];
      expect(constructorCall.name.length).toBeLessThanOrEqual(100);
    });
  });

  describe('GET /:id', () => {
    test('returns swarm configuration for valid ID', async () => {
      const mockConfig = {
        id: 'test-swarm-id',
        name: 'Test Swarm',
        selectedAgents: [],
        userId: 'test-user-id'
      };

      SwarmConfiguration.findOne = vi.fn().mockResolvedValue(mockConfig);

      const response = await request(app)
        .get('/api/swarm/builder/test-swarm-id');

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual(mockConfig);
    });

    test('returns 404 for non-existent swarm', async () => {
      SwarmConfiguration.findOne = vi.fn().mockResolvedValue(null);

      const response = await request(app)
        .get('/api/swarm/builder/non-existent-id');

      expect(response.status).toBe(404);
      expect(response.body.error).toBe('Swarm configuration not found');
    });

    test('handles database errors', async () => {
      SwarmConfiguration.findOne = vi.fn().mockRejectedValue(new Error('DB Error'));

      const response = await request(app)
        .get('/api/swarm/builder/test-id');

      expect(response.status).toBe(500);
      expect(response.body.error).toBe('Failed to fetch swarm configuration');
    });
  });

  describe('PUT /:id', () => {
    test('updates existing swarm configuration', async () => {
      const mockConfig = {
        id: 'test-swarm-id',
        name: 'Original Name',
        save: vi.fn().mockResolvedValue({}),
        createVersion: vi.fn().mockResolvedValue({})
      };

      SwarmConfiguration.findOne = vi.fn().mockResolvedValue(mockConfig);

      const updateData = {
        name: 'Updated Name',
        selectedAgents: [{ id: 'agent1', name: 'Agent 1', role: 'specialist' }]
      };

      const response = await request(app)
        .put('/api/swarm/builder/test-swarm-id')
        .send(updateData);

      expect(response.status).toBe(200);
      expect(mockConfig.createVersion).toHaveBeenCalled();
      expect(mockConfig.save).toHaveBeenCalled();
    });

    test('prevents updating non-existent swarm', async () => {
      SwarmConfiguration.findOne = vi.fn().mockResolvedValue(null);

      const response = await request(app)
        .put('/api/swarm/builder/non-existent-id')
        .send({ name: 'Test' });

      expect(response.status).toBe(404);
    });
  });

  describe('DELETE /:id', () => {
    test('archives swarm configuration', async () => {
      const mockConfig = {
        id: 'test-swarm-id',
        archive: vi.fn().mockResolvedValue({})
      };

      SwarmConfiguration.findOne = vi.fn().mockResolvedValue(mockConfig);

      const response = await request(app)
        .delete('/api/swarm/builder/test-swarm-id');

      expect(response.status).toBe(200);
      expect(mockConfig.archive).toHaveBeenCalled();
    });
  });

  describe('POST /:id/deploy', () => {
    test('deploys valid swarm configuration', async () => {
      const mockConfig = {
        id: 'test-swarm-id',
        selectedAgents: [{ id: 'agent1' }],
        deploy: vi.fn().mockResolvedValue({ status: 'active' }),
        agentCount: 1
      };

      SwarmConfiguration.findOne = vi.fn().mockResolvedValue(mockConfig);

      const response = await request(app)
        .post('/api/swarm/builder/test-swarm-id/deploy');

      expect(response.status).toBe(200);
      expect(mockConfig.deploy).toHaveBeenCalled();
    });

    test('rejects deployment of empty swarm', async () => {
      const mockConfig = {
        id: 'test-swarm-id',
        selectedAgents: []
      };

      SwarmConfiguration.findOne = vi.fn().mockResolvedValue(mockConfig);

      const response = await request(app)
        .post('/api/swarm/builder/test-swarm-id/deploy');

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('Cannot deploy swarm without selected agents');
    });
  });

  // Rate limiting and security tests
  describe('Security', () => {
    test('handles rapid consecutive requests', async () => {
      const requests = Array.from({ length: 10 }, () =>
        request(app).get('/api/swarm/builder/test-id')
      );

      const responses = await Promise.all(requests);
      
      // All requests should be handled (no rate limiting in test)
      responses.forEach(response => {
        expect([200, 404, 500]).toContain(response.status);
      });
    });

    test('validates user ownership', async () => {
      const mockConfig = {
        id: 'test-swarm-id',
        userId: 'different-user-id' // Different from authenticated user
      };

      SwarmConfiguration.findOne = vi.fn().mockImplementation((query) => {
        if (query.userId === 'test-user-id') {
          return null; // No match for current user
        }
        return mockConfig;
      });

      const response = await request(app)
        .get('/api/swarm/builder/test-swarm-id');

      expect(response.status).toBe(404);
    });
  });
});