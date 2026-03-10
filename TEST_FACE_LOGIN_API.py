#!/usr/bin/env python3
"""
Test script for Face Recognition Login API
Verifies the complete face login flow without a real face image
"""

import requests
import json
import base64
import cv2
import numpy as np
from pathlib import Path

# Configuration
API_BASE_URL = "http://localhost:8000/api"
TEST_IMAGE_PATH = "test_face_image.jpg"  # Optional: actual face image

class FaceLoginTester:
    """Test the face recognition login endpoint."""
    
    def __init__(self, base_url=API_BASE_URL):
        self.base_url = base_url
        self.session = requests.Session()
        self.test_results = []
    
    def log(self, message: str, level: str = "INFO"):
        """Log test messages."""
        print(f"[{level}] {message}")
    
    def create_dummy_image(self, width=640, height=480) -> str:
        """
        Create a dummy RGB image and convert to base64.
        In real scenarios, use actual face images.
        """
        try:
            # Create a dummy RGB image (gray background)
            img = np.ones((height, width, 3), dtype=np.uint8) * 128
            
            # Add some variation (optional)
            for i in range(100):
                x = np.random.randint(0, width)
                y = np.random.randint(0, height)
                cv2.circle(img, (x, y), 5, (255, 0, 0), -1)
            
            # Encode to JPEG
            _, buffer = cv2.imencode('.jpg', img)
            img_base64 = base64.b64encode(buffer).decode('utf-8')
            
            # Add data URL prefix
            return f"data:image/jpeg;base64,{img_base64}"
        
        except Exception as e:
            self.log(f"Failed to create dummy image: {e}", "ERROR")
            return None
    
    def load_test_image(self) -> str:
        """
        Load test image from file and convert to base64.
        """
        try:
            if not Path(TEST_IMAGE_PATH).exists():
                self.log(f"Test image not found at {TEST_IMAGE_PATH}, creating dummy image", "WARN")
                return self.create_dummy_image()
            
            with open(TEST_IMAGE_PATH, 'rb') as f:
                img_data = base64.b64encode(f.read()).decode('utf-8')
            
            return f"data:image/jpeg;base64,{img_data}"
        
        except Exception as e:
            self.log(f"Failed to load image: {e}", "ERROR")
            return None
    
    def test_health_check(self) -> bool:
        """Test API health check."""
        self.log("Testing API health check...")
        
        try:
            response = self.session.get(f"{self.base_url.replace('/api', '')}/health")
            
            if response.status_code == 200:
                data = response.json()
                self.log(f"✓ Health check passed: {data.get('status')}", "SUCCESS")
                self.test_results.append(("Health Check", True, response.status_code))
                return True
            else:
                self.log(f"✗ Health check failed with status {response.status_code}", "ERROR")
                self.test_results.append(("Health Check", False, response.status_code))
                return False
        
        except Exception as e:
            self.log(f"✗ Health check error: {e}", "ERROR")
            self.test_results.append(("Health Check", False, str(e)))
            return False
    
    def test_face_login_invalid_image(self) -> bool:
        """Test face login with invalid/empty image."""
        self.log("\nTesting face login with invalid image...")
        
        try:
            payload = {"image_data": ""}
            response = self.session.post(
                f"{self.base_url}/auth/face-login",
                json=payload
            )
            
            if response.status_code == 400:
                self.log(f"✓ Correctly rejected invalid image: {response.status_code}", "SUCCESS")
                self.test_results.append(("Invalid Image Test", True, response.status_code))
                return True
            else:
                self.log(f"✗ Unexpected response: {response.status_code}", "WARN")
                self.test_results.append(("Invalid Image Test", False, response.status_code))
                return False
        
        except Exception as e:
            self.log(f"✗ Test error: {e}", "ERROR")
            self.test_results.append(("Invalid Image Test", False, str(e)))
            return False
    
    def test_face_login_dummy_image(self) -> bool:
        """Test face login with dummy image (will likely not match)."""
        self.log("\nTesting face login with dummy image...")
        
        try:
            # Create or load test image
            img_data = self.load_test_image()
            if not img_data:
                self.log("✗ Could not prepare test image", "ERROR")
                return False
            
            self.log(f"Sending image (size: {len(img_data)} bytes)...", "INFO")
            
            payload = {"image_data": img_data}
            response = self.session.post(
                f"{self.base_url}/auth/face-login",
                json=payload,
                timeout=30  # Face processing can take time
            )
            
            self.log(f"Response status: {response.status_code}", "INFO")
            
            if response.status_code == 200:
                # Face recognized!
                data = response.json()
                self.log(f"✓ Face recognized successfully!", "SUCCESS")
                self.log(f"  - User ID: {data.get('user_id')}", "INFO")
                self.log(f"  - Name: {data.get('name')}", "INFO")
                self.log(f"  - Confidence: {data.get('confidence')}", "INFO")
                self.log(f"  - Token: {data.get('access_token')[:20]}...", "INFO")
                self.test_results.append(("Face Login Success", True, 200))
                return True
            
            elif response.status_code == 401:
                # Face not recognized (expected for dummy image)
                data = response.json()
                self.log(f"✓ Face not recognized (expected): {data.get('detail')}", "WARN")
                self.test_results.append(("Face Login (No Match)", True, 401))
                return True
            
            elif response.status_code == 400:
                # Bad request (no face detected, etc.)
                data = response.json()
                self.log(f"✓ No face detected (expected): {data.get('detail')}", "WARN")
                self.test_results.append(("Face Login (No Face)", True, 400))
                return True
            
            else:
                self.log(f"✗ Unexpected status: {response.status_code}", "ERROR")
                self.log(f"  Response: {response.text}", "ERROR")
                self.test_results.append(("Face Login", False, response.status_code))
                return False
        
        except requests.Timeout:
            self.log("✗ Request timeout (face processing took too long)", "ERROR")
            self.test_results.append(("Face Login", False, "TIMEOUT"))
            return False
        
        except Exception as e:
            self.log(f"✗ Test error: {e}", "ERROR")
            self.test_results.append(("Face Login", False, str(e)))
            return False
    
    def test_face_login_with_actual_image(self) -> bool:
        """
        Test face login with actual captured face image.
        Use this with a real face image for actual testing.
        """
        self.log("\nTesting face login with actual image...")
        
        if not Path(TEST_IMAGE_PATH).exists():
            self.log(f"ⓘ Skipping actual image test (no image at {TEST_IMAGE_PATH})", "WARN")
            return None
        
        try:
            img_data = self.load_test_image()
            if not img_data:
                return False
            
            payload = {"image_data": img_data}
            response = self.session.post(
                f"{self.base_url}/auth/face-login",
                json=payload,
                timeout=30
            )
            
            if response.status_code == 200:
                data = response.json()
                self.log(f"✓ Face login successful with actual image!", "SUCCESS")
                self.log(f"  - Token: {data.get('access_token')[:20]}...", "INFO")
                self.test_results.append(("Actual Image Test", True, 200))
                
                # Verify token can be used
                token = data.get('access_token')
                return self.test_token_validity(token)
            
            else:
                self.log(f"✗ Face not recognized in actual image: {response.status_code}", "WARN")
                self.test_results.append(("Actual Image Test", False, response.status_code))
                return False
        
        except Exception as e:
            self.log(f"✗ Test error: {e}", "ERROR")
            self.test_results.append(("Actual Image Test", False, str(e)))
            return False
    
    def test_token_validity(self, token: str) -> bool:
        """Test if returned token can be used for API requests."""
        self.log("\nTesting token validity...")
        
        try:
            headers = {"Authorization": f"Bearer {token}"}
            response = self.session.get(
                f"{self.base_url}/auth/me",
                headers=headers
            )
            
            if response.status_code == 200:
                self.log("✓ Token is valid and can be used for API requests", "SUCCESS")
                self.test_results.append(("Token Validity", True, 200))
                return True
            
            else:
                self.log(f"✗ Token validation failed: {response.status_code}", "ERROR")
                self.test_results.append(("Token Validity", False, response.status_code))
                return False
        
        except Exception as e:
            self.log(f"✗ Token test error: {e}", "ERROR")
            self.test_results.append(("Token Validity", False, str(e)))
            return False
    
    def print_summary(self):
        """Print test summary."""
        self.log("\n" + "="*60, "INFO")
        self.log("TEST SUMMARY", "INFO")
        self.log("="*60, "INFO")
        
        passed = sum(1 for _, success, _ in self.test_results if success)
        total = len(self.test_results)
        
        for test_name, success, status in self.test_results:
            status_str = "✓ PASS" if success else "✗ FAIL"
            self.log(f"{status_str} - {test_name} ({status})", "INFO")
        
        self.log("="*60, "INFO")
        self.log(f"Total: {passed}/{total} tests passed", "SUCCESS" if passed == total else "WARN")
        self.log("="*60, "INFO")
    
    def run_all_tests(self):
        """Run all tests."""
        self.log("="*60)
        self.log("Face Recognition Login API Test Suite", "INFO")
        self.log("="*60)
        
        self.test_health_check()
        self.test_face_login_invalid_image()
        self.test_face_login_dummy_image()
        
        # Optional: test with actual image if available
        actual_test_result = self.test_face_login_with_actual_image()
        
        self.print_summary()
        
        return all(success for _, success, _ in self.test_results)


def main():
    """Main test execution."""
    tester = FaceLoginTester()
    
    try:
        success = tester.run_all_tests()
        exit(0 if success else 1)
    
    except KeyboardInterrupt:
        print("\n✗ Tests interrupted by user")
        exit(2)
    
    except Exception as e:
        print(f"\n✗ Unexpected error: {e}")
        exit(1)


if __name__ == "__main__":
    main()
