from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    UserProfileView, CheckInView, CheckOutView, AttendanceHistoryView,
    LeaveRequestListCreateView, ApproveLeaveView, NotificationListView,
    MarkNotificationReadView, EmployeeViewSet, DashboardAnalyticsView, ExportReportView
)

router = DefaultRouter()
router.register(r'employees', EmployeeViewSet, basename='employee')

urlpatterns = [
    path('profile/', UserProfileView.as_view(), name='profile'),
    path('attendance/check-in/', CheckInView.as_view(), name='check-in'),
    path('attendance/check-out/', CheckOutView.as_view(), name='check-out'),
    path('attendance/history/', AttendanceHistoryView.as_view(), name='attendance-history'),
    path('leaves/', LeaveRequestListCreateView.as_view(), name='leaves-list-create'),
    path('leaves/<int:pk>/action/', ApproveLeaveView.as_view(), name='leaves-action'),
    path('notifications/', NotificationListView.as_view(), name='notifications-list'),
    path('notifications/read/', MarkNotificationReadView.as_view(), name='notifications-read-all'),
    path('notifications/<int:pk>/read/', MarkNotificationReadView.as_view(), name='notification-read'),
    path('dashboard/', DashboardAnalyticsView.as_view(), name='dashboard-analytics'),
    path('reports/export/', ExportReportView.as_view(), name='reports-export'),
    path('', include(router.urls)),
]
