-- EasyRealEstate Garda Lake Database Schema
-- PostgreSQL Database Initialization Script

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Users table
CREATE TABLE IF NOT EXISTS users (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT,
    stripe_customer_id TEXT,
    role TEXT DEFAULT 'visitor' CHECK (role IN ('visitor', 'user', 'premium', 'admin')),
    email_verified BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Subscriptions table
CREATE TABLE IF NOT EXISTS subscriptions (
    id SERIAL PRIMARY KEY,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    plan TEXT NOT NULL CHECK (plan IN ('basic', 'premium')),
    status TEXT NOT NULL CHECK (status IN ('active', 'cancelled', 'past_due', 'incomplete')),
    stripe_subscription_id TEXT,
    stripe_customer_id TEXT,
    current_period_start TIMESTAMPTZ,
    current_period_end TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id)
);

-- Announcements table
CREATE TABLE IF NOT EXISTS announcements (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    price NUMERIC(12, 2) NOT NULL,
    city TEXT NOT NULL,
    address TEXT,
    property_type TEXT CHECK (property_type IN ('apartment', 'house', 'villa', 'commercial', 'land')),
    bedrooms INTEGER,
    bathrooms INTEGER,
    square_meters INTEGER,
    features JSONB DEFAULT '{}',
    media JSONB DEFAULT '[]',
    contact_info JSONB DEFAULT '{}',
    status TEXT DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'sold', 'rented')),
    views_count INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Purchases table
CREATE TABLE IF NOT EXISTS purchases (
    id SERIAL PRIMARY KEY,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    product TEXT NOT NULL CHECK (product IN ('publish_announcement', 'unlock_contact', 'premium_upgrade')),
    stripe_payment_id TEXT,
    stripe_session_id TEXT,
    amount INTEGER NOT NULL, -- Amount in cents
    currency TEXT DEFAULT 'eur',
    status TEXT DEFAULT 'completed' CHECK (status IN ('pending', 'completed', 'failed', 'refunded')),
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Contact unlocks table (tracks which contacts have been unlocked by which users)
CREATE TABLE IF NOT EXISTS contact_unlocks (
    id SERIAL PRIMARY KEY,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    announcement_id UUID REFERENCES announcements(id) ON DELETE CASCADE,
    purchase_id INTEGER REFERENCES purchases(id),
    unlocked_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id, announcement_id)
);

-- User sessions table (for JWT token management)
CREATE TABLE IF NOT EXISTS user_sessions (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    token_hash TEXT NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    last_used_at TIMESTAMPTZ DEFAULT NOW(),
    user_agent TEXT,
    ip_address INET
);

