# attendance/models.py
from django.db import models
from students.models import Student
from courses.models import Course


class Attendance(models.Model):
    STATUS_CHOICES = [
        ("present", "Présent"),
        ("late", "En retard"),
        ("absent", "Absent"),
    ]

    student = models.ForeignKey(
        Student,
        on_delete=models.CASCADE,
        related_name="attendances"
    )

    course = models.ForeignKey(
        Course,
        on_delete=models.CASCADE,
        related_name="attendances"
    )

    session_date = models.DateField()
    check_in_time = models.TimeField(null=True, blank=True)
    confidence = models.FloatField(null=True, blank=True)
    status = models.CharField(max_length=10, choices=STATUS_CHOICES)

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ("student", "course", "session_date")
        ordering = ["-session_date", "-check_in_time"]

    def __str__(self):
        return f"{self.student} | {self.course} | {self.session_date}"
