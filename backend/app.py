"""
EasyRealEstate Garda Lake - Backend API
Flask application with essential endpoints for visitor tracking, Stripe webhooks, and basic API
"""

from flask import Flask, request, jsonify
from flask_cors import CORS
import os
import json
import hashlib
import hmac
from datetime import datetime, timedelta
from functools import wraps
import redis

# Initialize Flask app
app = Flask(__name__)

# CORS configuration - allow all origins for development
CORS(app, resources={
    r"/api/*": {
        "origins": "*",
        "methods": ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
        "allow_headers": ["Content-Type", "Authorization"]
    }
})

# Configuration
app.config["SECRET_KEY"] = os.environ.get("JWT_SECRET", "dev_secret_key_change_in_production")
STRIPE_WEBHOOK_SECRET = os.environ.get("STRIPE_WEBHOOK_SECRET", "whsec_test_secret")
REDIS_URL = os.environ.get("REDIS_URL", "redis://localhost:6379")

# Initialize Redis client (for visitor counter and caching)
try:
    redis_client = redis.from_url(REDIS_URL, decode_responses=True)
    redis_client.ping()
    print("✓ Redis connected successfully")
except Exception as e:
    print(f"⚠ Redis connection failed: {e}")
    redis_client = None

# In-memory fallback for visitor counter
visitor_data = {
    "total": 0,
    "today": 0,
    "last_reset": datetime.now().date().isoformat()
}

# ============================================================================
# HELPER FUNCTIONS
# ============================================================================

def get_visitor_count():
    """Get current visitor count from Redis or in-memory storage"""
    today = datetime.now().date().isoformat()
    
    if redis_client:
        try:
            # Get today's count from Redis
            count = redis_client.get(f"visitors:{today}")
            return int(count) if count else 0
        except Exception as e:
            print(f"Redis error: {e}")
    
    # Fallback to in-memory
    if visitor_data["last_reset"] != today:
        visitor_data["today"] = 0
        visitor_data["last_reset"] = today
    
    return visitor_data["today"]

def increment_visitor_count():
    """Increment visitor count"""
    today = datetime.now().date().isoformat()
    
    if redis_client:
        try:
            redis_client.incr(f"visitors:{today}")
            redis_client.expire(f"visitors:{today}", 86400 * 30)  # Keep for 30 days
            return True
        except Exception as e:
            print(f"Redis error: {e}")
    
    # Fallback to in-memory
    if visitor_data["last_reset"] != today:
        visitor_data["today"] = 1
        visitor_data["last_reset"] = today
    else:
        visitor_data["today"] += 1
    
    visitor_data["total"] += 1
    return True

def verify_stripe_signature(payload, sig_header):
    """Verify Stripe webhook signature"""
    try:
        # Compute the expected signature
        timestamp = sig_header.split(",")[0].split("=")[1]
        signature = sig_header.split(",")[1].split("=")[1]
        
        signed_payload = f"{timestamp}.{payload}"
        expected_sig = hmac.new(
            STRIPE_WEBHOOK_SECRET.encode("utf-8"),
            signed_payload.encode("utf-8"),
            hashlib.sha256
        ).hexdigest()
        
        return hmac.compare_digest(expected_sig, signature)
    except Exception as e:
        print(f"Signature verification error: {e}")
        return False

# ============================================================================
# API ENDPOINTS
# ============================================================================

@app.route("/health", methods=["GET"])
def health_check():
    """Health check endpoint"""
    redis_status = "connected" if redis_client else "disconnected"
    return jsonify({
        "status": "healthy",
        "timestamp": datetime.now().isoformat(),
        "redis": redis_status,
        "version": "1.0.0"
    }), 200

@app.route("/api/metrics/visitors", methods=["GET"])
def get_visitors():
    """Get current visitor count"""
    try:
        count = get_visitor_count()
        return jsonify({
            "count": count,
            "date": datetime.now().date().isoformat()
        }), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route("/api/metrics/visitors/track", methods=["POST"])
def track_visitor():
    """Track a new visitor"""
    try:
        increment_visitor_count()
        count = get_visitor_count()
        return jsonify({
            "success": True,
            "count": count
        }), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route("/api/webhooks/stripe", methods=["POST"])
def stripe_webhook():
    """
    Stripe webhook endpoint
    Handles payment events from Stripe
    """
    payload = request.data.decode("utf-8")
    sig_header = request.headers.get("Stripe-Signature")
    
    if not sig_header:
        return jsonify({"error": "Missing signature"}), 400
    
    # Verify signature (in production)
    if os.environ.get("NODE_ENV") == "production":
        if not verify_stripe_signature(payload, sig_header):
            return jsonify({"error": "Invalid signature"}), 400
    
    try:
        event = json.loads(payload)
        event_type = event.get("type")
        
        print(f"Received Stripe webhook: {event_type}")
        
        # Handle different event types
        if event_type == "checkout.session.completed":
            session = event["data"]["object"]
            handle_checkout_completed(session)
        
        elif event_type == "customer.subscription.created":
            subscription = event["data"]["object"]
            handle_subscription_created(subscription)
        
        elif event_type == "customer.subscription.updated":
            subscription = event["data"]["object"]
            handle_subscription_updated(subscription)
        
        elif event_type == "customer.subscription.deleted":
            subscription = event["data"]["object"]
            handle_subscription_deleted(subscription)
        
        elif event_type == "payment_intent.succeeded":
            payment_intent = event["data"]["object"]
            handle_payment_succeeded(payment_intent)
        
        elif event_type == "payment_intent.payment_failed":
            payment_intent = event["data"]["object"]
            handle_payment_failed(payment_intent)
        
        return jsonify({"received": True}), 200
    
    except Exception as e:
        print(f"Webhook error: {e}")
        return jsonify({"error": str(e)}), 500

