from django.db.models.signals import post_save
from django.dispatch import receiver
from .models import Student, StudentFaceEncoding
from .services.face_encoding import encode_face


@receiver(post_save, sender=Student)
def generate_face_encoding(sender, instance, created, **kwargs):
    if not instance.photo:
        return

    # Éviter de ré-encoder si déjà fait
    if StudentFaceEncoding.objects.filter(student=instance).exists():
        return

    try:
        encoding = encode_face(instance.photo.path)
        if encoding is None:
            print("⚠️ Aucun visage détecté sur la photo")
            return

        face_encoding = StudentFaceEncoding.objects.create(student=instance)
        face_encoding.set_encoding(encoding)
        face_encoding.save()

        print(f"✅ Encodage facial créé pour {instance.student_number}")

    except Exception as e:
        print(f"❌ Erreur encodage facial : {e}")
