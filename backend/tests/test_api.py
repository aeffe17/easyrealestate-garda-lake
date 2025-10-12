"""
EasyRealEstate Backend API - Unit Tests
Testing suite for Flask API endpoints
"""

import unittest
import json
from app import app

class TestHealthEndpoint(unittest.TestCase):
    """Test health check endpoint"""
    
    def setUp(self):
        self.app = app.test_client()
        self.app.testing = True
    
    def test_health_check(self):
        """Test /health endpoint returns 200"""
        response = self.app.get("/health")
        self.assertEqual(response.status_code, 200)
        
        data = json.loads(response.data)
        self.assertEqual(data["status"], "healthy")
        self.assertIn("timestamp", data)
        self.assertIn("redis", data)

class TestVisitorMetrics(unittest.TestCase):
    """Test visitor tracking endpoints"""
    
    def setUp(self):
        self.app = app.test_client()
        self.app.testing = True
    
    def test_get_visitors(self):
        """Test GET /api/metrics/visitors"""
        response = self.app.get("/api/metrics/visitors")
        self.assertEqual(response.status_code, 200)
        
        data = json.loads(response.data)
        self.assertIn("count", data)
        self.assertIn("date", data)
        self.assertIsInstance(data["count"], int)
    
    def test_track_visitor(self):
        """Test POST /api/metrics/visitors/track"""
        response = self.app.post("/api/metrics/visitors/track")
        self.assertEqual(response.status_code, 200)
        
        data = json.loads(response.data)
        self.assertTrue(data["success"])
        self.assertIn("count", data)

class TestAnnouncementsAPI(unittest.TestCase):
    """Test announcements endpoints"""
    
    def setUp(self):
        self.app = app.test_client()
        self.app.testing = True
    
    def test_get_announcements(self):
        """Test GET /api/announcements"""
        response = self.app.get("/api/announcements")
        self.assertEqual(response.status_code, 200)
        
        data = json.loads(response.data)
        self.assertIn("announcements", data)
        self.assertIn("total", data)
        self.assertIsInstance(data["announcements"], list)
    
    def test_get_single_announcement(self):
        """Test GET /api/announcements/<id>"""
        response = self.app.get("/api/announcements/1")
        self.assertEqual(response.status_code, 200)
        
        data = json.loads(response.data)
        self.assertIn("id", data)
        self.assertIn("title", data)
        self.assertIn("price", data)

class TestContactForm(unittest.TestCase):
    """Test contact form endpoint"""
    
    def setUp(self):
        self.app = app.test_client()
        self.app.testing = True
    
    def test_submit_contact_form_success(self):
        """Test successful contact form submission"""
        payload = {
            "name": "Mario Rossi",
            "email": "mario@example.com",
            "subject": "Test",
            "message": "Test message"
        }
        
        response = self.app.post(
            "/api/contact",
            data=json.dumps(payload),
            content_type="application/json"
        )
        
        self.assertEqual(response.status_code, 200)
        data = json.loads(response.data)
        self.assertTrue(data["success"])
    
    def test_submit_contact_form_missing_fields(self):
        """Test contact form with missing fields"""
        payload = {
            "name": "Mario Rossi",
            "email": "mario@example.com"
            # Missing subject and message
        }
        
        response = self.app.post(
            "/api/contact",
            data=json.dumps(payload),
            content_type="application/json"
        )
        
        self.assertEqual(response.status_code, 400)
        data = json.loads(response.data)
        self.assertIn("error", data)

class TestStripeWebhook(unittest.TestCase):
    """Test Stripe webhook endpoint"""
    
    def setUp(self):
        self.app = app.test_client()
        self.app.testing = True
    
    def test_webhook_missing_signature(self):
        """Test webhook without signature header"""
        payload = json.dumps({"type": "test.event"})
        
        response = self.app.post(
            "/api/webhooks/stripe",
            data=payload,
            content_type="application/json"
        )
        
        self.assertEqual(response.status_code, 400)
        data = json.loads(response.data)
        self.assertIn("error", data)
    
    def test_webhook_with_signature(self):
        """Test webhook with signature (development mode)"""
        payload = json.dumps({
            "type": "checkout.session.completed",
            "data": {
                "object": {
                    "id": "cs_test_123",
                    "customer_email": "test@example.com",
                    "amount_total": 500
                }
            }
        })
        
        response = self.app.post(
            "/api/webhooks/stripe",
            data=payload,
            content_type="application/json",
            headers={
                "Stripe-Signature": "t=123,v1=fake_signature"
            }
        )
        
        # In development mode, signature verification is skipped
        self.assertEqual(response.status_code, 200)
        data = json.loads(response.data)
        self.assertTrue(data["received"])

class TestErrorHandlers(unittest.TestCase):
    """Test error handlers"""
    
    def setUp(self):
        self.app = app.test_client()
        self.app.testing = True
    
    def test_404_error(self):
        """Test 404 error handler"""
        response = self.app.get("/api/nonexistent")
        self.assertEqual(response.status_code, 404)
        
        data = json.loads(response.data)
        self.assertIn("error", data)

class TestCORS(unittest.TestCase):
    """Test CORS configuration"""
    
    def setUp(self):
        self.app = app.test_client()
        self.app.testing = True
    
    def test_cors_headers(self):
        """Test CORS headers are present"""
        response = self.app.options("/api/metrics/visitors")
        self.assertIn("Access-Control-Allow-Origin", response.headers)
        self.assertIn("Access-Control-Allow-Methods", response.headers)

if __name__ == "__main__":
    unittest.main()

