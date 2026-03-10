"""
Face recognition engine using FaceNet and MTCNN.
Handles face detection, embedding generation, and matching.
"""

import numpy as np
import cv2
import base64
from typing import Optional, List, Tuple, Dict
import logging
from io import BytesIO
from PIL import Image

logger = logging.getLogger(__name__)

# Lazy load models to avoid loading on import
_facenet_model = None
_mtcnn_detector = None


def get_facenet_model():
    """Load FaceNet model lazily."""
    global _facenet_model
    if _facenet_model is None:
        try:
            from facenet_pytorch import InceptionResnetV1
            _facenet_model = InceptionResnetV1(pretrained='vggface2')
            _facenet_model.eval()
            logger.info("FaceNet model loaded")
        except Exception as e:
            logger.error(f"Failed to load FaceNet model: {e}")
    return _facenet_model


def get_mtcnn_detector():
    """Load MTCNN face detector lazily."""
    global _mtcnn_detector
    if _mtcnn_detector is None:
        try:
            from facenet_pytorch import MTCNN
            _mtcnn_detector = MTCNN(keep_all=True, device='cpu')
            logger.info("MTCNN detector loaded")
        except Exception as e:
            logger.error(f"Failed to load MTCNN detector: {e}")
    return _mtcnn_detector


