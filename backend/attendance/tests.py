from django.test import TestCase
from django.contrib.auth import get_user_model
from django.utils import timezone
from datetime import time, timedelta
from .models import Attendance, LeaveRequest
from .calculations import calculate_attendance_metrics

User = get_user_model()

class AttendanceCalculationsTestCase(TestCase):
    def setUp(self):
        # Create a test user with shift from 9:00 AM to 5:00 PM
        self.user = User.objects.create_user(
            username='testemployee',
            email='test@example.com',
            password='testpassword123',
            first_name='Test',
            last_name='Employee',
            role='employee',
            shift_start=time(9, 0, 0),
            shift_end=time(17, 0, 0)
        )

    def test_on_time_check_in(self):
        # Check in at 9:05 AM (on time, within 15 mins grace period)
        check_in_dt = timezone.make_aware(
            timezone.datetime(2026, 7, 14, 9, 5, 0)
        )
        attendance = Attendance(user=self.user, date=check_in_dt.date())
        calculate_attendance_metrics(attendance, check_in_dt)
        
        self.assertEqual(attendance.late_minutes, 0)
        self.assertEqual(attendance.status, 'Present')

    def test_late_check_in(self):
        # Check in at 9:20 AM (late, after grace period)
        check_in_dt = timezone.make_aware(
            timezone.datetime(2026, 7, 14, 9, 20, 0)
        )
        attendance = Attendance(user=self.user, date=check_in_dt.date())
        calculate_attendance_metrics(attendance, check_in_dt)
        
        self.assertEqual(attendance.late_minutes, 20)
        self.assertEqual(attendance.status, 'Late')

    def test_half_day_working_hours(self):
        # Check in at 9:00 AM, check out at 12:00 PM (3 hours worked = Half Day)
        check_in_dt = timezone.make_aware(
            timezone.datetime(2026, 7, 14, 9, 0, 0)
        )
        check_out_dt = timezone.make_aware(
            timezone.datetime(2026, 7, 14, 12, 0, 0)
        )
        
        attendance = Attendance(user=self.user, date=check_in_dt.date())
        calculate_attendance_metrics(attendance, check_in_dt)
        calculate_attendance_metrics(attendance, check_in_dt, check_out_dt)
        
        self.assertEqual(attendance.working_hours, 3.0)
        self.assertEqual(attendance.status, 'Half Day')

    def test_absent_working_hours(self):
        # Check in at 9:00 AM, check out at 9:30 AM (0.5 hours worked = Absent)
        check_in_dt = timezone.make_aware(
            timezone.datetime(2026, 7, 14, 9, 0, 0)
        )
        check_out_dt = timezone.make_aware(
            timezone.datetime(2026, 7, 14, 9, 30, 0)
        )
        
        attendance = Attendance(user=self.user, date=check_in_dt.date())
        calculate_attendance_metrics(attendance, check_in_dt)
        calculate_attendance_metrics(attendance, check_in_dt, check_out_dt)
        
        self.assertEqual(attendance.working_hours, 0.5)
        self.assertEqual(attendance.status, 'Absent')
        
    def test_leave_request_creation(self):
        # Create a leave request
        leave = LeaveRequest.objects.create(
            user=self.user,
            start_date=timezone.now().date(),
            end_date=timezone.now().date() + timedelta(days=2),
            leave_type='Sick',
            reason='Medical reason'
        )
        self.assertEqual(leave.status, 'Pending')
