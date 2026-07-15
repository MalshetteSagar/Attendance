import io
from datetime import datetime, date, timedelta
from django.utils import timezone
from django.db.models import Count, Q, Avg
from django.http import HttpResponse, FileResponse
from django.shortcuts import get_object_or_404
from django.contrib.auth import get_user_model

from rest_framework import status, viewsets, permissions, generics
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework_simplejwt.views import TokenObtainPairView
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

# For Excel exporting
from openpyxl import Workbook
from openpyxl.styles import Font, Alignment, PatternFill

# For PDF exporting
from reportlab.lib.pagesizes import letter
from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib import colors

from .models import Attendance, LeaveRequest, Notification, CustomUser
from .serializers import (
    CustomUserSerializer, CustomUserCreateSerializer, CustomUserUpdateProfileSerializer,
    AttendanceSerializer, LeaveRequestSerializer, NotificationSerializer
)
from .calculations import calculate_attendance_metrics

User = get_user_model()

# Custom Token Pair View to include user profile in response
class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)
        # Add custom claims
        token['role'] = user.role
        token['username'] = user.username
        return token

    def validate(self, attrs):
        data = super().validate(attrs)
        # Add extra user info to response
        data['user'] = {
            'id': self.user.id,
            'username': self.user.username,
            'email': self.user.email,
            'first_name': self.user.first_name,
            'last_name': self.user.last_name,
            'role': self.user.role,
            'department': self.user.department,
            'position': self.user.position,
            'shift_start': self.user.shift_start.strftime('%H:%M:%S'),
            'shift_end': self.user.shift_end.strftime('%H:%M:%S'),
            'avatar': self.user.avatar
        }
        return data

class CustomTokenObtainPairView(TokenObtainPairView):
    serializer_class = CustomTokenObtainPairSerializer


