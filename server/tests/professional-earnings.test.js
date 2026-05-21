import { jest } from '@jest/globals';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../server.js';
import { EarlyAdopter, RevenueTransaction, ProfessionalTier, Payout, PerformanceMetrics } from '../models/ProfessionalEarnings.js';
import ProfessionalEarningsService from '../services/professionalEarningsService.js';
import jwt from 'jsonwebtoken';

let mongoServer;
let testUser;
let authToken;

const JWT_SECRET = process.env.JWT_SECRET || 'test-secret-key';

// Mock user for testing
const mockUser = {
  _id: new mongoose.Types.ObjectId(),
  email: 'test@heir.es',
  profile: {
    firstName: 'Test',
    lastName: 'Professional'
  },
  tier: 'certified'
};

beforeAll(async () => {
  // Start in-memory MongoDB
  mongoServer = await MongoMemoryServer.create();
  const mongoUri = mongoServer.getUri();
  
  await mongoose.connect(mongoUri);
  
  // Create test user
  const User = mongoose.model('User');
  testUser = await User.create(mockUser);
  
  // Generate auth token
  authToken = jwt.sign({ id: testUser._id }, JWT_SECRET, { expiresIn: '1h' });
});

afterAll(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.connection.close();
  await mongoServer.stop();
});

beforeEach(async () => {
  // Clean up collections before each test
  await EarlyAdopter.deleteMany({});
  await RevenueTransaction.deleteMany({});
  await ProfessionalTier.deleteMany({});
  await Payout.deleteMany({});
  await PerformanceMetrics.deleteMany({});
});

