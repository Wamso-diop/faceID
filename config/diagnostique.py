import os
import django
import face_recognition
import numpy as np

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")
django.setup()

from students.models import Student, StudentFaceEncoding

print("\n================ FACEATTEND – DIAGNOSTIC COMPLET =================\n")

students = Student.objects.all()
students_with_photo = Student.objects.exclude(photo__isnull=True).exclude(photo="")
encodings = StudentFaceEncoding.objects.all()

print(f"👨‍🎓 Étudiants en base : {students.count()}")
print(f"📷 Étudiants avec photo : {students_with_photo.count()}")
print(f"🧠 Encodages faciaux stockés : {encodings.count()}\n")

# 🔍 AFFICHER LES ENCODAGES STOCKÉS
print("📊 ENCODAGES STOCKÉS EN BASE :")
print("-" * 50)
known_encodings = []
known_students = []

for i, fe in enumerate(encodings):
    enc = fe.get_encoding()
    enc_array = np.array(enc)
    known_encodings.append(enc_array)
    known_students.append(fe.student)
    
    print(f"{i+1}. {fe.student.first_name} {fe.student.last_name}")
    print(f"   └─ Student ID: {fe.student.id}")
    print(f"   └─ Encodage shape: {enc_array.shape}")
    print(f"   └─ Encodage valide: {enc_array is not None and len(enc_array) > 0}")
    print()

# 👉 IMAGE DE TEST
TEST_IMAGE = r"C:\Users\DELL\Desktop\faceattend\config\media\photos\students\WIN_20251219_10_54_14_Pro.jpg"

if not os.path.exists(TEST_IMAGE):
    print(f"❌ Image test introuvable: {TEST_IMAGE}")
    exit()

print(f"\n🧪 TEST IMAGE : {TEST_IMAGE}\n")

# 1️⃣ Charger l'image
image = face_recognition.load_image_file(TEST_IMAGE)
print(f"✅ Image chargée - Shape: {image.shape}")

# 2️⃣ Détecter visages
locations = face_recognition.face_locations(image, number_of_times_to_upsample=1, model="hog")
print(f"👀 Visages détectés : {len(locations)}")

if not locations:
    print("❌ Aucun visage détecté → FIN TEST")
    exit()

# 3️⃣ Encoder visages
test_encodings = face_recognition.face_encodings(image, locations)
print(f"🧠 Encodages extraits : {len(test_encodings)}\n")

# 4️⃣ AFFICHER DISTANCES POUR CHAQUE ENCODAGE DE TEST
print("📊 RÉSULTATS DE COMPARAISON :")
print("=" * 80)

for test_idx, test_enc in enumerate(test_encodings):
    print(f"\n🔍 VISAGE #{test_idx + 1} (Image test)")
    print("-" * 80)
    
    distances = face_recognition.face_distance(known_encodings, test_enc)
    
    print(f"Distances envers chaque personne en base :")
    print()
    
    for i, (dist, student) in enumerate(zip(distances, known_students)):
        match_symbol = "✅ MATCH" if dist < 0.45 else "❌ NO MATCH"
        print(f"   {i+1}. {student.first_name:15} {student.last_name:15} | Distance: {dist:.4f} | {match_symbol}")
    
    best_idx = distances.argmin()
    best_dist = distances[best_idx]
    best_student = known_students[best_idx]
    
    print()
    print(f"📌 MEILLEUR MATCH : {best_student.first_name} {best_student.last_name}")
    print(f"   Distance : {best_dist:.4f}")
    print(f"   Seuil : 0.45")
    
    if best_dist < 0.45:
        print(f"   ✅ RECONNU (Distance < 0.45)")
    else:
        print(f"   ❌ NON RECONNU (Distance >= 0.45)")

print("\n" + "=" * 80)
print("\n🔧 RECOMMANDATIONS :\n")

# Vérifier les encodages
valid_encodings = sum(1 for enc in known_encodings if enc is not None and len(enc) > 0)
print(f"1. Encodages valides en base : {valid_encodings}/{len(known_encodings)}")

if valid_encodings < len(known_encodings):
    print("   ⚠️  ATTENTION : Certains encodages sont vides ou invalides !")
    print("   → Régénérer les encodages faciaux\n")

# Vérifier la tolerance
print(f"2. Tolérance actuelle : 0.45")
print(f"   Si distances > 0.45 : ajuster la tolérance ou vérifier la qualité des photos\n")

print("=" * 80 + "\n")