const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const { body, validationResult } = require('express-validator');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { Pool } = require('pg');
const redis = require('redis');
const stripe = require('stripe');
const crypto = require('crypto');
const uuid = require('uuid');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Initialize Stripe
const stripeClient = stripe(process.env.STRIPE_SECRET_KEY);

// Initialize PostgreSQL
const pool = new Pool({
    connectionString: process.env.DATABASE_URL || 'postgresql://localhost:5432/easyrealestate',
    ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
});

// Initialize Redis
const redisClient = redis.createClient({
    url: process.env.REDIS_URL || 'redis://localhost:6379'
});

redisClient.on('error', (err) => {
    console.error('Redis Client Error:', err);
});

redisClient.connect();

// Middleware
app.use(helmet({
    contentSecurityPolicy: {
        directives: {
            defaultSrc: ["'self'"],
            styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com", "https://cdnjs.cloudflare.com"],
            fontSrc: ["'self'", "https://fonts.gstatic.com", "https://cdnjs.cloudflare.com"],
            scriptSrc: ["'self'", "'unsafe-inline'"],
            imgSrc: ["'self'", "data:", "https:"],
            connectSrc: ["'self'", "https://api.stripe.com"]
        }
    }
}));

app.use(cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:8080',
    credentials: true
}));

app.use(morgan('combined'));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Rate limiting
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // limit each IP to 100 requests per windowMs
    message: 'Too many requests from this IP, please try again later.'
});

app.use('/api/', limiter);

// Webhook rate limiting (more restrictive)
const webhookLimiter = rateLimit({
    windowMs: 1 * 60 * 1000, // 1 minute
    max: 10, // limit each IP to 10 webhook requests per minute
    message: 'Too many webhook requests'
});

// JWT Secret
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';

// Middleware for authentication
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({ error: 'Access token required' });
    }

    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) {
            return res.status(403).json({ error: 'Invalid or expired token' });
        }
        req.user = user;
        next();
    });
};

// Middleware for ACL (Access Control List)
const checkSubscription = async (req, res, next) => {
    try {
        const userId = req.user.id;
        
        // Check if user has active subscription
        const subscriptionQuery = `
            SELECT s.*, u.stripe_customer_id 
            FROM subscriptions s 
            JOIN users u ON s.user_id = u.id 
            WHERE s.user_id = $1 AND s.status = 'active' AND s.current_period_end > NOW()
        `;
        
        const result = await pool.query(subscriptionQuery, [userId]);
        
        if (result.rows.length > 0) {
            req.user.subscription = result.rows[0];
            next();
        } else {
            res.status(403).json({ 
                error: 'Active subscription required',
                code: 'SUBSCRIPTION_REQUIRED'
            });
        }
    } catch (error) {
        console.error('Subscription check error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

// Utility function for idempotency
const ensureIdempotency = async (key, operation) => {
    const existingResult = await redisClient.get(`idempotent:${key}`);
    
    if (existingResult) {
        return JSON.parse(existingResult);
    }
    
    const result = await operation();
    
    // Store result for 24 hours
    await redisClient.setEx(`idempotent:${key}`, 86400, JSON.stringify(result));
    
    return result;
};

// Health check endpoint
app.get('/health', (req, res) => {
    res.json({ 
        status: 'healthy', 
        timestamp: new Date().toISOString(),
        version: '1.0.0'
    });
});

// Visitor metrics endpoints
app.post('/api/metrics/visit', async (req, res) => {
    try {
        const clientIP = req.ip || req.connection.remoteAddress;
        const userAgent = req.headers['user-agent'] || '';
        
        // Create unique visitor hash
        const visitorHash = crypto
            .createHash('sha256')
            .update(clientIP + userAgent)
            .digest('hex');
        
        const today = new Date().toDateString();
        const visitorKey = `visitor:${today}:${visitorHash}`;
        const countKey = `visitors:${today}`;
        
        // Check if visitor already counted today
        const alreadyCounted = await redisClient.exists(visitorKey);
        
        if (!alreadyCounted) {
            // Mark visitor as counted (TTL 24 hours)
            await redisClient.setEx(visitorKey, 86400, '1');
            
            // Increment daily counter
            await redisClient.incr(countKey);
            await redisClient.expire(countKey, 86400);
        }
        
        // Get current count
        const count = await redisClient.get(countKey) || '0';
        
        res.json({ 
            success: true, 
            counted: !alreadyCounted,
            totalToday: parseInt(count)
        });
        
    } catch (error) {
        console.error('Visit tracking error:', error);
        res.status(500).json({ error: 'Failed to track visit' });
    }
});

app.get('/api/metrics/visitors', async (req, res) => {
    try {
        const today = new Date().toDateString();
        const countKey = `visitors:${today}`;
        
        const count = await redisClient.get(countKey) || '0';
        
        res.json({ 
            visitorsToday: parseInt(count),
            date: today
        });
        
    } catch (error) {
        console.error('Visitor count error:', error);
        res.status(500).json({ error: 'Failed to get visitor count' });
    }
});

// Authentication endpoints
app.post('/api/auth/register', [
    body('name').trim().isLength({ min: 2 }).escape(),
    body('email').isEmail().normalizeEmail(),
    body('password').isLength({ min: 8 })
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const { name, email, password } = req.body;
        
        // Check if user already exists
        const existingUser = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
        if (existingUser.rows.length > 0) {
            return res.status(409).json({ error: 'User already exists' });
        }
        
        // Hash password
        const hashedPassword = await bcrypt.hash(password, 12);
        
        // Create user
        const userResult = await pool.query(
            'INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3) RETURNING id, name, email, role, created_at',
            [name, email, hashedPassword]
        );
        
        const user = userResult.rows[0];
        
        // Generate JWT
        const token = jwt.sign(
            { id: user.id, email: user.email, role: user.role },
            JWT_SECRET,
            { expiresIn: '7d' }
        );
        
        res.status(201).json({
            success: true,
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.role
            },
            token
        });
        
    } catch (error) {
        console.error('Registration error:', error);
        res.status(500).json({ error: 'Registration failed' });
    }
});

app.post('/api/auth/login', [
    body('email').isEmail().normalizeEmail(),
    body('password').exists()
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const { email, password } = req.body;
        
        // Get user
        const userResult = await pool.query(
            'SELECT id, name, email, password_hash, role FROM users WHERE email = $1',
            [email]
        );
        
        if (userResult.rows.length === 0) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }
        
        const user = userResult.rows[0];
        
        // Verify password
        const validPassword = await bcrypt.compare(password, user.password_hash);
        if (!validPassword) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }
        
        // Generate JWT
        const token = jwt.sign(
            { id: user.id, email: user.email, role: user.role },
            JWT_SECRET,
            { expiresIn: '7d' }
        );
        
        res.json({
            success: true,
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.role
            },
            token
        });
        
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ error: 'Login failed' });
    }
});

