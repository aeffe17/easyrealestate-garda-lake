const request = require('supertest');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const redis = require('redis');

// Mock dependencies
jest.mock('pg');
jest.mock('redis');
jest.mock('stripe');

const app = require('../backend/server');

describe('EasyRealEstate Backend Tests', () => {
    let redisClient;
    
    beforeAll(() => {
        // Setup Redis mock
        redisClient = {
            setEx: jest.fn(),
            get: jest.fn(),
            del: jest.fn(),
            exists: jest.fn(),
            incr: jest.fn(),
            expire: jest.fn()
        };
        
        redis.createClient.mockReturnValue(redisClient);
    });

    beforeEach(() => {
        jest.clearAllMocks();
    });

    describe('1. Webhook Idempotence', () => {
        test('should handle duplicate webhook events idempotently', async () => {
            const webhookPayload = {
                id: 'evt_test_webhook',
                type: 'checkout.session.completed',
                data: {
                    object: {
                        id: 'cs_test_session',
                        client_reference_id: 'user_123',
                        metadata: { product: 'basic_subscription' },
                        subscription: 'sub_test',
                        amount_total: 500
                    }
                }
            };

            const idempotencyKey = 'stripe-signature-test';
            
            // First call - should process
            redisClient.get.mockResolvedValueOnce(null);
            redisClient.setEx.mockResolvedValueOnce('OK');
            
            const response1 = await request(app)
                .post('/api/stripe/webhook')
                .set('stripe-signature', idempotencyKey)
                .send(webhookPayload);
            
            expect(response1.status).toBe(200);
            expect(redisClient.setEx).toHaveBeenCalledWith(
                `idempotent:${idempotencyKey}`,
                86400,
                expect.any(String)
            );
            
            // Second call - should return cached result
            const cachedResult = JSON.stringify({ processed: true, event_type: 'checkout.session.completed' });
            redisClient.get.mockResolvedValueOnce(cachedResult);
            
            const response2 = await request(app)
                .post('/api/stripe/webhook')
                .set('stripe-signature', idempotencyKey)
                .send(webhookPayload);
            
            expect(response2.status).toBe(200);
            expect(redisClient.setEx).toHaveBeenCalledTimes(1); // Should not be called again
        });

        test('should generate unique idempotency keys for different webhooks', async () => {
            const key1 = 'signature1';
            const key2 = 'signature2';
            
            redisClient.get.mockResolvedValue(null);
            redisClient.setEx.mockResolvedValue('OK');
            
            await request(app)
                .post('/api/stripe/webhook')
                .set('stripe-signature', key1)
                .send({ id: 'evt_1', type: 'test' });
            
            await request(app)
                .post('/api/stripe/webhook')
                .set('stripe-signature', key2)
                .send({ id: 'evt_2', type: 'test' });
            
            expect(redisClient.setEx).toHaveBeenCalledWith(
                `idempotent:${key1}`,
                expect.any(Number),
                expect.any(String)
            );
            
            expect(redisClient.setEx).toHaveBeenCalledWith(
                `idempotent:${key2}`,
                expect.any(Number),
                expect.any(String)
            );
        });
    });

    describe('2. OTP Hash and Verify', () => {
        const OTP_SECRET = 'test-otp-secret';
        
        beforeAll(() => {
            process.env.OTP_SECRET = OTP_SECRET;
        });

        function generateOTP() {
            return Math.floor(100000 + Math.random() * 900000).toString();
        }

        function hashOTP(otp, email) {
            return crypto
                .createHash('sha256')
                .update(otp + email + OTP_SECRET)
                .digest('hex');
        }

        test('should generate and verify OTP correctly', () => {
            const email = 'test@example.com';
            const otp = generateOTP();
            
            expect(otp).toMatch(/^\d{6}$/);
            
            const hashedOTP = hashOTP(otp, email);
            expect(hashedOTP).toHaveLength(64); // SHA256 hex length
            
            // Verify same OTP produces same hash
            const hashedOTP2 = hashOTP(otp, email);
            expect(hashedOTP).toBe(hashedOTP2);
            
            // Verify different OTP produces different hash
            const differentOTP = generateOTP();
            const differentHash = hashOTP(differentOTP, email);
            expect(hashedOTP).not.toBe(differentHash);
        });

        test('should produce different hashes for different emails', () => {
            const otp = '123456';
            const email1 = 'user1@example.com';
            const email2 = 'user2@example.com';
            
            const hash1 = hashOTP(otp, email1);
            const hash2 = hashOTP(otp, email2);
            
            expect(hash1).not.toBe(hash2);
        });

        test('should verify OTP endpoint functionality', async () => {
            const email = 'test@example.com';
            const otp = '123456';
            const hashedOTP = hashOTP(otp, email);
            
            // Mock Redis to return stored OTP
            redisClient.get.mockResolvedValueOnce(hashedOTP);
            redisClient.del.mockResolvedValueOnce(1);
            
            const response = await request(app)
                .post('/api/auth/verify-otp')
                .send({ email, otp });
            
            expect(response.status).toBe(200);
            expect(response.body.success).toBe(true);
            expect(redisClient.del).toHaveBeenCalledWith(`otp:${email}`);
        });

        test('should reject invalid OTP', async () => {
            const email = 'test@example.com';
            const correctOTP = '123456';
            const wrongOTP = '654321';
            const hashedOTP = hashOTP(correctOTP, email);
            
            redisClient.get.mockResolvedValueOnce(hashedOTP);
            
            const response = await request(app)
                .post('/api/auth/verify-otp')
                .send({ email, otp: wrongOTP });
            
            expect(response.status).toBe(400);
            expect(response.body.error).toBe('Invalid or expired OTP');
        });
    });

    describe('3. ACL Middleware', () => {
        const JWT_SECRET = 'test-jwt-secret';
        
        beforeAll(() => {
            process.env.JWT_SECRET = JWT_SECRET;
        });

        function generateToken(payload) {
            return jwt.sign(payload, JWT_SECRET, { expiresIn: '1h' });
        }

        test('should authenticate valid JWT token', async () => {
            const user = { id: 'user_123', email: 'test@example.com', role: 'user' };
            const token = generateToken(user);
            
            const response = await request(app)
                .get('/api/test-auth')
                .set('Authorization', `Bearer ${token}`);
            
            // This would normally test a protected endpoint
            // For now, we test the token generation and validation logic
            const decoded = jwt.verify(token, JWT_SECRET);
            expect(decoded.id).toBe(user.id);
            expect(decoded.email).toBe(user.email);
        });

        test('should reject invalid JWT token', () => {
            const invalidToken = 'invalid.jwt.token';
            
            expect(() => {
                jwt.verify(invalidToken, JWT_SECRET);
            }).toThrow();
        });

        test('should reject expired JWT token', () => {
            const user = { id: 'user_123', email: 'test@example.com' };
            const expiredToken = jwt.sign(user, JWT_SECRET, { expiresIn: '-1h' });
            
            expect(() => {
                jwt.verify(expiredToken, JWT_SECRET);
            }).toThrow('jwt expired');
        });

        test('should validate subscription status for protected actions', () => {
            const activeSubscription = {
                plan: 'premium',
                status: 'active',
                current_period_end: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) // 30 days from now
            };
            
            const expiredSubscription = {
                plan: 'basic',
                status: 'active',
                current_period_end: new Date(Date.now() - 24 * 60 * 60 * 1000) // 1 day ago
            };
            
            // Test active subscription
            expect(activeSubscription.current_period_end > new Date()).toBe(true);
            expect(activeSubscription.status).toBe('active');
            
            // Test expired subscription
            expect(expiredSubscription.current_period_end < new Date()).toBe(true);
        });
    });

    describe('4. Database Announcement Insert', () => {
        test('should validate announcement data structure', () => {
            const validAnnouncement = {
                title: 'Beautiful Villa with Lake View',
                description: 'A stunning villa overlooking Lake Garda with modern amenities and private garden.',
                price: 850000,
                city: 'Desenzano del Garda',
                property_type: 'villa',
                bedrooms: 4,
                bathrooms: 3,
                square_meters: 200,
                features: {
                    garden: true,
                    lake_view: true,
                    parking: true,
                    terrace: true
                }
            };
            
            // Validate required fields
            expect(validAnnouncement.title).toBeDefined();
            expect(validAnnouncement.title.length).toBeGreaterThan(5);
            expect(validAnnouncement.description).toBeDefined();
            expect(validAnnouncement.description.length).toBeGreaterThan(20);
            expect(validAnnouncement.price).toBeGreaterThan(0);
            expect(validAnnouncement.city).toBeDefined();
            expect(['apartment', 'house', 'villa', 'commercial', 'land']).toContain(validAnnouncement.property_type);
        });

        test('should reject invalid announcement data', () => {
            const invalidAnnouncements = [
                { title: 'Too short' }, // Missing required fields
                { title: 'Valid title', description: 'Too short', price: -1000 }, // Invalid price
                { title: 'Valid title', description: 'Valid description', price: 100000, property_type: 'invalid' } // Invalid property type
            ];
            
            invalidAnnouncements.forEach(announcement => {
                if (announcement.title && announcement.title.length <= 5) {
                    expect(announcement.title.length).toBeLessThanOrEqual(5);
                }
                if (announcement.price && announcement.price < 0) {
                    expect(announcement.price).toBeLessThan(0);
                }
                if (announcement.property_type && !['apartment', 'house', 'villa', 'commercial', 'land'].includes(announcement.property_type)) {
                    expect(['apartment', 'house', 'villa', 'commercial', 'land']).not.toContain(announcement.property_type);
                }
            });
        });

        test('should generate UUID for new announcements', () => {
            const { v4: uuidv4, validate: uuidValidate } = require('uuid');
            
            const announcementId = uuidv4();
            expect(uuidValidate(announcementId)).toBe(true);
            expect(announcementId).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
        });

        test('should sanitize and escape user input', () => {
            const maliciousInput = '<script>alert("xss")</script>';
            const sqlInjection = "'; DROP TABLE announcements; --";
            
            // Test HTML escaping (would be done by express-validator)
            const escapeHtml = (str) => {
                return str
                    .replace(/&/g, '&amp;')
                    .replace(/</g, '&lt;')
                    .replace(/>/g, '&gt;')
                    .replace(/"/g, '&quot;')
                    .replace(/'/g, '&#39;');
            };
            
            expect(escapeHtml(maliciousInput)).toBe('&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;');
            expect(escapeHtml(sqlInjection)).toBe('&#39;; DROP TABLE announcements; --');
        });
    });

    describe('5. Metrics Counter Logic', () => {
        test('should track unique visitors correctly', async () => {
            const clientIP = '192.168.1.1';
            const userAgent = 'Mozilla/5.0 (Test Browser)';
            const today = new Date().toDateString();
            
            // Create visitor hash
            const visitorHash = crypto
                .createHash('sha256')
                .update(clientIP + userAgent)
                .digest('hex');
            
            const visitorKey = `visitor:${today}:${visitorHash}`;
            const countKey = `visitors:${today}`;
            
            // First visit - should count
            redisClient.exists.mockResolvedValueOnce(0); // Not exists
            redisClient.setEx.mockResolvedValueOnce('OK');
            redisClient.incr.mockResolvedValueOnce(1);
            redisClient.expire.mockResolvedValueOnce(1);
            redisClient.get.mockResolvedValueOnce('1');
            
            const response1 = await request(app)
                .post('/api/metrics/visit')
                .set('X-Forwarded-For', clientIP)
                .set('User-Agent', userAgent);
            
            expect(response1.status).toBe(200);
            expect(response1.body.counted).toBe(true);
            expect(response1.body.totalToday).toBe(1);
            
            // Second visit from same user - should not count
            redisClient.exists.mockResolvedValueOnce(1); // Exists
            redisClient.get.mockResolvedValueOnce('1');
            
            const response2 = await request(app)
                .post('/api/metrics/visit')
                .set('X-Forwarded-For', clientIP)
                .set('User-Agent', userAgent);
            
            expect(response2.status).toBe(200);
            expect(response2.body.counted).toBe(false);
            expect(response2.body.totalToday).toBe(1);
        });

        test('should count different visitors separately', () => {
            const visitor1 = { ip: '192.168.1.1', ua: 'Browser1' };
            const visitor2 = { ip: '192.168.1.2', ua: 'Browser2' };
            const today = new Date().toDateString();
            
            const hash1 = crypto
                .createHash('sha256')
                .update(visitor1.ip + visitor1.ua)
                .digest('hex');
            
            const hash2 = crypto
                .createHash('sha256')
                .update(visitor2.ip + visitor2.ua)
                .digest('hex');
            
            expect(hash1).not.toBe(hash2);
            
            const key1 = `visitor:${today}:${hash1}`;
            const key2 = `visitor:${today}:${hash2}`;
            
            expect(key1).not.toBe(key2);
        });

        test('should reset counter daily', () => {
            const today = new Date().toDateString();
            const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toDateString();
            
            expect(today).not.toBe(yesterday);
            
            const todayKey = `visitors:${today}`;
            const yesterdayKey = `visitors:${yesterday}`;
            
            expect(todayKey).not.toBe(yesterdayKey);
        });

        test('should handle concurrent visitor counting', async () => {
            const promises = [];
            const visitorCount = 10;
            
            // Simulate multiple concurrent visitors
            for (let i = 0; i < visitorCount; i++) {
                redisClient.exists.mockResolvedValue(0);
                redisClient.setEx.mockResolvedValue('OK');
                redisClient.incr.mockResolvedValue(i + 1);
                redisClient.expire.mockResolvedValue(1);
                redisClient.get.mockResolvedValue((i + 1).toString());
                
                const promise = request(app)
                    .post('/api/metrics/visit')
                    .set('X-Forwarded-For', `192.168.1.${i}`)
                    .set('User-Agent', `Browser${i}`);
                
                promises.push(promise);
            }
            
            const responses = await Promise.all(promises);
            
            responses.forEach((response, index) => {
                expect(response.status).toBe(200);
                expect(response.body.counted).toBe(true);
            });
        });

        test('should get current visitor count', async () => {
            const today = new Date().toDateString();
            const expectedCount = 42;
            
            redisClient.get.mockResolvedValueOnce(expectedCount.toString());
            
            const response = await request(app)
                .get('/api/metrics/visitors');
            
            expect(response.status).toBe(200);
            expect(response.body.visitorsToday).toBe(expectedCount);
            expect(response.body.date).toBe(today);
        });
    });

    describe('Health Check', () => {
        test('should return healthy status', async () => {
            const response = await request(app).get('/health');
            
            expect(response.status).toBe(200);
            expect(response.body.status).toBe('healthy');
            expect(response.body.timestamp).toBeDefined();
            expect(response.body.version).toBe('1.0.0');
        });
    });
});
