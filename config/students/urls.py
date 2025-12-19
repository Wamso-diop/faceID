from django.urls import path
from . import views

app_name = 'students'
urlpatterns = [
path('', views.students_list, name='list-students'),
path('add/', views.add_student, name='add-student'),
path('edit/<int:student_id>/', views.edit_student, name='edit-student'),
path('delete/<int:student_id>/', views.delete_student, name='delete-student'),
path('detail/<int:student_id>/', views.student_detail, name='detail-student'),
path("attendance/students/",views.load_all_students,name="load_all_students"),

#path('add/', views.student_create, name='create'),
#path('int:pk/', views.student_detail, name='detail'),
#path('int:pk/edit/', views.student_update, name='update'),
#path('int:pk/delete/', views.student_delete, name='delete'),
#path('int:pk/enroll/', views.student_enroll_face, name='enroll_face'),
]