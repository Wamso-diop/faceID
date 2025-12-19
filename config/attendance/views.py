import base64
import json
import cv2
import numpy as np

from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.utils import timezone
from .models import Attendance, Course

from django.shortcuts import render
from .models import Attendance
from .services.face_engine_safe import recognize_faces_safe
from django.contrib.auth.decorators import login_required

from .models import Attendance
app_name = 'attendance'

@csrf_exempt
def receive_frame(request):
    if request.method != 'POST':
        return JsonResponse({'error': 'Method not allowed'}, status=405)

    try:
        data = json.loads(request.body)
        image_base64 = data.get('image')

        if not image_base64:
            return JsonResponse({'recognized': []}, status=200)

        # Décodage base64 -> OpenCV
        header, encoded = image_base64.split(',', 1)
        image_bytes = base64.b64decode(encoded)
        np_arr = np.frombuffer(image_bytes, np.uint8)
        frame = cv2.imdecode(np_arr, cv2.IMREAD_COLOR)

        if frame is None:
            return JsonResponse({'recognized': []}, status=200)

        # Reconnaissance réelle
        recognized = recognize_faces_safe(frame)

        return JsonResponse({
            'recognized': recognized
        }, status=200)

    except Exception as e:
        # ⚠️ On ne renvoie PAS 500 au front pour éviter les boucles
        print("❌ receive_frame error:", e)
        return JsonResponse({'recognized': []}, status=200)

@csrf_exempt
def save_attendance(request):
    if request.method != 'POST':
        return JsonResponse({'error': 'Method not allowed'}, status=405)

    try:
        data = json.loads(request.body)
        
        course_id = data.get('course_id')
        session_date = data.get('session_date')
        rows = data.get('attendance', [])
        print("data received:", data)
        if not course_id or not session_date:
            return JsonResponse({'error': 'Missing course_id or session_date'}, status=400)

        saved = 0

        for row in rows:
            student_id = row.get('student_id')
            confidence = row.get('confidence', 0.0)
            status = row.get('status', 'present')

            if not student_id:
                print("⚠️ Missing student_id in row:", row)
                continue
            print("datas:", row)
            Attendance.objects.update_or_create(
                student_id=student_id,
                course_id=course_id,
                session_date=session_date,
                defaults={
                    'check_in_time': timezone.now(),
                    'confidence': confidence,
                    'status': status,
                }
            )
            saved += 1

        return JsonResponse({
            'ok': True,
            'saved': saved
        }, status=200)

    except Exception as e:
        print("❌ save_attendance error:", e)
        return JsonResponse({'error': 'Failed to save attendance'}, status=500)
    
def attendance_page(request):
    """
    Page principale de prise de présence
    """
    return render(request, "attendance.html")

def get_courses(request):
    """
    Récupérer la liste des cours disponibles
    """
    print(Course.objects.values(
                    "id",
                    "course_code",
                    "course_name"
                ))

    return JsonResponse(
        {
            "courses": list(
                Course.objects.values(
                    "id",
                    "course_code",
                    "course_name"
                )
            )
        }
    ) 

@login_required
def attendance_history(request):
    attendances = (
        Attendance.objects
        .select_related("student", "course")
        .order_by("-session_date", "-check_in_time")
    )

    total = attendances.count()
    present = attendances.filter(status="present").count()
    late = attendances.filter(status="late").count()
    absent = attendances.filter(status="absent").count()

    rate = round((present / total) * 100, 1) if total > 0 else 0

    context = {
        "attendances": attendances,
        "stats": {
            "total": total,
            "present": present,
            "late": late,
            "absent": absent,
            "rate": rate,
        }
    }

    return render(
        request,
        "attendance_history.html",
        context
    )