# ============================================================================
# STRIPE WEBHOOK HANDLERS
# ============================================================================

def handle_checkout_completed(session):
    """Handle successful checkout"""
    print(f"Checkout completed: {session.get("id")}")
    customer_email = session.get("customer_email")
    amount_total = session.get("amount_total")
    
    # Log the purchase
    if redis_client:
        purchase_key = f"purchase:{session.get("id")}"
        redis_client.hset(purchase_key, mapping={
            "customer_email": customer_email or "unknown",
            "amount": amount_total or 0,
            "timestamp": datetime.now().isoformat(),
            "status": "completed"
        })
        redis_client.expire(purchase_key, 86400 * 90)  # Keep for 90 days
    
    # TODO: Send confirmation email
    # TODO: Update user permissions in database

def handle_subscription_created(subscription):
    """Handle new subscription"""
    print(f"Subscription created: {subscription.get("id")}")
    customer_id = subscription.get("customer")
    plan_id = subscription.get("items", {}).get("data", [{}])[0].get("price", {}).get("id")
    
    # TODO: Update user role to 'user' or 'premium' based on plan
    # TODO: Send welcome email

def handle_subscription_updated(subscription):
    """Handle subscription update"""
    print(f"Subscription updated: {subscription.get("id")}")
    status = subscription.get("status")
    
    # TODO: Update user subscription status in database

def handle_subscription_deleted(subscription):
    """Handle subscription cancellation"""
    print(f"Subscription deleted: {subscription.get("id")}")
    customer_id = subscription.get("customer")
    
    # TODO: Downgrade user to 'visitor' role
    # TODO: Send cancellation confirmation email

def handle_payment_succeeded(payment_intent):
    """Handle successful payment"""
    print(f"Payment succeeded: {payment_intent.get("id")}")
    amount = payment_intent.get("amount")
    
    # TODO: Process one-time purchase (publish announcement or unlock contact)

def handle_payment_failed(payment_intent):
    """Handle failed payment"""
    print(f"Payment failed: {payment_intent.get("id")}")
    
    # TODO: Notify user of payment failure
    # TODO: Log failure for monitoring

# ============================================================================
# ANNOUNCEMENTS API (Placeholder)
# ============================================================================

@app.route("/api/announcements", methods=["GET"])
def get_announcements():
    """Get list of announcements"""
    # TODO: Fetch from database
    sample_announcements = [
        {
            "id": "1",
            "title": "Villa con Vista Lago",
            "location": "Desenzano del Garda",
            "price": 850000,
            "type": "villa",
            "bedrooms": 4,
            "bathrooms": 3,
            "sqm": 200,
            "status": "active"
        },
        {
            "id": "2",
            "title": "Appartamento Centro Storico",
            "location": "Sirmione",
            "price": 450000,
            "type": "apartment",
            "bedrooms": 2,
            "bathrooms": 1,
            "sqm": 85,
            "status": "active"
        }
    ]
    
    return jsonify({
        "announcements": sample_announcements,
        "total": len(sample_announcements)
    }), 200

@app.route("/api/announcements/<announcement_id>", methods=["GET"])
def get_announcement(announcement_id):
    """Get single announcement details"""
    # TODO: Fetch from database
    return jsonify({
        "id": announcement_id,
        "title": "Villa con Vista Lago",
        "description": "Splendida villa con vista panoramica sul Lago di Garda",
        "price": 850000,
        "location": "Desenzano del Garda",
        "type": "villa",
        "bedrooms": 4,
        "bathrooms": 3,
        "sqm": 200
    }), 200

# ============================================================================
# CONTACT FORM API
# ============================================================================

@app.route("/api/contact", methods=["POST"])
def submit_contact_form():
    """Handle contact form submission"""
    try:
        data = request.get_json()
        
        # Validate required fields
        required_fields = ["name", "email", "subject", "message"]
        for field in required_fields:
            if not data.get(field):
                return jsonify({"error": f"Missing required field: {field}"}), 400
        
        # TODO: Send email notification
        # TODO: Store in database
        
        print(f"Contact form submitted: {data.get("email")}")
        
        return jsonify({
            "success": True,
            "message": "Messaggio inviato con successo"
        }), 200
    
    except Exception as e:
        return jsonify({"error": str(e)}), 500

# ============================================================================
# ERROR HANDLERS
# ============================================================================

@app.errorhandler(404)
def not_found(error):
    return jsonify({"error": "Endpoint not found"}), 404

@app.errorhandler(500)
def internal_error(error):
    return jsonify({"error": "Internal server error"}), 500

# ============================================================================
# MAIN
# ============================================================================

if __name__ == "__main__":
    port = int(os.environ.get("PORT", 3000))
    debug = os.environ.get("NODE_ENV") != "production"
    
    print(f"""
    ╔════════════════════════════════════════════════════════════╗
    ║  EasyRealEstate Garda Lake - Backend API                  ║
    ║  Version: 1.0.0                                            ║
    ║  Port: {port}                                                 ║
    ║  Environment: {"Production" if not debug else "Development"}                                  ║
    ╚════════════════════════════════════════════════════════════╝
    """)
    
    app.run(host="0.0.0.0", port=port, debug=debug)

