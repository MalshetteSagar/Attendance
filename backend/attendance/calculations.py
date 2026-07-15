from datetime import datetime, timedelta, time

def calculate_attendance_metrics(attendance, check_in_dt, check_out_dt=None):
    """
    Computes late minutes, working hours, and updates the status of the Attendance model.
    """
    user = attendance.user
    shift_start = user.shift_start  # datetime.time
    
    # Calculate late minutes on check-in
    if check_in_dt:
        # Convert check-in to local/naive time for comparison if needed, 
        # or compare the hours and minutes directly
        check_in_time = check_in_dt.time()
        
        # Calculate difference in minutes
        shift_start_mins = shift_start.hour * 60 + shift_start.minute
        check_in_mins = check_in_time.hour * 60 + check_in_time.minute
        
        diff_mins = check_in_mins - shift_start_mins
        if diff_mins > 15:  # 15 minutes grace period
            attendance.late_minutes = diff_mins
            attendance.status = 'Late'
        else:
            attendance.late_minutes = 0
            attendance.status = 'Present'
            
        attendance.check_in = check_in_dt

    # Calculate working hours on check-out
    if check_out_dt and attendance.check_in:
        attendance.check_out = check_out_dt
        duration = check_out_dt - attendance.check_in
        # working hours as float
        hours = duration.total_seconds() / 3600.0
        attendance.working_hours = round(hours, 2)
        
        # Re-evaluate status based on working hours
        if attendance.working_hours < 1.0:
            attendance.status = 'Absent'
        elif attendance.working_hours < 4.0:
            attendance.status = 'Half Day'
        else:
            # If they worked >= 4 hours, keep 'Late' if they checked in late, otherwise 'Present'
            if attendance.late_minutes > 0:
                attendance.status = 'Late'
            else:
                attendance.status = 'Present'
    
    return attendance
