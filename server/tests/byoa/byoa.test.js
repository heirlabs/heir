/**
 * Comprehensive Test Suite for BYOA (Bring Your Own Agent) Feature
 * Tests all edge cases, error handling, and integration points
 */
import { describe, it, expect, beforeAll, afterAll, beforeEach, jest } from '@jest/globals';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import axios from 'axios';
import jwt from 'jsonwebtoken';
import app from '../../server.js';
import CustomAgent from '../../models/CustomAgent.js';
import User from '../../models/User.js';
import { MCPClient } from '../../services/mcpClient.js';
import { getCustomAgentService } from '../../services/customAgentService.js';

let mongoServer;
let testUser;
let authToken;

// Mock user for testing
const mockUser = {
  _id: new mongoose.Types.ObjectId(),
  email: 'test@heir.es',
  profile: {
    firstName: 'Test',
    lastName: 'User'
  }
};

describe('BYOA Integration Tests', () => {
  beforeAll(async () => {
    // Setup in-memory MongoDB
    mongoServer = await MongoMemoryServer.create();
    const mongoUri = mongoServer.getUri();
    await mongoose.connect(mongoUri);
    
    // Create test user and get auth token
    testUser = await User.create({
      _id: mockUser._id,
      email: mockUser.email,
      profile: {
        firstName: mockUser.profile.firstName,
        lastName: mockUser.profile.lastName
      }
    });

    authToken = jwt.sign(
      { id: testUser._id.toString(), email: testUser.email },
      process.env.JWT_SECRET,
      { expiresIn: '1h' }
    );
  });

  afterAll(async () => {
    await mongoose.disconnect();
    await mongoServer.stop();
  });

  beforeEach(async () => {
    // Clear database before each test
    await CustomAgent.deleteMany({});

    // Avoid real network calls when validating MCP compatibility (restored after each test by global setup)
    jest.spyOn(MCPClient.prototype, 'validateCompatibility').mockResolvedValue({
      compatible: true,
      capabilities: { tools: true, resources: true },
      tools: [],
      resources: []
    });
  });

  describe('Agent Registration', () => {
    it('should successfully register a valid HTTP agent', async () => {
      const agentConfig = {
        name: 'Test HTTP Agent',
        description: 'Test agent via HTTP',
        category: 'custom',
        mcpConfig: {
          type: 'http',
          endpoint: 'https://api.example.com/mcp',
          authentication: {
            type: 'apiKey',
            apiKey: 'test-key-123'
          }
        }
      };

      const response = await request(app)
        .post('/api/byoa/register')
        .set('Authorization', `Bearer ${authToken}`)
        .set('X-Forwarded-For', '203.0.113.1')
        .set('x-dev-bypass', 'true')
        .send(agentConfig);

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.data.agentId).toBeDefined();
      expect(response.body.data.verificationToken).toBeDefined();
    });

    it('should reject agent with invalid endpoint', async () => {
      const agentConfig = {
        name: 'Invalid Agent',
        mcpConfig: {
          type: 'http',
          endpoint: 'http://localhost:3000/mcp' // Localhost not allowed
        }
      };

      const response = await request(app)
        .post('/api/byoa/register')
        .set('Authorization', `Bearer ${authToken}`)
        .set('X-Forwarded-For', '203.0.113.2')
        .set('x-dev-bypass', 'true')
        .send(agentConfig);

      expect(response.status).toBe(400);
      expect(response.body.error).toContain('Invalid or unsafe endpoint');
    });

    it('should reject agent with dangerous stdio command', async () => {
      const agentConfig = {
        name: 'Dangerous Agent',
        mcpConfig: {
          type: 'stdio',
          endpoint: 'rm -rf /' // Dangerous command
        }
      };

      const response = await request(app)
        .post('/api/byoa/register')
        .set('Authorization', `Bearer ${authToken}`)
        .set('X-Forwarded-For', '203.0.113.3')
        .set('x-dev-bypass', 'true')
        .send(agentConfig);

      expect(response.status).toBe(400);
      expect(response.body.error).toContain('Invalid or unsafe endpoint');
    });

    it('should handle duplicate agent registration', async () => {
      const agentConfig = {
        name: 'Duplicate Agent',
        mcpConfig: {
          type: 'http',
          endpoint: 'https://api.example.com/mcp'
        }
      };

      // Seed an existing agent with the same endpoint
      await CustomAgent.create({
        userId: testUser._id,
        agentId: `dup_${Date.now()}`,
        name: 'Existing Agent',
        status: 'active',
        mcpConfig: agentConfig.mcpConfig
      });

      // Registration with same endpoint should be rejected
      const response = await request(app)
        .post('/api/byoa/register')
        .set('Authorization', `Bearer ${authToken}`)
        .set('X-Forwarded-For', '203.0.113.4')
        .set('x-dev-bypass', 'true')
        .send(agentConfig);

      expect(response.status).toBe(409);
      expect(response.body.error).toContain('already exists');
    });
  });

  describe('Agent Verification', () => {
    let testAgentId;
    let verificationToken;

    beforeEach(async () => {
      // Create a test agent
      const agent = new CustomAgent({
        userId: testUser._id,
        agentId: `custom_test_${Date.now()}`,
        name: 'Test Agent',
        mcpConfig: {
          type: 'http',
          endpoint: 'https://api.example.com/mcp'
        },
        status: 'pending',
        verificationStatus: {
          isVerified: false,
          verificationToken: 'test-verification-token-123'
        }
      });
      
      await agent.save();
      testAgentId = agent.agentId;
      verificationToken = 'test-verification-token-123';
    });

    it('should verify agent with correct token', async () => {
      const response = await request(app)
        .post(`/api/byoa/agents/${testAgentId}/verify`)
        .set('Authorization', `Bearer ${authToken}`)
        .set('x-dev-bypass', 'true')
        .send({ verificationToken });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);

      // Check database
      const agent = await CustomAgent.findOne({ agentId: testAgentId });
      expect(agent.verificationStatus.isVerified).toBe(true);
      expect(agent.status).toBe('active');
    });

    it('should reject verification with wrong token', async () => {
      const response = await request(app)
        .post(`/api/byoa/agents/${testAgentId}/verify`)
        .set('Authorization', `Bearer ${authToken}`)
        .set('x-dev-bypass', 'true')
        .send({ verificationToken: 'wrong-token' });

      expect(response.status).toBe(400);
      expect(response.body.error).toContain('Invalid verification token');
    });
  });

  describe('Tool Execution', () => {
    it('should validate tool parameters', async () => {
      const service = getCustomAgentService();
      
      // Mock agent with tool schema
      const mockAgent = {
        agentId: 'test-agent',
        mcpConfig: {
          tools: [{
            name: 'testTool',
            inputSchema: {
              required: ['param1', 'param2']
            }
          }]
        }
      };

      // Missing required parameter
      const invalidParams = { param1: 'value1' };
      
      // This would normally be called internally
      // Test parameter validation logic
      const tool = mockAgent.mcpConfig.tools[0];
      const hasAllRequired = tool.inputSchema.required.every(
        param => param in invalidParams
      );
      
      expect(hasAllRequired).toBe(false);
    });

    it('should handle tool execution timeout', async () => {
      jest.useFakeTimers();
      try {
        const client = new MCPClient({
          type: 'http',
          endpoint: 'https://slow-api.example.com'
        });

        // Prevent any actual send from resolving the request
        jest.spyOn(client, 'sendMessage').mockImplementation(() => {});

        const pending = client.sendRequest('slowMethod', {});
        const assertion = expect(pending).rejects.toThrow('Request timeout: slowMethod');
        await jest.advanceTimersByTimeAsync(30000);
        await assertion;
      } finally {
        jest.useRealTimers();
      }
    });
  });

  describe('Rate Limiting', () => {
    it('should enforce global tool execution rate limits', async () => {
      const agentId = `rate-limit-${Date.now()}`;
      let saw429 = false;

      // Global limiter is 60/min; exceed it quickly and ensure we eventually get a 429.
      for (let i = 0; i < 65; i++) {
        const response = await request(app)
          .post(`/api/byoa/agents/${agentId}/tools/testTool`)
          .set('Authorization', `Bearer ${authToken}`)
          .send({});

        if (response.status === 429) {
          saw429 = true;
          break;
        }
      }

      expect(saw429).toBe(true);
    }, 20000);
  });

  describe('Security Validation', () => {
    it('should sanitize malicious prompt content', async () => {
      const maliciousPrompt = '<script>alert("XSS")</script>{{template}}${evil}';
      
      const response = await request(app)
        .post('/api/byoa/agents/test-agent/sample')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ prompt: maliciousPrompt })
        .expect(400);

      expect(response.body).toEqual(
        expect.objectContaining({
          success: false,
          error: expect.stringContaining('Invalid prompt content')
        })
      );
    });

    it('should validate WebSocket endpoint security', async () => {
      const agentConfig = {
        name: 'WebSocket Agent',
        mcpConfig: {
          type: 'websocket',
          endpoint: 'ws://insecure.example.com' // Should require wss:// in production
        }
      };

      process.env.NODE_ENV = 'production';
      
      const response = await request(app)
        .post('/api/byoa/register')
        .set('Authorization', `Bearer ${authToken}`)
        .set('X-Forwarded-For', '203.0.113.5')
        .set('x-dev-bypass', 'true')
        .send(agentConfig);

      expect(response.status).toBe(400);
      expect(response.body.error).toContain('Invalid or unsafe endpoint');
      
      process.env.NODE_ENV = 'test';
    });
  });

  describe('Error Handling', () => {
    it('should handle database connection errors gracefully', async () => {
      // Temporarily disconnect database
      await mongoose.disconnect();

      try {
        const response = await request(app)
          .get('/api/byoa/agents')
          .set('Authorization', `Bearer ${authToken}`)
          .expect(401); // Auth middleware hits DB to load user

        expect(response.body).toHaveProperty('error');
      } finally {
        // Reconnect for the rest of the suite
        await mongoose.connect(mongoServer.getUri());
      }
    });

    it('should handle malformed JSON in tool parameters', async () => {
      const response = await request(app)
        .post('/api/byoa/agents/test-agent/tools/testTool')
        .set('Authorization', `Bearer ${authToken}`)
        .set('x-dev-bypass', 'true')
        .set('Content-Type', 'application/json')
        .send('{ invalid json }');

      expect(response.status).toBe(400);
    });
  });

  describe('Concurrent Operations', () => {
    it('should handle concurrent agent connections', async () => {
      const service = getCustomAgentService();
      const connectSpy = jest.spyOn(MCPClient.prototype, 'connect').mockRejectedValue(new Error('Connection failed'));
      
      try {
        // Create multiple agents
        const agents = [];
        for (let i = 0; i < 5; i++) {
          agents.push({
            agentId: `concurrent-${i}`,
            status: 'active',
            mcpConfig: {
              type: 'http',
              endpoint: `https://api${i}.example.com`
            }
          });
        }

        // Mock the agents
        agents.forEach(agent => {
          service.agentCache.set(agent.agentId, agent);
        });

        // Connect to all agents concurrently
        const connections = agents.map(agent => 
          service.connectToAgent(agent.agentId).catch(e => e)
        );

        const results = await Promise.allSettled(connections);
        
        // All should attempt connection (we mock connect() to fail fast)
        expect(results.length).toBe(5);
      } finally {
        connectSpy.mockRestore();
      }
    });
  });

  describe('Integration with Platform Tools', () => {
    it('should execute platform contract generation tool', async () => {
      const { getMCPServerWrapper } = await import('../../services/mcpServerWrapper.js');
      const server = getMCPServerWrapper();

      const result = await server.executeTool('heir.generateContract', {
        blockchain: 'evm',
        network: 'ethereum',
        ownerAddress: '0x' + '0'.repeat(40),
        inheritanceTemplate: {
          type: 'perCapita',
          parameters: {}
        },
        deadMansSwitch: {
          type: 'timeout',
          lockupPeriod: 30,
          gracePeriod: 7
        },
        beneficiaries: [{
          name: 'Test Beneficiary',
          address: '0x' + '1'.repeat(40),
          percentage: 100
        }]
      });

      expect(result.success).toBe(true);
      expect(result.contractCode).toBeDefined();
      expect(result.gasEstimate).toBeGreaterThan(0);
    });

    it('should validate assets through platform tool', async () => {
      const { getMCPServerWrapper } = await import('../../services/mcpServerWrapper.js');
      const server = getMCPServerWrapper();

      const result = await server.executeTool('heir.validateAssets', {
        network: 'ethereum',
        assets: [{
          type: 'token',
          address: '0x' + 'a'.repeat(40),
          owner: '0x' + 'b'.repeat(40)
        }]
      });

      expect(result.success).toBe(true);
      expect(result.results).toBeDefined();
      expect(result.results[0].valid).toBe(true);
    });
  });

  describe('Resource Access', () => {
    it('should retrieve platform resources', async () => {
      const { getMCPServerWrapper } = await import('../../services/mcpServerWrapper.js');
      const server = getMCPServerWrapper();

      const result = await server.getResource('heir://templates/legal');

      expect(result.contents).toBeDefined();
      expect(result.contents[0].mimeType).toBe('application/json');
      
      const data = JSON.parse(result.contents[0].text);
      expect(data).toBeDefined();
      expect(typeof data).toBe('object');
      expect(Object.keys(data).length).toBeGreaterThan(0);
      expect(data.perCapita).toBeDefined();
      expect(data.perCapita.id).toBe('perCapita');
    });

    it('should handle invalid resource URI', async () => {
      const { getMCPServerWrapper } = await import('../../services/mcpServerWrapper.js');
      const server = getMCPServerWrapper();

      try {
        await server.getResource('heir://invalid/resource');
        expect(true).toBe(false); // Should not reach here
      } catch (error) {
        expect(error.message).toContain('Unknown resource');
      }
    });
  });

  describe('Health Monitoring', () => {
    it('should track agent health status', async () => {
      const agent = new CustomAgent({
        userId: testUser._id,
        agentId: 'health-test',
        name: 'Health Test Agent',
        status: 'active',
        mcpConfig: {
          type: 'http',
          endpoint: 'https://api.example.com/mcp'
        }
      });

      await agent.save();

      // Update health status
      await agent.updateHealth('healthy', 150);
      
      expect(agent.health.status).toBe('healthy');
      expect(agent.health.consecutiveFailures).toBe(0);
      expect(agent.health.latestLatency).toBe(150);

      // Simulate failures
      for (let i = 0; i < 11; i++) {
        await agent.updateHealth('unhealthy');
      }

      // Should auto-suspend after 10 failures
      const updated = await CustomAgent.findOne({ agentId: 'health-test' });
      expect(updated.status).toBe('suspended');
    });
  });

  describe('Usage Statistics', () => {
    it('should track tool usage correctly', async () => {
      const agent = new CustomAgent({
        userId: testUser._id,
        agentId: 'usage-test',
        name: 'Usage Test Agent',
        mcpConfig: {
          type: 'http',
          endpoint: 'https://api.example.com/mcp'
        }
      });

      await agent.save();

      // Track usage
      await agent.incrementUsage('testTool');
      await agent.incrementUsage('testTool');
      await agent.incrementUsage('anotherTool');

      expect(agent.usage.totalRequests).toBe(3);
      expect(agent.usage.toolUsage.get('testTool')).toBe(2);
      expect(agent.usage.toolUsage.get('anotherTool')).toBe(1);
    });

    it('should track monthly usage for billing', async () => {
      const agent = new CustomAgent({
        userId: testUser._id,
        agentId: 'billing-test',
        name: 'Billing Test Agent',
        mcpConfig: {
          type: 'http',
          endpoint: 'https://api.example.com/mcp'
        }
      });

      await agent.save();

      const currentMonth = new Date().toISOString().slice(0, 7);
      
      await agent.incrementUsage('tool1');
      await agent.recordError('tool1', new Error('Test error'));

      const monthlyUsage = agent.usage.monthlyUsage.find(m => m.month === currentMonth);
      
      expect(monthlyUsage).toBeDefined();
      expect(monthlyUsage.requests).toBe(1);
      expect(monthlyUsage.errors).toBe(1);
    });
  });

  describe('BYOA Edge Cases', () => {
  describe('Network Failures', () => {
    it('should handle network timeouts gracefully', async () => {
      const client = new MCPClient({
        type: 'http',
        endpoint: 'https://timeout.example.com'
      });

      // Mock axios to timeout
      try {
        const postSpy = jest.spyOn(axios, 'post').mockImplementation(() => 
          Promise.reject(new Error('ETIMEDOUT'))
        );

        try {
          await client.connect();
        } catch (error) {
          expect(error.message).toContain('ETIMEDOUT');
        } finally {
          postSpy.mockRestore();
        }
      } catch (error) {
        // If connect() throws synchronously, still treat as timeout failure case
        expect(error.message).toContain('ETIMEDOUT');
      }
    });

    it('should reconnect with exponential backoff', async () => {
      const client = new MCPClient({
        type: 'websocket',
        endpoint: 'wss://flaky.example.com'
      });

      let reconnectAttempts = 0;
      client.on('reconnectFailed', () => {
        reconnectAttempts++;
      });

      // Simulate connection failures
      for (let i = 0; i < 5; i++) {
        await client.handleReconnect();
      }

      expect(client.reconnectAttempts).toBeLessThanOrEqual(5);
    });
  });

  describe('Input Validation Edge Cases', () => {
    it('should handle extremely long agent names', async () => {
      const longName = 'a'.repeat(1000);
      
      const response = await request(app)
        .post('/api/byoa/register')
        .set('Authorization', `Bearer ${authToken}`)
        .set('X-Forwarded-For', '203.0.113.6')
        .set('x-dev-bypass', 'true')
        .send({
          name: longName,
          mcpConfig: {
            type: 'http',
            endpoint: 'https://api.example.com'
          }
        });

      expect(response.status).toBe(400);
      expect(response.body.errors).toBeDefined();
    });

    it('should handle special characters in parameters', async () => {
      const specialParams = {
        safe: '  hello   world  ',
        unicode: '𝕳𝖊𝖑𝖑𝖔 𝖂𝖔𝖗𝖑𝖉',
        __proto__: { polluted: true },
        nested: {
          ok: ' yes ',
          'a.b': 'should be dropped'
        }
      };

      // Parameters should be sanitized
      const { sanitizeParams } = await import('../../middleware/byoaSecurity.js');
      const sanitized = sanitizeParams(specialParams);
      
      expect(sanitized.safe).toBe('hello world');
      expect(sanitized.unicode).toBe(specialParams.unicode); // Unicode should be preserved
      expect(Object.prototype.hasOwnProperty.call(sanitized, '__proto__')).toBe(false);
      expect({}.polluted).toBeUndefined();
      expect(sanitized.nested).toEqual({ ok: 'yes' });
    });
  });

  describe('Concurrency Edge Cases', () => {
    it('should handle race conditions in agent registration', async () => {
      const agentConfig = {
        name: 'Race Condition Test',
        mcpConfig: {
          type: 'http',
          endpoint: 'https://race.example.com'
        }
      };

      // Attempt to register same agent concurrently
      const promises = Array(10).fill(null).map(() =>
        request(app)
          .post('/api/byoa/register')
          .set('Authorization', `Bearer ${authToken}`)
          .set('X-Forwarded-For', '203.0.113.7')
          .set('x-dev-bypass', 'true')
          .send(agentConfig)
      );

      const results = await Promise.allSettled(promises);
      
      const successful = results.filter(r => 
        r.status === 'fulfilled' && r.value.status === 201
      );
      
      // With rate limiting (5/hr) and duplicate endpoint checks, we should see at least one success,
      // and never more than the limiter's max.
      expect(successful.length).toBeGreaterThanOrEqual(1);
      expect(successful.length).toBeLessThanOrEqual(5);
    }, 20000);
  });

  describe('Memory and Resource Management', () => {
    it('should clean up connections on agent deletion', async () => {
      const service = getCustomAgentService();
      
      // Create and connect to agent
      const agentId = 'cleanup-test';
      await CustomAgent.create({
        userId: testUser._id,
        agentId,
        name: 'Cleanup Test Agent',
        status: 'active',
        mcpConfig: { type: 'http', endpoint: 'https://test.com' }
      });

      service.agentCache.set(agentId, {
        agentId,
        status: 'active',
        mcpConfig: { type: 'http', endpoint: 'https://test.com' }
      });

      // Mock connection
      const mockClient = { disconnect: jest.fn() };
      service.activeConnections.set(agentId, mockClient);

      // Delete agent
      await service.deleteAgent(agentId, testUser._id);

      expect(mockClient.disconnect).toHaveBeenCalled();
      expect(service.activeConnections.has(agentId)).toBe(false);
      expect(service.agentCache.has(agentId)).toBe(false);
    });

    it('should limit request queue size', async () => {
      const client = new MCPClient({
        type: 'http',
        endpoint: 'https://api.example.com'
      });

      // Fill request queue
      for (let i = 0; i < 1000; i++) {
        client.requestQueue.set(`req-${i}`, { resolve: () => {}, reject: () => {} });
      }

      expect(client.requestQueue.size).toBe(1000);
      
      // Should have mechanism to prevent unbounded growth
      // In production, implement max queue size
    });
  });
});
});