-- Audit log table
CREATE TABLE IF NOT EXISTS audit_logs (
    id SERIAL PRIMARY KEY,
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    action TEXT NOT NULL,
    resource_type TEXT,
    resource_id TEXT,
    old_values JSONB,
    new_values JSONB,
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_stripe_customer ON users(stripe_customer_id);
CREATE INDEX IF NOT EXISTS idx_subscriptions_user_id ON subscriptions(user_id);
CREATE INDEX IF NOT EXISTS idx_subscriptions_status ON subscriptions(status);
CREATE INDEX IF NOT EXISTS idx_announcements_user_id ON announcements(user_id);
CREATE INDEX IF NOT EXISTS idx_announcements_city ON announcements(city);
CREATE INDEX IF NOT EXISTS idx_announcements_price ON announcements(price);
CREATE INDEX IF NOT EXISTS idx_announcements_status ON announcements(status);
CREATE INDEX IF NOT EXISTS idx_announcements_created_at ON announcements(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_purchases_user_id ON purchases(user_id);
CREATE INDEX IF NOT EXISTS idx_purchases_product ON purchases(product);
CREATE INDEX IF NOT EXISTS idx_contact_unlocks_user_announcement ON contact_unlocks(user_id, announcement_id);
CREATE INDEX IF NOT EXISTS idx_user_sessions_user_id ON user_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_user_sessions_expires_at ON user_sessions(expires_at);
CREATE INDEX IF NOT EXISTS idx_audit_logs_user_id ON audit_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON audit_logs(created_at DESC);

-- Full-text search index for announcements
CREATE INDEX IF NOT EXISTS idx_announcements_search ON announcements 
USING GIN (to_tsvector('italian', title || ' ' || description || ' ' || city));

-- Triggers for updated_at timestamps
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_subscriptions_updated_at BEFORE UPDATE ON subscriptions
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_announcements_updated_at BEFORE UPDATE ON announcements
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Function to increment announcement views
CREATE OR REPLACE FUNCTION increment_announcement_views(announcement_uuid UUID)
RETURNS VOID AS $$
BEGIN
    UPDATE announcements 
    SET views_count = views_count + 1 
    WHERE id = announcement_uuid;
END;
$$ LANGUAGE plpgsql;

-- Function to check user subscription status
CREATE OR REPLACE FUNCTION check_user_subscription(user_uuid UUID)
RETURNS TABLE(
    has_subscription BOOLEAN,
    plan TEXT,
    status TEXT,
    expires_at TIMESTAMPTZ
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        CASE WHEN s.id IS NOT NULL THEN TRUE ELSE FALSE END as has_subscription,
        s.plan,
        s.status,
        s.current_period_end as expires_at
    FROM users u
    LEFT JOIN subscriptions s ON u.id = s.user_id 
        AND s.status = 'active' 
        AND s.current_period_end > NOW()
    WHERE u.id = user_uuid;
END;
$$ LANGUAGE plpgsql;

-- Function to check if user can publish announcements
CREATE OR REPLACE FUNCTION can_user_publish(user_uuid UUID)
RETURNS BOOLEAN AS $$
DECLARE
    subscription_status RECORD;
    recent_purchase RECORD;
BEGIN
    -- Check for active premium subscription
    SELECT INTO subscription_status * FROM check_user_subscription(user_uuid);
    
    IF subscription_status.has_subscription AND subscription_status.plan = 'premium' THEN
        RETURN TRUE;
    END IF;
    
    -- Check for recent publish purchase (within 30 days)
    SELECT INTO recent_purchase *
    FROM purchases 
    WHERE user_id = user_uuid 
        AND product = 'publish_announcement' 
        AND status = 'completed'
        AND created_at > NOW() - INTERVAL '30 days'
    LIMIT 1;
    
    IF recent_purchase.id IS NOT NULL THEN
        RETURN TRUE;
    END IF;
    
    RETURN FALSE;
END;
$$ LANGUAGE plpgsql;

-- Function to check if user can unlock contacts
CREATE OR REPLACE FUNCTION can_user_unlock_contact(user_uuid UUID, announcement_uuid UUID)
RETURNS BOOLEAN AS $$
DECLARE
    subscription_status RECORD;
    existing_unlock RECORD;
    recent_purchase RECORD;
BEGIN
    -- Check if already unlocked
    SELECT INTO existing_unlock *
    FROM contact_unlocks 
    WHERE user_id = user_uuid AND announcement_id = announcement_uuid;
    
    IF existing_unlock.id IS NOT NULL THEN
        RETURN TRUE;
    END IF;
    
    -- Check for active premium subscription
    SELECT INTO subscription_status * FROM check_user_subscription(user_uuid);
    
    IF subscription_status.has_subscription AND subscription_status.plan = 'premium' THEN
        RETURN TRUE;
    END IF;
    
    -- Check for recent unlock purchase
    SELECT INTO recent_purchase *
    FROM purchases 
    WHERE user_id = user_uuid 
        AND product = 'unlock_contact' 
        AND status = 'completed'
        AND created_at > NOW() - INTERVAL '1 day'
    ORDER BY created_at DESC
    LIMIT 1;
    
    IF recent_purchase.id IS NOT NULL THEN
        RETURN TRUE;
    END IF;
    
    RETURN FALSE;
END;
$$ LANGUAGE plpgsql;

-- Insert sample data for development
INSERT INTO users (name, email, role) VALUES 
    ('Admin User', 'admin@easyrealestate.com', 'admin'),
    ('Test User', 'test@example.com', 'user')
ON CONFLICT (email) DO NOTHING;

-- Insert sample announcements for development
INSERT INTO announcements (
    user_id, 
    title, 
    description, 
    price, 
    city, 
    property_type, 
    bedrooms, 
    bathrooms, 
    square_meters,
    features
) VALUES 
    (
        (SELECT id FROM users WHERE email = 'test@example.com' LIMIT 1),
        'Villa con Vista Lago',
        'Splendida villa con vista panoramica sul Lago di Garda, completamente ristrutturata con finiture di pregio. Giardino privato e accesso diretto al lago.',
        850000,
        'Desenzano del Garda',
        'villa',
        4,
        3,
        200,
        '{"garden": true, "lake_view": true, "parking": true, "terrace": true}'
    ),
    (
        (SELECT id FROM users WHERE email = 'test@example.com' LIMIT 1),
        'Appartamento Centro Storico',
        'Elegante appartamento nel cuore del centro storico di Sirmione, a pochi passi dalle Grotte di Catullo. Completamente arredato.',
        450000,
        'Sirmione',
        'apartment',
        2,
        1,
        85,
        '{"furnished": true, "historic_center": true, "air_conditioning": true}'
    ),
    (
        (SELECT id FROM users WHERE email = 'test@example.com' LIMIT 1),
        'Attico con Terrazza',
        'Moderno attico con ampia terrazza panoramica, vista lago e monti. Doppi servizi e posto auto coperto.',
        320000,
        'Peschiera del Garda',
        'apartment',
        3,
        2,
        120,
        '{"terrace": true, "panoramic_view": true, "covered_parking": true, "elevator": true}'
    )
ON CONFLICT DO NOTHING;

-- Create views for common queries
CREATE OR REPLACE VIEW active_announcements AS
SELECT 
    a.*,
    u.name as owner_name,
    u.email as owner_email
FROM announcements a
JOIN users u ON a.user_id = u.id
WHERE a.status = 'active';

CREATE OR REPLACE VIEW user_subscription_status AS
SELECT 
    u.id as user_id,
    u.name,
    u.email,
    s.plan,
    s.status as subscription_status,
    s.current_period_end,
    CASE 
        WHEN s.status = 'active' AND s.current_period_end > NOW() THEN TRUE 
        ELSE FALSE 
    END as has_active_subscription
FROM users u
LEFT JOIN subscriptions s ON u.id = s.user_id;

-- Grant permissions (adjust as needed for your environment)
-- GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO easyrealestate_user;
-- GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO easyrealestate_user;
-- GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO easyrealestate_user;

-- Final message
SELECT 'EasyRealEstate Garda Lake database schema created successfully!' as message;