class FaceRecognizer:
    """Face recognition engine for student identification."""
    
    def __init__(self):
        """Initialize face recognizer."""
        self.facenet = None
        self.mtcnn = None
        self.embedding_dim = 512
        
    def _ensure_models_loaded(self):
        """Ensure all models are loaded."""
        if self.facenet is None:
            self.facenet = get_facenet_model()
        if self.mtcnn is None:
            self.mtcnn = get_mtcnn_detector()
    
    def decode_base64_image(self, base64_str: str) -> Optional[np.ndarray]:
        """
        Decode base64 encoded image to numpy array.
        
        Args:
            base64_str (str): Base64 encoded image string
            
        Returns:
            Optional[np.ndarray]: Image as numpy array or None if decoding fails
        """
        try:
            # Remove data URL prefix if present
            if isinstance(base64_str, str) and base64_str.startswith('data:image'):
                base64_str = base64_str.split(',')[1]
            
            img_data = base64.b64decode(base64_str)
            img = Image.open(BytesIO(img_data))
            img_array = np.array(img)
            
            # Convert RGBA to RGB if needed
            if len(img_array.shape) == 3 and img_array.shape[2] == 4:
                img_array = cv2.cvtColor(img_array, cv2.COLOR_RGBA2RGB)
            
            return img_array
        except Exception as e:
            logger.error(f"Failed to decode base64 image: {e}")
            return None
    
    def detect_faces(self, image: np.ndarray) -> List[Tuple[np.ndarray, np.ndarray]]:
        """
        Detect faces in image using MTCNN.
        
        Args:
            image (np.ndarray): Input image
            
        Returns:
            List[Tuple[np.ndarray, np.ndarray]]: List of (face_image, confidence)
        """
        self._ensure_models_loaded()
        
        if self.mtcnn is None:
            logger.error("MTCNN detector not available")
            return []
        
        try:
            import torch
            
            # Convert to tensor
            img_tensor = torch.tensor(image).float() / 255.0
            if img_tensor.shape[2] == 3:  # BGR to RGB
                img_tensor = img_tensor[:, :, [2, 1, 0]]
            
            img_tensor = img_tensor.permute(2, 0, 1).unsqueeze(0)
            
            # Detect faces
            boxes, probs = self.mtcnn.detect(img_tensor, landmarks=False)
            
            faces = []
            if boxes is not None:
                for i, box in enumerate(boxes):
                    x1, y1, x2, y2 = [int(b) for b in box]
                    
                    # Ensure coordinates are within image bounds
                    x1 = max(0, x1)
                    y1 = max(0, y1)
                    x2 = min(image.shape[1], x2)
                    y2 = min(image.shape[0], y2)
                    
                    if x2 > x1 and y2 > y1:
                        face_img = image[y1:y2, x1:x2]
                        confidence = probs[i] if probs is not None else 1.0
                        faces.append((face_img, np.array([x1, y1, x2, y2]), confidence))
            
            return faces
        
        except Exception as e:
            logger.error(f"Face detection error: {e}")
            return []
    
    def preprocess_face(self, face_image: np.ndarray, size: int = 160) -> Optional[np.ndarray]:
        """
        Preprocess face image for embedding generation.
        
        Args:
            face_image (np.ndarray): Face image
            size (int): Target size
            
        Returns:
            Optional[np.ndarray]: Preprocessed face image
        """
        try:
            # Resize to target size
            face_resized = cv2.resize(face_image, (size, size))
            
            # Normalize to [-1, 1]
            face_normalized = (face_resized.astype(np.float32) - 127.5) / 128.0
            
            return face_normalized
        except Exception as e:
            logger.error(f"Face preprocessing error: {e}")
            return None
    
    def generate_embedding(self, face_image: np.ndarray) -> Optional[np.ndarray]:
        """
        Generate embedding vector for a face image.
        
        Args:
            face_image (np.ndarray): Face image
            
        Returns:
            Optional[np.ndarray]: Embedding vector (512-dim) or None if failed
        """
        self._ensure_models_loaded()
        
        if self.facenet is None:
            logger.error("FaceNet model not available")
            return None
        
        try:
            import torch
            
            # Preprocess face
            face_proc = self.preprocess_face(face_image)
            if face_proc is None:
                return None
            
            # Convert to tensor
            face_tensor = torch.tensor(face_proc).unsqueeze(0)
            if face_tensor.shape[3] == 3:
                face_tensor = face_tensor.permute(0, 3, 1, 2)
            
            # Generate embedding
            with torch.no_grad():
                embedding = self.facenet(face_tensor)
            
            return embedding.numpy()[0]
        
        except Exception as e:
            logger.error(f"Embedding generation error: {e}")
            return None
    
    def generate_embeddings_from_images(
        self,
        base64_images: List[str],
        student_id: str
    ) -> Optional[np.ndarray]:
        """
        Generate mean embedding from multiple face images.
        
        Args:
            base64_images (List[str]): List of base64 encoded face images
            student_id (str): Student ID for logging
            
        Returns:
            Optional[np.ndarray]: Mean embedding vector or None if failed
        """
        embeddings = []
        
        for i, img_b64 in enumerate(base64_images):
            # Decode image
            img_array = self.decode_base64_image(img_b64)
            if img_array is None:
                logger.warning(f"Failed to decode image {i} for student {student_id}")
                continue
            
            # Detect faces
            faces = self.detect_faces(img_array)
            if not faces:
                logger.warning(f"No faces detected in image {i} for student {student_id}")
                continue
            
            # Use first face detected
            face_image, box, confidence = faces[0]
            
            # Generate embedding
            embedding = self.generate_embedding(face_image)
            if embedding is not None:
                embeddings.append(embedding)
        
        if not embeddings:
            logger.error(f"No valid embeddings generated for student {student_id}")
            return None
        
        # Return mean embedding
        mean_embedding = np.mean(embeddings, axis=0)
        logger.info(f"Generated embedding for student {student_id} using {len(embeddings)} images")
        
        return mean_embedding
    
    def cosine_similarity(self, embedding1: np.ndarray, embedding2: np.ndarray) -> float:
        """
        Calculate cosine similarity between two embeddings.
        
        Args:
            embedding1 (np.ndarray): First embedding vector
            embedding2 (np.ndarray): Second embedding vector
            
        Returns:
            float: Cosine similarity score (0-1)
        """
        from scipy.spatial.distance import cosine
        
        try:
            # Normalize embeddings
            emb1_norm = embedding1 / np.linalg.norm(embedding1)
            emb2_norm = embedding2 / np.linalg.norm(embedding2)
            
            # Calculate cosine similarity
            similarity = 1 - cosine(emb1_norm, emb2_norm)
            return float(similarity)
        
        except Exception as e:
            logger.error(f"Similarity calculation error: {e}")
            return 0.0
    
    def find_matching_student(
        self,
        embedding: List[float],
        threshold: float = 0.6
    ) -> Optional[Dict]:
        """
        Find matching student/user from database using face embedding.
        
        Searches both:
        1. face_embeddings collection (legacy)
        2. users collection (new registration)
        
        Args:
            embedding (List[float]): Face embedding vector
            threshold (float): Similarity threshold (0-1)
            
        Returns:
            Optional[Dict]: Matching student info or None if no match
        """
        try:
            from app.database import get_db
            
            embedding_array = np.array(embedding)
            db = get_db()
            
            best_match = None
            best_similarity = 0.0
            
            # Search in legacy face_embeddings collection
            stored_embeddings = list(db.face_embeddings.find({}))
            for stored_emb in stored_embeddings:
                stored_vector = np.array(stored_emb["embedding"])
                
                # Calculate similarity
                similarity = self.cosine_similarity(embedding_array, stored_vector)
                
                # Check if this is the best match and above threshold
                if similarity > best_similarity and similarity >= threshold:
                    best_similarity = similarity
                    best_match = {
                        "student_id": str(stored_emb["student_id"]),
                        "user_id": str(stored_emb["student_id"]),
                        "similarity": similarity,
                        "source": "face_embeddings"
                    }
            
            # Search in users collection (new registrations)
            users = list(db.users.find({"face_embeddings": {"$exists": True}}))
            for user in users:
                stored_vector = np.array(user["face_embeddings"])
                
                # Calculate similarity
                similarity = self.cosine_similarity(embedding_array, stored_vector)
                
                # Check if this is the best match and above threshold
                if similarity > best_similarity and similarity >= threshold:
                    best_similarity = similarity
                    best_match = {
                        "user_id": str(user["_id"]),
                        "student_id": str(user["_id"]),
                        "name": user.get("name", ""),
                        "email": user.get("email", ""),
                        "similarity": similarity,
                        "source": "users"
                    }
            
            return best_match
        
        except Exception as e:
            logger.error(f"Student matching error: {e}")
            return None


# Global instance
face_recognizer = FaceRecognizer()