// Announcements endpoints
app.get('/api/announcements', async (req, res) => {
    try {
        const { 
            page = 1, 
            limit = 10, 
            city, 
            minPrice, 
            maxPrice, 
            type 
        } = req.query;
        
        const offset = (page - 1) * limit;
        
        let query = `
            SELECT a.*, u.name as owner_name 
            FROM announcements a 
            JOIN users u ON a.user_id = u.id 
            WHERE a.status = 'active'
        `;
        
        const params = [];
        let paramCount = 0;
        
        if (city) {
            paramCount++;
            query += ` AND LOWER(a.city) LIKE LOWER($${paramCount})`;
            params.push(`%${city}%`);
        }
        
        if (minPrice) {
            paramCount++;
            query += ` AND a.price >= $${paramCount}`;
            params.push(minPrice);
        }
        
        if (maxPrice) {
            paramCount++;
            query += ` AND a.price <= $${paramCount}`;
            params.push(maxPrice);
        }
        
        if (type) {
            paramCount++;
            query += ` AND a.property_type = $${paramCount}`;
            params.push(type);
        }
        
        query += ` ORDER BY a.created_at DESC LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}`;
        params.push(limit, offset);
        
        const result = await pool.query(query, params);
        
        // Get total count for pagination
        let countQuery = `
            SELECT COUNT(*) 
            FROM announcements a 
            WHERE a.status = 'active'
        `;
        
        const countParams = params.slice(0, -2); // Remove limit and offset
        const countResult = await pool.query(countQuery, countParams);
        const totalCount = parseInt(countResult.rows[0].count);
        
        res.json({
            announcements: result.rows,
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total: totalCount,
                pages: Math.ceil(totalCount / limit)
            }
        });
        
    } catch (error) {
        console.error('Get announcements error:', error);
        res.status(500).json({ error: 'Failed to fetch announcements' });
    }
});

