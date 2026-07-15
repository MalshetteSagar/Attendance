import React, { useState, useEffect } from 'react';
import { api, useAuth } from '../context/AuthContext';
import { Clock, Play, Square, Calendar, Timer, AlertCircle } from 'lucide-react';

const EmployeeDashboard = () => {
  const { user } = useAuth();
  const [time, setTime] = useState(new Date());
  const [attendanceToday, setAttendanceToday] = useState(null);
  const [recentLogs, setRecentLogs] = useState([]);
  const [workingDuration, setWorkingDuration] = useState('00:00:00');
  const [stats, setStats] = useState({ present: 0, late: 0, halfDay: 0, leaves: 0 });
  const [msg, setMsg] = useState({ text: '', type: '' });

  // Update clock every second
  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Fetch dashboard data
  const loadDashboardData = async () => {
    try {
      // 1. Fetch today's status
      const historyRes = await api.get('attendance/history/');
      const logs = historyRes.data;
      setRecentLogs(logs.slice(0, 5));

      const todayStr = new Date().toISOString().split('T')[0];
      const todayRecord = logs.find(log => log.date === todayStr);
      setAttendanceToday(todayRecord || null);

      // 2. Calculate summary statistics (last 30 logs)
      let present = 0, late = 0, halfDay = 0;
      logs.forEach(log => {
        if (log.status === 'Present') present++;
        else if (log.status === 'Late') late++;
        else if (log.status === 'Half Day') halfDay++;
      });
      
      const leavesRes = await api.get('leaves/');
      const approvedLeaves = leavesRes.data.filter(l => l.status === 'Approved').length;
      
      setStats({ present, late, halfDay, leaves: approvedLeaves });
    } catch (err) {
      console.error("Error loading employee dashboard data", err);
    }
  };

  useEffect(() => {
    loadDashboardData();
  }, []);

  // Calculate dynamic work duration if checked in and not checked out
  useEffect(() => {
    if (attendanceToday?.check_in && !attendanceToday?.check_out) {
      const interval = setInterval(() => {
        const checkInTime = new Date(attendanceToday.check_in);
        const diffMs = new Date() - checkInTime;
        if (diffMs > 0) {
          const diffHrs = Math.floor(diffMs / 3600000);
          const diffMins = Math.floor((diffMs % 3600000) / 60000);
          const diffSecs = Math.floor((diffMs % 60000) / 1000);
          
          const pad = (n) => n.toString().padStart(2, '0');
          setWorkingDuration(`${pad(diffHrs)}:${pad(diffMins)}:${pad(diffSecs)}`);
        }
      }, 1000);
      return () => clearInterval(interval);
    } else if (attendanceToday?.check_out) {
      // Show exact total working hours
      const checkInTime = new Date(attendanceToday.check_in);
      const checkOutTime = new Date(attendanceToday.check_out);
      const diffMs = checkOutTime - checkInTime;
      const diffHrs = Math.floor(diffMs / 3600000);
      const diffMins = Math.floor((diffMs % 3600000) / 60000);
      const diffSecs = Math.floor((diffMs % 60000) / 1000);
      const pad = (n) => n.toString().padStart(2, '0');
      setWorkingDuration(`${pad(diffHrs)}:${pad(diffMins)}:${pad(diffSecs)}`);
    } else {
      setWorkingDuration('00:00:00');
    }
  }, [attendanceToday, time]);

  const showToast = (text, type = 'success') => {
    setMsg({ text, type });
    setTimeout(() => setMsg({ text: '', type: '' }), 4000);
  };

  const handleCheckIn = async () => {
    try {
      const res = await api.post('attendance/check-in/');
      setAttendanceToday(res.data);
      showToast("Checked In Successfully!");
      loadDashboardData();
    } catch (err) {
      showToast(err.response?.data?.error || "Check-In failed.", "error");
    }
  };

  const handleCheckOut = async () => {
    try {
      const res = await api.post('attendance/check-out/');
      setAttendanceToday(res.data);
      showToast("Checked Out Successfully!");
      loadDashboardData();
    } catch (err) {
      showToast(err.response?.data?.error || "Check-Out failed.", "error");
    }
  };

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Toast Notification */}
      {msg.text && (
        <div className={`fixed bottom-5 right-5 px-6 py-4 rounded-2xl shadow-xl z-50 flex items-center gap-3 border text-sm font-semibold transition-all ${
          msg.type === 'error' 
            ? 'bg-red-50 dark:bg-red-950/20 border-red-500/20 text-red-600 dark:text-red-400' 
            : 'bg-green-50 dark:bg-green-950/20 border-green-500/20 text-green-600 dark:text-green-400'
        }`}>
          <AlertCircle className="w-5 h-5 flex-shrink-0" />
          <span>{msg.text}</span>
        </div>
      )}

      {/* Grid: Clock/Control & Stat Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Check In/Out Card */}
        <div className="lg:col-span-1 glass-panel border border-slate-200 dark:border-slate-800 rounded-3xl p-8 flex flex-col items-center justify-center text-center relative overflow-hidden">
          <div className="absolute top-0 right-0 w-24 h-24 bg-blue-500/5 rounded-full blur-2xl pointer-events-none" />
          
          <Clock className="w-12 h-12 text-blue-600 dark:text-blue-400 mb-4 animate-pulse" />
          
          {/* Dynamic clock */}
          <h2 className="text-4xl font-extrabold text-slate-800 dark:text-slate-100 tracking-tight">
            {time.toLocaleTimeString('en-US', { hour12: true })}
          </h2>
          <p className="text-xs text-slate-400 font-semibold uppercase tracking-widest mt-1.5 flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5" />
            Shift Start: {user?.shift_start}
          </p>

          {/* Working hours display */}
          <div className="my-8 bg-slate-50 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-800/80 rounded-2xl px-6 py-4 flex items-center gap-4">
            <div className="bg-blue-500/10 p-2.5 rounded-xl text-blue-600 dark:text-blue-400">
              <Timer className="w-5 h-5" />
            </div>
            <div className="text-left">
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Today's Hours</span>
              <span className="text-xl font-bold font-mono text-slate-700 dark:text-slate-200">{workingDuration}</span>
            </div>
          </div>

          {/* Action buttons */}
          <div className="w-full grid grid-cols-2 gap-4">
            <button
              onClick={handleCheckIn}
              disabled={attendanceToday?.check_in !== undefined && attendanceToday?.check_in !== null}
              className="flex items-center justify-center gap-2 py-3.5 rounded-2xl font-bold text-sm bg-green-600 hover:bg-green-700 disabled:bg-slate-100 dark:disabled:bg-slate-800 disabled:text-slate-400 text-white shadow-lg shadow-green-600/10 hover:shadow-green-600/20 disabled:shadow-none transition-all"
            >
              <Play className="w-4 h-4 fill-current" />
              Check In
            </button>

            <button
              onClick={handleCheckOut}
              disabled={
                !attendanceToday?.check_in || 
                (attendanceToday?.check_out !== undefined && attendanceToday?.check_out !== null)
              }
              className="flex items-center justify-center gap-2 py-3.5 rounded-2xl font-bold text-sm bg-red-600 hover:bg-red-700 disabled:bg-slate-100 dark:disabled:bg-slate-800 disabled:text-slate-400 text-white shadow-lg shadow-red-600/10 hover:shadow-red-600/20 disabled:shadow-none transition-all"
            >
              <Square className="w-4 h-4 fill-current" />
              Check Out
            </button>
          </div>
        </div>

        {/* Month Stats Cards */}
        <div className="lg:col-span-2 grid grid-cols-2 gap-6">
          <div className="glass-panel border border-slate-200 dark:border-slate-800 rounded-3xl p-6 flex flex-col justify-between">
            <span className="text-slate-400 text-xs font-bold uppercase tracking-wider">Present Days</span>
            <div className="mt-4">
              <h3 className="text-4xl font-extrabold text-slate-800 dark:text-slate-100">{stats.present}</h3>
              <p className="text-[11px] text-slate-400 font-medium mt-1">Marked present on-time this month</p>
            </div>
          </div>

          <div className="glass-panel border border-slate-200 dark:border-slate-800 rounded-3xl p-6 flex flex-col justify-between">
            <span className="text-slate-400 text-xs font-bold uppercase tracking-wider">Late Arrivals</span>
            <div className="mt-4">
              <h3 className="text-4xl font-extrabold text-amber-500">{stats.late}</h3>
              <p className="text-[11px] text-slate-400 font-medium mt-1">Arrivals post grace period limit</p>
            </div>
          </div>

          <div className="glass-panel border border-slate-200 dark:border-slate-800 rounded-3xl p-6 flex flex-col justify-between">
            <span className="text-slate-400 text-xs font-bold uppercase tracking-wider">Half Days</span>
            <div className="mt-4">
              <h3 className="text-4xl font-extrabold text-cyan-500">{stats.halfDay}</h3>
              <p className="text-[11px] text-slate-400 font-medium mt-1">Days worked between 1 to 4 hours</p>
            </div>
          </div>

          <div className="glass-panel border border-slate-200 dark:border-slate-800 rounded-3xl p-6 flex flex-col justify-between">
            <span className="text-slate-400 text-xs font-bold uppercase tracking-wider">Leaves Taken</span>
            <div className="mt-4">
              <h3 className="text-4xl font-extrabold text-purple-500">{stats.leaves}</h3>
              <p className="text-[11px] text-slate-400 font-medium mt-1">Total approved leaves this month</p>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Attendance Logs */}
      <div className="glass-panel border border-slate-200 dark:border-slate-800 rounded-3xl p-8">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100">Recent Attendance Logs</h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm border-collapse">
            <thead>
              <tr className="border-b border-slate-100 dark:border-slate-800/80 text-slate-400 text-xs font-bold uppercase">
                <th className="py-4">Date</th>
                <th className="py-4">Check-In</th>
                <th className="py-4">Check-Out</th>
                <th className="py-4">Working Hours</th>
                <th className="py-4">Late Mins</th>
                <th className="py-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 text-slate-700 dark:text-slate-300">
              {recentLogs.length === 0 ? (
                <tr>
                  <td colSpan="6" className="text-center py-8 text-slate-400">No attendance logs available.</td>
                </tr>
              ) : (
                recentLogs.map((log) => (
                  <tr key={log.id}>
                    <td className="py-4.5 font-medium">{log.date}</td>
                    <td className="py-4.5">
                      {log.check_in ? new Date(log.check_in).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) : '-'}
                    </td>
                    <td className="py-4.5">
                      {log.check_out ? new Date(log.check_out).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) : '-'}
                    </td>
                    <td className="py-4.5 font-mono">{log.working_hours} hrs</td>
                    <td className="py-4.5 font-mono text-amber-500">{log.late_minutes} min</td>
                    <td className="py-4.5">
                      <span className={`inline-block px-3 py-1 rounded-full text-[11px] font-bold ${
                        log.status === 'Present' ? 'bg-green-500/10 text-green-600 dark:text-green-400' :
                        log.status === 'Late' ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400' :
                        log.status === 'Half Day' ? 'bg-cyan-500/10 text-cyan-600 dark:text-cyan-400' :
                        'bg-red-500/10 text-red-600 dark:text-red-400'
                      }`}>
                        {log.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default EmployeeDashboard;