describe('Professional Earnings System', () => {
  
  describe('Early Adopter Program', () => {
    test('should register first 100 early adopters', async () => {
      const response = await request(app)
        .post('/api/professional/earnings/early-adopter/register')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data.adopter_number).toBe(1);
      expect(response.body.data.bonus_end_date).toBeDefined();

      // Verify database entry
      const adopter = await EarlyAdopter.findOne({ userId: testUser._id });
      expect(adopter).toBeTruthy();
      expect(adopter.adopter_number).toBe(1);
      expect(adopter.is_active).toBe(true);
    });

    test('should prevent duplicate early adopter registration', async () => {
      // First registration
      await request(app)
        .post('/api/professional/earnings/early-adopter/register')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(201);

      // Second registration should fail
      const response = await request(app)
        .post('/api/professional/earnings/early-adopter/register')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('already registered');
    });

    test('should reject registration after 100 slots filled', async () => {
      // Fill all 100 slots
      for (let i = 1; i <= 100; i++) {
        await EarlyAdopter.create({
          userId: new mongoose.Types.ObjectId(),
          adopter_number: i,
          registration_date: new Date(),
          bonus_start_date: new Date(),
          bonus_end_date: new Date(Date.now() + 6 * 30 * 24 * 60 * 60 * 1000)
        });
      }

      const response = await request(app)
        .post('/api/professional/earnings/early-adopter/register')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('full');
    });

    test('should return early adopter status', async () => {
      // Register as early adopter
      await EarlyAdopter.create({
        userId: testUser._id,
        adopter_number: 1,
        registration_date: new Date(),
        bonus_start_date: new Date(),
        bonus_end_date: new Date(Date.now() + 6 * 30 * 24 * 60 * 60 * 1000),
        is_active: true
      });

      const response = await request(app)
        .get('/api/professional/earnings/early-adopter/status')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.isEarlyAdopter).toBe(true);
      expect(response.body.data.isActive).toBe(true);
      expect(response.body.data.adopter_number).toBe(1);
    });
  });

  describe('Revenue Calculations', () => {
    test('should calculate 100% revenue for active early adopters', async () => {
      // Setup early adopter
      await EarlyAdopter.create({
        userId: testUser._id,
        adopter_number: 1,
        registration_date: new Date(),
        bonus_start_date: new Date(),
        bonus_end_date: new Date(Date.now() + 6 * 30 * 24 * 60 * 60 * 1000),
        is_active: true
      });

      // Setup tier
      await ProfessionalTier.create({
        userId: testUser._id,
        current_tier: 'Bronze',
        total_lifetime_earnings: 0
      });

      const result = await ProfessionalEarningsService.calculateRevenueSplit(
        testUser._id,
        1000,
        'estate_plan_fee'
      );

      expect(result.professional_share_amount).toBe(1000); // 100% for early adopter
      expect(result.heir_share_amount).toBe(0);
      expect(result.early_adopter_bonus).toBe(350); // 1000 - (1000 * 0.65)
    });

    test('should calculate standard rates for non-early adopters', async () => {
      // Setup tier
      await ProfessionalTier.create({
        userId: testUser._id,
        current_tier: 'Silver',
        total_lifetime_earnings: 30000
      });

      const result = await ProfessionalEarningsService.calculateRevenueSplit(
        testUser._id,
        1000,
        'estate_plan_fee'
      );

      expect(result.professional_share_amount).toBe(700); // 70% for Silver tier
      expect(result.heir_share_amount).toBe(300);
      expect(result.early_adopter_bonus).toBe(0);
    });

    test('should handle tier progression correctly', async () => {
      // Create Bronze tier user
      await ProfessionalTier.create({
        userId: testUser._id,
        current_tier: 'Bronze',
        total_lifetime_earnings: 20000
      });

      // Record transaction that should promote to Silver
      await ProfessionalEarningsService.recordTransaction({
        userId: testUser._id,
        client_name: 'Test Client',
        transaction_type: 'estate_plan_fee',
        total_amount: 10000
      });

      // Check tier was updated
      const tier = await ProfessionalTier.findOne({ userId: testUser._id });
      expect(tier.current_tier).toBe('Silver');
      expect(tier.total_lifetime_earnings).toBe(30000);
    });
  });

  describe('Transaction Recording', () => {
    test('should record revenue transaction with proper validation', async () => {
      await ProfessionalTier.create({
        userId: testUser._id,
        current_tier: 'Bronze',
        total_lifetime_earnings: 0
      });

      const response = await request(app)
        .post('/api/professional/earnings/transactions')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          client_name: 'Test Client',
          transaction_type: 'estate_plan_fee',
          total_amount: 1500,
          metadata: {
            invoice_id: 'INV-001',
            payment_method: 'stripe'
          }
        })
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data.transaction.professional_share_amount).toBe(975); // 65% of 1500
      expect(response.body.data.transaction.heir_share_amount).toBe(525);
      expect(response.body.data.transaction.status).toBe('pending');

      // Verify database entry
      const transaction = await RevenueTransaction.findOne({ professional_id: testUser._id });
      expect(transaction).toBeTruthy();
      expect(transaction.total_amount).toBe(1500);
      expect(transaction.client_name).toBe('Test Client');
    });

    test('should reject invalid transaction types', async () => {
      const response = await request(app)
        .post('/api/professional/earnings/transactions')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          client_name: 'Test Client',
          transaction_type: 'invalid_type',
          total_amount: 1000
        })
        .expect(400);

      expect(response.body.success).toBe(false);
    });

    test('should reject negative amounts', async () => {
      const response = await request(app)
        .post('/api/professional/earnings/transactions')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          client_name: 'Test Client',
          transaction_type: 'estate_plan_fee',
          total_amount: -100
        })
        .expect(400);

      expect(response.body.success).toBe(false);
    });
  });

  describe('Dashboard API', () => {
    test('should return comprehensive dashboard data', async () => {
      // Setup test data
      await ProfessionalTier.create({
        userId: testUser._id,
        current_tier: 'Silver',
        total_lifetime_earnings: 15000
      });

      await RevenueTransaction.create({
        professional_id: testUser._id,
        client_name: 'Client 1',
        transaction_type: 'estate_plan_fee',
        total_amount: 1000,
        professional_share_amount: 650,
        heir_share_amount: 350,
        tier_at_transaction: 'Bronze',
        status: 'completed',
        processed_date: new Date()
      });

      const response = await request(app)
        .get('/api/professional/earnings/dashboard?timeframe=month')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.current_tier).toBeDefined();
      expect(response.body.data.total_earnings).toBeDefined();
      expect(response.body.data.recent_transactions).toBeInstanceOf(Array);
      expect(response.body.data.earnings_breakdown).toBeDefined();
    });

    test('should handle different timeframes', async () => {
      const response = await request(app)
        .get('/api/professional/earnings/dashboard?timeframe=year')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
    });
  });

  describe('Payout System', () => {
    test('should request payout with valid details', async () => {
      // Setup earnings balance
      await RevenueTransaction.create({
        professional_id: testUser._id,
        client_name: 'Client 1',
        transaction_type: 'estate_plan_fee',
        total_amount: 1000,
        professional_share_amount: 650,
        heir_share_amount: 350,
        tier_at_transaction: 'Bronze',
        status: 'completed',
        processed_date: new Date()
      });

      const response = await request(app)
        .post('/api/professional/earnings/payouts/request')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          amount: 500,
          payment_method: 'bank_transfer',
          payout_details: {
            account_number: '123456789',
            routing_number: '987654321',
            account_holder: 'Test Professional'
          }
        })
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data.amount).toBe(500);
      expect(response.body.data.status).toBe('requested');

      // Verify database entry
      const payout = await Payout.findOne({ professional_id: testUser._id });
      expect(payout).toBeTruthy();
      expect(payout.amount).toBe(500);
    });

    test('should reject payout exceeding available balance', async () => {
      const response = await request(app)
        .post('/api/professional/earnings/payouts/request')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          amount: 10000,
          payment_method: 'bank_transfer',
          payout_details: {
            account_number: '123456789',
            routing_number: '987654321',
            account_holder: 'Test Professional'
          }
        })
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('Insufficient balance');
    });

    test('should reject payout below minimum amount', async () => {
      const response = await request(app)
        .post('/api/professional/earnings/payouts/request')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          amount: 25, // Below $50 minimum
          payment_method: 'bank_transfer',
          payout_details: {
            account_number: '123456789',
            routing_number: '987654321',
            account_holder: 'Test Professional'
          }
        })
        .expect(400);

      expect(response.body.success).toBe(false);
    });
  });

  describe('Rate Limiting', () => {
    test('should enforce rate limits on earnings endpoints', async () => {
      // Make multiple rapid requests
      const promises = [];
      for (let i = 0; i < 101; i++) { // Exceeds 100 requests per 15 minutes
        promises.push(
          request(app)
            .get('/api/professional/earnings/dashboard')
            .set('Authorization', `Bearer ${authToken}`)
        );
      }

      const responses = await Promise.allSettled(promises);
      
      // At least one should be rate limited (429)
      const rateLimited = responses.some(result => 
        result.status === 'fulfilled' && result.value.status === 429
      );
      
      expect(rateLimited).toBe(true);
    });

    test('should enforce stricter limits on payout requests', async () => {
      // Setup some balance first
      await RevenueTransaction.create({
        professional_id: testUser._id,
        client_name: 'Client 1',
        transaction_type: 'estate_plan_fee',
        total_amount: 10000,
        professional_share_amount: 6500,
        heir_share_amount: 3500,
        tier_at_transaction: 'Bronze',
        status: 'completed',
        processed_date: new Date()
      });

      // Make multiple payout requests
      const promises = [];
      for (let i = 0; i < 6; i++) { // Exceeds 5 requests per hour
        promises.push(
          request(app)
            .post('/api/professional/earnings/payouts/request')
            .set('Authorization', `Bearer ${authToken}`)
            .send({
              amount: 100,
              payment_method: 'bank_transfer',
              payout_details: {
                account_number: '123456789',
                routing_number: '987654321',
                account_holder: 'Test Professional'
              }
            })
        );
      }

      const responses = await Promise.allSettled(promises);
      
      // At least one should be rate limited
      const rateLimited = responses.some(result => 
        result.status === 'fulfilled' && result.value.status === 429
      );
      
      expect(rateLimited).toBe(true);
    });
  });

  describe('Data Integrity', () => {
    test('should maintain consistent revenue splits', async () => {
      await ProfessionalTier.create({
        userId: testUser._id,
        current_tier: 'Bronze',
        total_lifetime_earnings: 0
      });

      const transaction = new RevenueTransaction({
        professional_id: testUser._id,
        client_name: 'Test Client',
        transaction_type: 'estate_plan_fee',
        total_amount: 1000,
        professional_share_amount: 650,
        heir_share_amount: 350,
        tier_at_transaction: 'Bronze'
      });

      await transaction.save();

      // Verify shares add up to total
      expect(transaction.professional_share_amount + transaction.heir_share_amount)
        .toBe(transaction.total_amount);

      // Verify percentage calculation
      expect(transaction.share_percentage).toBe(65);
    });

    test('should reject transactions with inconsistent amounts', async () => {
      const transaction = new RevenueTransaction({
        professional_id: testUser._id,
        client_name: 'Test Client',
        transaction_type: 'estate_plan_fee',
        total_amount: 1000,
        professional_share_amount: 700, // This doesn't match total
        heir_share_amount: 400,
        tier_at_transaction: 'Bronze'
      });

      await expect(transaction.save()).rejects.toThrow('Share amounts do not match total amount');
    });
  });

  describe('Error Handling', () => {
    test('should handle database connection failures gracefully', async () => {
      // Mock database failure
      jest.spyOn(ProfessionalEarningsService, 'getEarningsDashboard')
        .mockRejectedValueOnce(new Error('Database connection failed'));

      const response = await request(app)
        .get('/api/professional/earnings/dashboard')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(500);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toContain('Failed to load dashboard data');
    });

    test('should validate authentication on all endpoints', async () => {
      const response = await request(app)
        .get('/api/professional/earnings/dashboard')
        .expect(401);

      expect(response.body.error).toContain('No authentication token provided');
    });

    test('should validate tier requirements', async () => {
      // Create user with insufficient tier
      const basicUser = {
        _id: new mongoose.Types.ObjectId(),
        email: 'basic@heir.es',
        tier: 'basic'
      };
      
      const basicToken = jwt.sign({ id: basicUser._id }, JWT_SECRET, { expiresIn: '1h' });

      const response = await request(app)
        .post('/api/professional/earnings/early-adopter/register')
        .set('Authorization', `Bearer ${basicToken}`)
        .expect(403);

      expect(response.body.error).toContain('Access denied');
    });
  });

  describe('Performance', () => {
    test('should handle dashboard requests efficiently', async () => {
      // Create large dataset
      const transactions = [];
      for (let i = 0; i < 100; i++) {
        transactions.push({
          professional_id: testUser._id,
          client_name: `Client ${i}`,
          transaction_type: 'estate_plan_fee',
          total_amount: 1000 + i,
          professional_share_amount: 650 + i,
          heir_share_amount: 350,
          tier_at_transaction: 'Bronze',
          status: 'completed',
          processed_date: new Date(Date.now() - i * 24 * 60 * 60 * 1000) // Spread over days
        });
      }
      await RevenueTransaction.insertMany(transactions);

      const startTime = Date.now();
      
      const response = await request(app)
        .get('/api/professional/earnings/dashboard')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      const endTime = Date.now();
      const responseTime = endTime - startTime;

      expect(response.body.success).toBe(true);
      expect(responseTime).toBeLessThan(2000); // Should respond within 2 seconds
    });
  });
});

describe('ProfessionalEarningsService Unit Tests', () => {
  test('should calculate correct early adopter bonus', async () => {
    const result = await ProfessionalEarningsService.calculateEarlyAdopterBonus(1000, 0.65);
    expect(result).toBe(350); // 1000 - (1000 * 0.65)
  });

  test('should determine correct tier based on earnings', () => {
    expect(ProfessionalEarningsService.getTierFromEarnings(5000)).toBe('Bronze');
    expect(ProfessionalEarningsService.getTierFromEarnings(30000)).toBe('Silver');
    expect(ProfessionalEarningsService.getTierFromEarnings(60000)).toBe('Gold');
    expect(ProfessionalEarningsService.getTierFromEarnings(150000)).toBe('Platinum');
  });

  test('should validate transaction amounts', () => {
    expect(() => ProfessionalEarningsService.validateTransactionAmount(-100))
      .toThrow('Amount must be positive');
    expect(() => ProfessionalEarningsService.validateTransactionAmount(0))
      .toThrow('Amount must be positive');
    expect(() => ProfessionalEarningsService.validateTransactionAmount(100))
      .not.toThrow();
  });
});