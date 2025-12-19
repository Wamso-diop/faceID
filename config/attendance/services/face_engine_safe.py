import face_recognition
import cv2
import numpy as np
from students.models import StudentFaceEncoding

# Cache pour les encodages
known_face_encodings = []
known_face_names = []
known_face_ids = []
known_face_numbers = []

TOLERANCE = 0.6
MODEL = "hog"  # ou "cnn" si vous avez une GPU


def load_known_faces():
    """Charger les encodages depuis la base de données"""
    global known_face_encodings, known_face_names, known_face_ids, known_face_numbers
    
    known_face_encodings = []
    known_face_names = []
    known_face_ids = []
    known_face_numbers = []
    
    try:
        # Récupérer tous les encodages de la BD
        face_encodings_db = StudentFaceEncoding.objects.select_related('student').all()
        
        if not face_encodings_db.exists():
            print("⚠️ Aucun encodage facial trouvé en base de données")
            return
        
        for face_enc in face_encodings_db:
            try:
                # Décoder l'encodage JSON
                encoding_array = face_enc.get_encoding()
                encoding_array = np.array(encoding_array)
                
                known_face_encodings.append(encoding_array)
                known_face_names.append(f"{face_enc.student.first_name} {face_enc.student.last_name}")
                known_face_ids.append(face_enc.student.id)
                known_face_numbers.append(face_enc.student.student_number)
                
                print(f"✅ Chargé: {face_enc.student.first_name} {face_enc.student.last_name}")
                
            except Exception as e:
                print(f"❌ Erreur décodage encodage pour {face_enc.student}: {e}")
                continue
        
        print(f"📊 Total encodages chargés: {len(known_face_encodings)}")
        
    except Exception as e:
        print(f"❌ Erreur chargement encodages depuis BD: {e}")


def recognize_faces_safe(frame):
    """
    Reconnaître les visages dans une frame
    
    Args:
        frame: image numpy array (BGR format de OpenCV)
    
    Returns:
        list: Liste des visages reconnus avec leurs coordonnées
    """
    try:
        # Si aucun encodage chargé, recharger
        if not known_face_encodings:
            load_known_faces()
            if not known_face_encodings:
                return []
        
        # Redimensionner pour accélération
        small_frame = cv2.resize(frame, (0, 0), fx=0.25, fy=0.25)
        rgb_small_frame = cv2.cvtColor(small_frame, cv2.COLOR_BGR2RGB)
        
        # Détecter les visages
        face_locations = face_recognition.face_locations(rgb_small_frame, model=MODEL)
        
        if not face_locations:
            return []
        
        # Obtenir les encodages des visages détectés
        face_encodings = face_recognition.face_encodings(rgb_small_frame, face_locations)
        
        recognized = []
        
        for face_encoding, face_location in zip(face_encodings, face_locations):
            try:
                # Comparer avec les visages connus
                matches = face_recognition.compare_faces(
                    known_face_encodings, 
                    face_encoding, 
                    tolerance=TOLERANCE
                )
                
                # Obtenir les distances
                face_distances = face_recognition.face_distance(
                    known_face_encodings, 
                    face_encoding
                )
                
                # Trouver le meilleur match
                best_match_index = np.argmin(face_distances)
                confidence = 1 - face_distances[best_match_index]
                
                # Vérifier que c'est un bon match
                if matches[best_match_index] and confidence >= (1 - TOLERANCE):
                    name = known_face_names[best_match_index]
                    student_id = known_face_ids[best_match_index]
                    student_number = known_face_numbers[best_match_index]
                else:
                    name = "Unknown"
                    student_id = None
                    student_number = "UNKNOWN"
                    confidence = 0.0
                
                # Convertir les coordonnées (redimensionnées) aux coordonnées originales
                top, right, bottom, left = face_location
                top = int(top * 4)
                right = int(right * 4)
                bottom = int(bottom * 4)
                left = int(left * 4)
                
                recognized.append({
                    "name": name,
                    "student_id": student_id,
                    "student_number": student_number,
                    "confidence": float(confidence),
                    "box": {
                        "top": top / frame.shape[0],      # Normaliser en pourcentage
                        "right": right / frame.shape[1],
                        "bottom": bottom / frame.shape[0],
                        "left": left / frame.shape[1]
                    }
                })
                
            except Exception as e:
                print(f"❌ Erreur traitement face: {e}")
                continue
        
        return recognized
        
    except Exception as e:
        print(f"❌ recognize_faces_safe error: {e}")
        return []


# Charger les visages à l'import du module
load_known_faces()