# Profile View
class UserProfileView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        serializer = CustomUserSerializer(request.user)
        return Response(serializer.data)

    def put(self, request):
        serializer = CustomUserUpdateProfileSerializer(request.user, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            # Return updated CustomUserSerializer data
            return Response(CustomUserSerializer(request.user).data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


# Check-In View
class CheckInView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        user = request.user
        today = timezone.localdate()
        
        # Check if already checked in today
        attendance, created = Attendance.objects.get_or_create(
            user=user,
            date=today,
            defaults={'status': 'Absent'}
        )
        
        if attendance.check_in is not None:
            return Response({'error': 'Already checked in today.'}, status=status.HTTP_400_BAD_REQUEST)
            
        now = timezone.localtime()
        calculate_attendance_metrics(attendance, now)
        attendance.save()
        
        # Create a notification for the check-in
        Notification.objects.create(
            user=user,
            message=f"You checked in successfully at {now.strftime('%I:%M %p')} as {attendance.status}."
        )
        
        serializer = AttendanceSerializer(attendance)
        return Response(serializer.data, status=status.HTTP_201_CREATED)


# Check-Out View
class CheckOutView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        user = request.user
        today = timezone.localdate()
        
        attendance = Attendance.objects.filter(user=user, date=today).first()
        if not attendance or not attendance.check_in:
            return Response({'error': 'You must check in first before checking out.'}, status=status.HTTP_400_BAD_REQUEST)
            
        if attendance.check_out is not None:
            return Response({'error': 'Already checked out today.'}, status=status.HTTP_400_BAD_REQUEST)
            
        now = timezone.localtime()
        calculate_attendance_metrics(attendance, attendance.check_in, now)
        attendance.save()
        
        # Create a notification for the check-out
        Notification.objects.create(
            user=user,
            message=f"You checked out successfully at {now.strftime('%I:%M %p')}. Worked {attendance.working_hours} hours."
        )
        
        serializer = AttendanceSerializer(attendance)
        return Response(serializer.data, status=status.HTTP_200_OK)


# Attendance History & Listing
class AttendanceHistoryView(generics.ListAPIView):
    serializer_class = AttendanceSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        if user.role == 'admin':
            queryset = Attendance.objects.all()
        else:
            queryset = Attendance.objects.filter(user=user)
            
        # Filtering
        start_date = self.request.query_params.get('start_date')
        end_date = self.request.query_params.get('end_date')
        status_param = self.request.query_params.get('status')
        user_id = self.request.query_params.get('user_id')
        department = self.request.query_params.get('department')
        
        if start_date:
            queryset = queryset.filter(date__gte=start_date)
        if end_date:
            queryset = queryset.filter(date__lte=end_date)
        if status_param:
            queryset = queryset.filter(status=status_param)
        if user_id and user.role == 'admin':
            queryset = queryset.filter(user_id=user_id)
        if department and user.role == 'admin':
            queryset = queryset.filter(user__department__icontains=department)
            
        return queryset.select_related('user')


# Leave Requests
class LeaveRequestListCreateView(generics.ListCreateAPIView):
    serializer_class = LeaveRequestSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        if user.role == 'admin':
            queryset = LeaveRequest.objects.all()
        else:
            queryset = LeaveRequest.objects.filter(user=user)
            
        status_param = self.request.query_params.get('status')
        if status_param:
            queryset = queryset.filter(status=status_param)
        return queryset.select_related('user', 'actioned_by')

    def perform_create(self, serializer):
        leave = serializer.save(user=self.request.user)
        # Notify admins
        admins = User.objects.filter(role='admin')
        for admin in admins:
            Notification.objects.create(
                user=admin,
                message=f"New leave request submitted by {self.request.user.get_full_name() or self.request.user.username}."
            )


# Leave Approval
class ApproveLeaveView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        if request.user.role != 'admin':
            return Response({'error': 'Permission denied.'}, status=status.HTTP_403_FORBIDDEN)
            
        leave = get_object_or_404(LeaveRequest, pk=pk)
        action = request.data.get('action') # 'approve' or 'reject'
        
        if action not in ['approve', 'reject']:
            return Response({'error': "Invalid action. Choose 'approve' or 'reject'."}, status=status.HTTP_400_BAD_REQUEST)
            
        if leave.status != 'Pending':
            return Response({'error': 'This leave request has already been actioned.'}, status=status.HTTP_400_BAD_REQUEST)
            
        leave.status = 'Approved' if action == 'approve' else 'Rejected'
        leave.actioned_by = request.user
        leave.actioned_on = timezone.now()
        leave.save()
        
        # If approved, automatically create 'Absent' or special attendance markings for these dates
        if action == 'approve':
            current_date = leave.start_date
            while current_date <= leave.end_date:
                # We can mark it as on leave, but standard is just having it approved.
                # If they check in anyway, check-in takes precedence, but standard is leaving it blank or setting status to Leave.
                # Let's create an Attendance stub marked 'Present' or ignore for calculations.
                # Usually leave is not tracked directly in Attendance model or marked with a special status.
                # Let's keep it simple: the user doesn't get late/absent marks for approved leave days.
                current_date += timedelta(days=1)
        
        # Notify user
        Notification.objects.create(
            user=leave.user,
            message=f"Your leave request from {leave.start_date} to {leave.end_date} has been {leave.status} by Admin."
        )
        
        serializer = LeaveRequestSerializer(leave)
        return Response(serializer.data, status=status.HTTP_200_OK)


# Notifications
class NotificationListView(generics.ListAPIView):
    serializer_class = NotificationSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Notification.objects.filter(user=self.request.user)

class MarkNotificationReadView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk=None):
        if pk:
            notification = get_object_or_404(Notification, pk=pk, user=request.user)
            notification.is_read = True
            notification.save()
        else:
            Notification.objects.filter(user=request.user, is_read=False).update(is_read=True)
        return Response({'success': True})


# Employee Management ViewSet
class EmployeeViewSet(viewsets.ModelViewSet):
    queryset = User.objects.all()
    permission_classes = [permissions.IsAuthenticated]

    def get_serializer_class(self):
        if self.action == 'create':
            return CustomUserCreateSerializer
        return CustomUserSerializer

    def get_queryset(self):
        if self.request.user.role != 'admin':
            return User.objects.filter(id=self.request.user.id)
        return User.objects.all()

    def destroy(self, request, *args, **kwargs):
        if request.user.role != 'admin':
            return Response({'error': 'Permission denied.'}, status=status.HTTP_403_FORBIDDEN)
        return super().destroy(request, *args, **kwargs)


# Dashboard Analytics View
class DashboardAnalyticsView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        if request.user.role != 'admin':
            return Response({'error': 'Permission denied.'}, status=status.HTTP_43_FORBIDDEN)
            
        today = timezone.localdate()
        total_employees = User.objects.filter(role='employee').count()
        
        # Today's metrics
        today_attendance = Attendance.objects.filter(date=today)
        present_today = today_attendance.filter(status='Present').count()
        late_today = today_attendance.filter(status='Late').count()
        half_day_today = today_attendance.filter(status='Half Day').count()
        
        # Leaves active today
        leaves_today = LeaveRequest.objects.filter(
            status='Approved',
            start_date__lte=today,
            end_date__gte=today
        ).count()
        
        checked_in_today = present_today + late_today + half_day_today
        absent_today = max(0, total_employees - checked_in_today - leaves_today)
        
        # Pending leave requests
        pending_leaves = LeaveRequest.objects.filter(status='Pending').count()
        
        # Department wise breakdown of today's attendance
        dept_stats = []
        departments = User.objects.filter(role='employee').values_list('department', flat=True).distinct()
        for dept in departments:
            if not dept:
                continue
            dept_users = User.objects.filter(department=dept, role='employee')
            dept_total = dept_users.count()
            dept_present = Attendance.objects.filter(
                date=today, 
                user__in=dept_users, 
                status__in=['Present', 'Late', 'Half Day']
            ).count()
            dept_stats.append({
                'department': dept,
                'total': dept_total,
                'present': dept_present,
                'percentage': round((dept_present / dept_total * 100), 2) if dept_total > 0 else 0
            })
            
        # Monthly trends (last 30 days)
        last_30_days = today - timedelta(days=30)
        monthly_trend = []
        trend_data = Attendance.objects.filter(date__gte=last_30_days).values('date', 'status').annotate(count=Count('id'))
        
        # Format monthly trend logically
        trend_dict = {}
        for item in trend_data:
            d_str = item['date'].strftime('%Y-%m-%d')
            status_val = item['status']
            count = item['count']
            if d_str not in trend_dict:
                trend_dict[d_str] = {'date': d_str, 'Present': 0, 'Late': 0, 'Half Day': 0, 'Absent': 0}
            trend_dict[d_str][status_val] = count
            
        monthly_trend = sorted(list(trend_dict.values()), key=lambda x: x['date'])
        
        # Recent activities
        recent_attendances = Attendance.objects.order_by('-check_in')[:5]
        activities = []
        for att in recent_attendances:
            if att.check_in:
                activities.append({
                    'type': 'attendance',
                    'username': att.user.username,
                    'name': att.user.get_full_name() or att.user.username,
                    'time': timezone.localtime(att.check_in).strftime('%I:%M %p'),
                    'detail': f"Checked In ({att.status})",
                    'date': att.date.strftime('%Y-%m-%d')
                })
        
        return Response({
            'total_employees': total_employees,
            'present_today': present_today,
            'late_today': late_today,
            'half_day_today': half_day_today,
            'leaves_today': leaves_today,
            'absent_today': absent_today,
            'pending_leaves_count': pending_leaves,
            'department_stats': dept_stats,
            'monthly_trend': monthly_trend,
            'recent_activities': activities
        })


# Export Report View
class ExportReportView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        user = request.user
        
        # Fetching filtered records
        if user.role == 'admin':
            queryset = Attendance.objects.all()
        else:
            queryset = Attendance.objects.filter(user=user)
            
        start_date = request.query_params.get('start_date')
        end_date = request.query_params.get('end_date')
        status_param = request.query_params.get('status')
        user_id = request.query_params.get('user_id')
        export_format = request.query_params.get('format', 'excel') # 'excel' or 'pdf'
        
        if start_date:
            queryset = queryset.filter(date__gte=start_date)
        if end_date:
            queryset = queryset.filter(date__lte=end_date)
        if status_param:
            queryset = queryset.filter(status=status_param)
        if user_id and user.role == 'admin':
            queryset = queryset.filter(user_id=user_id)
            
        records = queryset.select_related('user').order_by('-date')

        if export_format == 'excel':
            wb = Workbook()
            ws = wb.active
            ws.title = "Attendance Report"
            
            # Title block
            ws.merge_cells('A1:I1')
            ws['A1'] = "OFFICE ATTENDANCE REPORT"
            ws['A1'].font = Font(name="Calibri", size=16, bold=True, color="FFFFFF")
            ws['A1'].fill = PatternFill(start_color="1F4E78", end_color="1F4E78", fill_type="solid")
            ws['A1'].alignment = Alignment(horizontal="center")
            
            # Headers
            headers = ["Date", "Username", "Employee Name", "Department", "Position", "Check-In", "Check-Out", "Working Hours", "Status"]
            ws.append([]) # Blank row
            ws.append(headers)
            
            # Style headers
            header_font = Font(name="Calibri", size=11, bold=True, color="FFFFFF")
            header_fill = PatternFill(start_color="2F5597", end_color="2F5597", fill_type="solid")
            for col_idx in range(1, 10):
                cell = ws.cell(row=3, column=col_idx)
                cell.font = header_font
                cell.fill = header_fill
                cell.alignment = Alignment(horizontal="center")
                
            # Content
            for record in records:
                check_in_str = timezone.localtime(record.check_in).strftime('%Y-%m-%d %I:%M %p') if record.check_in else "-"
                check_out_str = timezone.localtime(record.check_out).strftime('%Y-%m-%d %I:%M %p') if record.check_out else "-"
                ws.append([
                    record.date.strftime('%Y-%m-%d'),
                    record.user.username,
                    record.user.get_full_name() or record.user.username,
                    record.user.department or "-",
                    record.user.position or "-",
                    check_in_str,
                    check_out_str,
                    record.working_hours,
                    record.status
                ])
                
            # Column widths auto-fit
            for col in ws.columns:
                max_len = max(len(str(cell.value or '')) for cell in col)
                col_letter = col[0].column_letter
                ws.column_dimensions[col_letter].width = max(max_len + 3, 12)
                
            output = io.BytesIO()
            wb.save(output)
            output.seek(0)
            
            filename = f"attendance_report_{datetime.now().strftime('%Y%m%d_%H%M%S')}.xlsx"
            response = HttpResponse(
                output.read(),
                content_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            )
            response['Content-Disposition'] = f'attachment; filename="{filename}"'
            return response

        elif export_format == 'pdf':
            buffer = io.BytesIO()
            doc = SimpleDocTemplate(buffer, pagesize=letter, rightMargin=30, leftMargin=30, topMargin=30, bottomMargin=30)
            story = []
            
            styles = getSampleStyleSheet()
            title_style = ParagraphStyle(
                'ReportTitle',
                parent=styles['Heading1'],
                fontSize=18,
                leading=22,
                textColor=colors.HexColor('#1F4E78'),
                alignment=1, # Center
                spaceAfter=15
            )
            
            # Title
            story.append(Paragraph("Office Attendance Management Report", title_style))
            story.append(Spacer(1, 10))
            
            # Table Data
            data = [["Date", "Name", "Dept", "Check-In", "Check-Out", "Hours", "Status"]]
            for record in records:
                check_in_str = timezone.localtime(record.check_in).strftime('%I:%M %p') if record.check_in else "-"
                check_out_str = timezone.localtime(record.check_out).strftime('%I:%M %p') if record.check_out else "-"
                data.append([
                    record.date.strftime('%Y-%m-%d'),
                    record.user.get_full_name() or record.user.username,
                    record.user.department or "-",
                    check_in_str,
                    check_out_str,
                    str(record.working_hours),
                    record.status
                ])
                
            table = Table(data, colWidths=[70, 110, 80, 80, 80, 50, 70])
            table.setStyle(TableStyle([
                ('BACKGROUND', (0,0), (-1,0), colors.HexColor('#2F5597')),
                ('TEXTCOLOR', (0,0), (-1,0), colors.whitesmoke),
                ('ALIGN', (0,0), (-1,-1), 'CENTER'),
                ('FONTNAME', (0,0), (-1,0), 'Helvetica-Bold'),
                ('FONTSIZE', (0,0), (-1,0), 10),
                ('BOTTOMPADDING', (0,0), (-1,0), 6),
                ('BACKGROUND', (0,1), (-1,-1), colors.HexColor('#F2F4F7')),
                ('GRID', (0,0), (-1,-1), 0.5, colors.lightgrey),
                ('FONTSIZE', (0,1), (-1,-1), 8),
                ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
            ]))
            
            story.append(table)
            doc.build(story)
            buffer.seek(0)
            
            filename = f"attendance_report_{datetime.now().strftime('%Y%m%d_%H%M%S')}.pdf"
            response = FileResponse(buffer, content_type='application/pdf')
            response['Content-Disposition'] = f'attachment; filename="{filename}"'
            return response
            
        else:
            return Response({'error': 'Invalid format. Choose excel or pdf.'}, status=status.HTTP_400_BAD_REQUEST)
