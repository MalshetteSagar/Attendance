from rest_framework import serializers
from .models import CustomUser, Attendance, LeaveRequest, Notification

class CustomUserSerializer(serializers.ModelSerializer):
    class Meta:
        model = CustomUser
        fields = ('id', 'username', 'email', 'first_name', 'last_name', 'role', 
                  'department', 'position', 'shift_start', 'shift_end', 'avatar')
        read_only_fields = ('id', 'role')

class CustomUserCreateSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True)
    
    class Meta:
        model = CustomUser
        fields = ('id', 'username', 'email', 'password', 'first_name', 'last_name', 'role', 
                  'department', 'position', 'shift_start', 'shift_end', 'avatar')
        
    def create(self, validated_data):
        password = validated_data.pop('password')
        user = CustomUser(**validated_data)
        user.set_password(password)
        user.save()
        return user

class CustomUserUpdateProfileSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, required=False)
    
    class Meta:
        model = CustomUser
        fields = ('first_name', 'last_name', 'email', 'avatar', 'password')
        
    def update(self, instance, validated_data):
        password = validated_data.pop('password', None)
        if password:
            instance.set_password(password)
        return super().update(instance, validated_data)

class AttendanceSerializer(serializers.ModelSerializer):
    user_name = serializers.CharField(source='user.get_full_name', read_only=True)
    user_username = serializers.CharField(source='user.username', read_only=True)
    department = serializers.CharField(source='user.department', read_only=True)
    
    class Meta:
        model = Attendance
        fields = ('id', 'user', 'user_name', 'user_username', 'department', 'date', 
                  'check_in', 'check_out', 'status', 'working_hours', 'late_minutes')
        read_only_fields = ('id', 'user', 'date', 'status', 'working_hours', 'late_minutes')

class LeaveRequestSerializer(serializers.ModelSerializer):
    user_name = serializers.CharField(source='user.get_full_name', read_only=True)
    user_username = serializers.CharField(source='user.username', read_only=True)
    department = serializers.CharField(source='user.department', read_only=True)
    actioned_by_name = serializers.CharField(source='actioned_by.get_full_name', read_only=True)
    
    class Meta:
        model = LeaveRequest
        fields = ('id', 'user', 'user_name', 'user_username', 'department', 'start_date', 'end_date', 
                  'leave_type', 'status', 'reason', 'applied_on', 'actioned_by', 'actioned_by_name', 'actioned_on')
        read_only_fields = ('id', 'user', 'status', 'applied_on', 'actioned_by', 'actioned_on')

class NotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notification
        fields = ('id', 'user', 'message', 'is_read', 'created_at')
        read_only_fields = ('id', 'user', 'created_at')