app.post('/api/announcements', authenticateToken, checkSubscription, [
    body('title').trim().isLength({ min: 5 }).escape(),
    body('description').trim().isLength({ min: 20 }).escape(),
    body('price').isNumeric(),
    body('city').trim().isLength({ min: 2 }).escape(),
    body('property_type').isIn(['apartment', 'house', 'villa', 'commercial'])
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const { title, description, price, city, property_type, features } = req.body;
        const userId = req.user.id;
        
        // Check if user can publish (Premium or has purchase)
        const subscription = req.user.subscription;
        if (subscription.plan !== 'premium') {
            // Check for one-off purchase
            const purchaseResult = await pool.query(
                'SELECT id FROM purchases WHERE user_id = $1 AND product = $2 AND created_at > NOW() - INTERVAL \'30 days\'',
                [userId, 'publish_announcement']
            );
            
            if (purchaseResult.rows.length === 0) {
                return res.status(403).json({ 
                    error: 'Premium subscription or publish purchase required',
                    code: 'PUBLISH_PERMISSION_REQUIRED'
                });
            }
        }
        
        // Create announcement
        const announcementResult = await pool.query(`
            INSERT INTO announcements (user_id, title, description, price, city, property_type, features, status)
            VALUES ($1, $2, $3, $4, $5, $6, $7, 'active')
            RETURNING *
        `, [userId, title, description, price, city, property_type, JSON.stringify(features || {})]);
        
        res.status(201).json({
            success: true,
            announcement: announcementResult.rows[0]
        });
        
    } catch (error) {
        console.error('Create announcement error:', error);
        res.status(500).json({ error: 'Failed to create announcement' });
    }
});

// Checkout endpoint
app.post('/api/checkout', authenticateToken, [
    body('product').isIn(['basic_subscription', 'premium_subscription', 'publish_announcement', 'unlock_contact'])
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const { product } = req.body;
        const userId = req.user.id;
        
        // Product configuration
        const products = {
            'basic_subscription': {
                price: 500, // €5.00 in cents
                name: 'Abbonamento Basic',
                type: 'subscription'
            },
            'premium_subscription': {
                price: 10000, // €100.00 in cents
                name: 'Abbonamento Premium',
                type: 'subscription'
            },
            'publish_announcement': {
                price: 5000, // €50.00 in cents
                name: 'Pubblica Annuncio',
                type: 'one_time'
            },
            'unlock_contact': {
                price: 3000, // €30.00 in cents
                name: 'Sblocca Contatto',
                type: 'one_time'
            }
        };
        
        const productConfig = products[product];
        if (!productConfig) {
            return res.status(400).json({ error: 'Invalid product' });
        }
        
        // Create Stripe checkout session
        const session = await stripeClient.checkout.sessions.create({
            payment_method_types: ['card'],
            line_items: [{
                price_data: {
                    currency: 'eur',
                    product_data: {
                        name: productConfig.name,
                    },
                    unit_amount: productConfig.price,
                    ...(productConfig.type === 'subscription' && {
                        recurring: {
                            interval: 'month'
                        }
                    })
                },
                quantity: 1,
            }],
            mode: productConfig.type === 'subscription' ? 'subscription' : 'payment',
            success_url: `${process.env.FRONTEND_URL}/#grazie?session_id={CHECKOUT_SESSION_ID}`,
            cancel_url: `${process.env.FRONTEND_URL}/#errore`,
            client_reference_id: userId,
            metadata: {
                product: product,
                user_id: userId
            }
        });
        
        res.json({
            success: true,
            checkout_url: session.url,
            session_id: session.id
        });
        
    } catch (error) {
        console.error('Checkout error:', error);
        res.status(500).json({ error: 'Failed to create checkout session' });
    }
});

// Stripe webhook endpoint
app.post('/api/stripe/webhook', webhookLimiter, express.raw({ type: 'application/json' }), async (req, res) => {
    const sig = req.headers['stripe-signature'];
    const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET;
    
    let event;
    
    try {
        event = stripeClient.webhooks.constructEvent(req.body, sig, endpointSecret);
    } catch (err) {
        console.error('Webhook signature verification failed:', err.message);
        return res.status(400).send(`Webhook Error: ${err.message}`);
    }
    
    // Ensure idempotency
    const idempotencyKey = req.headers['stripe-signature'];
    
    try {
        await ensureIdempotency(idempotencyKey, async () => {
            switch (event.type) {
                case 'checkout.session.completed':
                    const session = event.data.object;
                    await handleCheckoutCompleted(session);
                    break;
                    
                case 'invoice.payment_succeeded':
                    const invoice = event.data.object;
                    await handleSubscriptionPayment(invoice);
                    break;
                    
                case 'customer.subscription.deleted':
                    const subscription = event.data.object;
                    await handleSubscriptionCancelled(subscription);
                    break;
                    
                default:
                    console.log(`Unhandled event type ${event.type}`);
            }
            
            return { processed: true, event_type: event.type };
        });
        
        res.json({ received: true });
        
    } catch (error) {
        console.error('Webhook processing error:', error);
        res.status(500).json({ error: 'Webhook processing failed' });
    }
});

