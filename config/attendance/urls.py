from django.urls import path
from .views import receive_frame, save_attendance, attendance_page, attendance_history, get_courses
app_name = 'attendance'
urlpatterns = [
    path("", attendance_page, name="attendance_page"),
    path('frame/', receive_frame, name='attendance-frame'),
    path("history/", attendance_history, name="attendance_history"),
    path('save/', save_attendance, name='attendance-save'),
    path('courses/', get_courses, name='get-courses'),
]
