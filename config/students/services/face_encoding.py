import face_recognition
import numpy as np
import logging

logger = logging.getLogger(__name__)


def encode_face(image_path):
    """
    Encoder un visage depuis un fichier image
    
    Args:
        image_path (str): Chemin vers le fichier image
    
    Returns:
        numpy.ndarray: Encodage facial (128 dimensions) ou None si erreur
    
    Raises:
        FileNotFoundError: Si le fichier n'existe pas
        ValueError: Si aucun visage n'est détecté
    """
    try:
        # ✅ 1. CHARGER L'IMAGE
        image = face_recognition.load_image_file(image_path)
        
        if image is None or image.size == 0:
            logger.error(f"❌ Image invalide : {image_path}")
            return None
        
        # ✅ 2. DÉTECTER LES VISAGES
        face_locations = face_recognition.face_locations(
            image,
            number_of_times_to_upsample=1,
            model="hog"
        )
        
        if not face_locations:
            logger.warning(f"⚠️ Aucun visage détecté dans : {image_path}")
            return None
        
        # ⚠️ ATTENTION : Si plusieurs visages, on prend le plus grand
        if len(face_locations) > 1:
            logger.warning(f"⚠️ {len(face_locations)} visages détectés, on prend le plus grand")
            # Sélectionner le plus grand visage (aire maximale)
            face_locations = [max(face_locations, key=lambda loc: (loc[2]-loc[0])*(loc[1]-loc[3]))]
        
        # ✅ 3. ENCODER LES VISAGES
        encodings = face_recognition.face_encodings(image, face_locations)
        
        if not encodings:
            logger.error(f"❌ Impossible d'encoder le visage : {image_path}")
            return None
        
        # ✅ 4. RÉCUPÉRER L'ENCODAGE
        encoding = encodings[0]
        
        # ✅ 5. VALIDER L'ENCODAGE
        if len(encoding) != 128:
            logger.error(f"❌ Encodage invalide (dimension: {len(encoding)}, attendu: 128)")
            return None
        
        # ✅ 6. CONVERTIR EN FLOAT64 POUR LA SÉRIALISATION JSON
        encoding_array = np.array(encoding, dtype=np.float64)
        
        logger.info(f"✅ Visage encodé : {image_path}")
        logger.debug(f"   └─ Dimensions : {encoding_array.shape}")
        logger.debug(f"   └─ Type : {encoding_array.dtype}")
        logger.debug(f"   └─ Plage valeurs : [{encoding_array.min():.4f}, {encoding_array.max():.4f}]")
        
        return encoding_array
        
    except FileNotFoundError:
        logger.error(f"❌ Fichier non trouvé : {image_path}")
        return None
    
    except Exception as e:
        logger.error(f"❌ Erreur encodage {image_path}: {type(e).__name__}: {e}")
        return None