// Webhook handlers
async function handleCheckoutCompleted(session) {
    const userId = session.client_reference_id;
    const product = session.metadata.product;
    
    if (product.includes('subscription')) {
        // Handle subscription
        await pool.query(`
            INSERT INTO subscriptions (user_id, plan, status, stripe_subscription_id, current_period_end)
            VALUES ($1, $2, 'active', $3, $4)
            ON CONFLICT (user_id) DO UPDATE SET
                plan = $2, status = 'active', stripe_subscription_id = $3, current_period_end = $4
        `, [
            userId, 
            product.replace('_subscription', ''), 
            session.subscription,
            new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) // 30 days from now
        ]);
    } else {
        // Handle one-time purchase
        await pool.query(`
            INSERT INTO purchases (user_id, product, stripe_payment_id, amount)
            VALUES ($1, $2, $3, $4)
        `, [userId, product, session.payment_intent, session.amount_total]);
    }
}

async function handleSubscriptionPayment(invoice) {
    const customerId = invoice.customer;
    
    // Update subscription period
    await pool.query(`
        UPDATE subscriptions 
        SET current_period_end = $1, status = 'active'
        WHERE stripe_customer_id = $2
    `, [new Date(invoice.period_end * 1000), customerId]);
}

async function handleSubscriptionCancelled(subscription) {
    await pool.query(`
        UPDATE subscriptions 
        SET status = 'cancelled'
        WHERE stripe_subscription_id = $1
    `, [subscription.id]);
}

// OTP utilities
function generateOTP() {
    return Math.floor(100000 + Math.random() * 900000).toString();
}

function hashOTP(otp, email) {
    return crypto
        .createHash('sha256')
        .update(otp + email + process.env.OTP_SECRET)
        .digest('hex');
}

// OTP endpoints
app.post('/api/auth/send-otp', [
    body('email').isEmail().normalizeEmail()
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const { email } = req.body;
        const otp = generateOTP();
        const hashedOTP = hashOTP(otp, email);
        
        // Store OTP in Redis with 10 minute expiry
        await redisClient.setEx(`otp:${email}`, 600, hashedOTP);
        
        // In production, send email with OTP
        console.log(`OTP for ${email}: ${otp}`);
        
        res.json({ 
            success: true, 
            message: 'OTP sent to email',
            // Remove in production
            debug_otp: process.env.NODE_ENV === 'development' ? otp : undefined
        });
        
    } catch (error) {
        console.error('Send OTP error:', error);
        res.status(500).json({ error: 'Failed to send OTP' });
    }
});

app.post('/api/auth/verify-otp', [
    body('email').isEmail().normalizeEmail(),
    body('otp').isLength({ min: 6, max: 6 }).isNumeric()
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const { email, otp } = req.body;
        const hashedOTP = hashOTP(otp, email);
        
        // Get stored OTP
        const storedOTP = await redisClient.get(`otp:${email}`);
        
        if (!storedOTP || storedOTP !== hashedOTP) {
            return res.status(400).json({ error: 'Invalid or expired OTP' });
        }
        
        // Remove used OTP
        await redisClient.del(`otp:${email}`);
        
        res.json({ 
            success: true, 
            message: 'OTP verified successfully' 
        });
        
    } catch (error) {
        console.error('Verify OTP error:', error);
        res.status(500).json({ error: 'Failed to verify OTP' });
    }
});

// Error handling middleware
app.use((err, req, res, next) => {
    console.error('Unhandled error:', err);
    res.status(500).json({ 
        error: 'Internal server error',
        ...(process.env.NODE_ENV === 'development' && { details: err.message })
    });
});

// 404 handler
app.use((req, res) => {
    res.status(404).json({ error: 'Endpoint not found' });
});

// Graceful shutdown
process.on('SIGTERM', async () => {
    console.log('SIGTERM received, shutting down gracefully');
    
    await redisClient.quit();
    await pool.end();
    
    process.exit(0);
});

// Start server
app.listen(PORT, () => {
    console.log(`EasyRealEstate API server running on port ${PORT}`);
    console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
});

module.exports = app;
