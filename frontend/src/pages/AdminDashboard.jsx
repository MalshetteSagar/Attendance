import React, { useState, useEffect } from 'react';
import { api } from '../context/AuthContext';
import { 
  Users, 
  UserCheck, 
  Clock, 
  Plane, 
  AlertCircle, 
  FileCheck,
  Check,
  X
} from 'lucide-react';
import { 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell, 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  BarChart, 
  Bar 
} from 'recharts';

const AdminDashboard = () => {
  const [data, setData] = useState(null);
  const [pendingLeaves, setPendingLeaves] = useState([]);
  const [msg, setMsg] = useState({ text: '', type: '' });

  const loadDashboard = async () => {
    try {
      const res = await api.get('dashboard/');
      setData(res.data);
      
      const leavesRes = await api.get('leaves/?status=Pending');
      setPendingLeaves(leavesRes.data);
    } catch (err) {
      console.error("Failed to load admin dashboard data", err);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const showToast = (text, type = 'success') => {
    setMsg({ text, type });
    setTimeout(() => setMsg({ text: '', type: '' }), 4000);
  };

  const handleLeaveAction = async (id, action) => {
    try {
      await api.post(`leaves/${id}/action/`, { action });
      showToast(`Leave request ${action === 'approve' ? 'Approved' : 'Rejected'} successfully!`);
      loadDashboard();
    } catch (err) {
      showToast("Failed to process leave request.", "error");
    }
  };

  if (!data) {
    return (
      <div className="h-96 flex items-center justify-center">
        <span className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  // Formatting chart data
  const pieData = [
    { name: 'Present', value: data.present_today, color: '#10B981' },
    { name: 'Late', value: data.late_today, color: '#F59E0B' },
    { name: 'Half Day', value: data.half_day_today, color: '#06B6D4' },
    { name: 'On Leave', value: data.leaves_today, color: '#8B5CF6' },
    { name: 'Absent', value: data.absent_today, color: '#EF4444' },
  ].filter(item => item.value > 0);

  // Fallback if empty today
  const activePieData = pieData.length > 0 ? pieData : [{ name: 'No data', value: 1, color: '#94A3B8' }];

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Toast */}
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

      {/* Metrics Summary cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
        <div className="glass-panel border border-slate-200 dark:border-slate-800 rounded-3xl p-6 flex items-center justify-between">
          <div>
            <span className="text-slate-400 text-xs font-bold uppercase tracking-wider">Total Staff</span>
            <h3 className="text-3xl font-extrabold text-slate-800 dark:text-slate-100 mt-1">{data.total_employees}</h3>
          </div>
          <div className="bg-blue-500/10 p-3 rounded-2xl text-blue-600 dark:text-blue-400">
            <Users className="w-6 h-6" />
          </div>
        </div>

        <div className="glass-panel border border-slate-200 dark:border-slate-800 rounded-3xl p-6 flex items-center justify-between">
          <div>
            <span className="text-slate-400 text-xs font-bold uppercase tracking-wider">Present Today</span>
            <h3 className="text-3xl font-extrabold text-green-500 mt-1">{data.present_today}</h3>
          </div>
          <div className="bg-green-500/10 p-3 rounded-2xl text-green-600 dark:text-green-400">
            <UserCheck className="w-6 h-6" />
          </div>
        </div>

        <div className="glass-panel border border-slate-200 dark:border-slate-800 rounded-3xl p-6 flex items-center justify-between">
          <div>
            <span className="text-slate-400 text-xs font-bold uppercase tracking-wider">Late Arrivals</span>
            <h3 className="text-3xl font-extrabold text-amber-500 mt-1">{data.late_today}</h3>
          </div>
          <div className="bg-amber-500/10 p-3 rounded-2xl text-amber-600 dark:text-amber-400">
            <Clock className="w-6 h-6" />
          </div>
        </div>

        <div className="glass-panel border border-slate-200 dark:border-slate-800 rounded-3xl p-6 flex items-center justify-between">
          <div>
            <span className="text-slate-400 text-xs font-bold uppercase tracking-wider">On Leave</span>
            <h3 className="text-3xl font-extrabold text-purple-500 mt-1">{data.leaves_today}</h3>
          </div>
          <div className="bg-purple-500/10 p-3 rounded-2xl text-purple-600 dark:text-purple-400">
            <Plane className="w-6 h-6" />
          </div>
        </div>

        <div className="glass-panel border border-slate-200 dark:border-slate-800 rounded-3xl p-6 flex items-center justify-between">
          <div>
            <span className="text-slate-400 text-xs font-bold uppercase tracking-wider">Absent</span>
            <h3 className="text-3xl font-extrabold text-red-500 mt-1">{data.absent_today}</h3>
          </div>
          <div className="bg-red-500/10 p-3 rounded-2xl text-red-600 dark:text-red-400">
            <AlertCircle className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Grid: Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Today's Status PieChart */}
        <div className="lg:col-span-1 glass-panel border border-slate-200 dark:border-slate-800 rounded-3xl p-6 flex flex-col justify-between">
          <h4 className="text-sm font-bold text-slate-800 dark:text-slate-100 uppercase tracking-wider mb-4">Today's Attendance Status</h4>
          <div className="h-64 flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={activePieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {activePieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-2 justify-center text-xs mt-2">
            {activePieData.map((item) => (
              <div key={item.name} className="flex items-center gap-1.5 font-medium text-slate-600 dark:text-slate-400">
                <span className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }} />
                <span>{item.name}: {item.value}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Monthly Trend AreaChart */}
        <div className="lg:col-span-2 glass-panel border border-slate-200 dark:border-slate-800 rounded-3xl p-6">
          <h4 className="text-sm font-bold text-slate-800 dark:text-slate-100 uppercase tracking-wider mb-4">Monthly Attendance Trend</h4>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.monthly_trend}>
                <defs>
                  <linearGradient id="colorPresent" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10B981" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#10B981" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" className="dark:hidden" />
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#334155" className="hidden dark:block" />
                <XAxis dataKey="date" stroke="#94A3B8" fontSize={10} tickLine={false} />
                <YAxis stroke="#94A3B8" fontSize={10} tickLine={false} />
                <Tooltip />
                <Area type="monotone" dataKey="Present" stroke="#10B981" fillOpacity={1} fill="url(#colorPresent)" strokeWidth={2} />
                <Area type="monotone" dataKey="Late" stroke="#F59E0B" fillOpacity={0} strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Grid: Department & Pending Leaves */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Department bar chart */}
        <div className="lg:col-span-1 glass-panel border border-slate-200 dark:border-slate-800 rounded-3xl p-6">
          <h4 className="text-sm font-bold text-slate-800 dark:text-slate-100 uppercase tracking-wider mb-4">Presence by Department</h4>
          <div className="h-64">
            {data.department_stats.length === 0 ? (
              <div className="h-full flex items-center justify-center text-slate-400 text-xs">No department data.</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.department_stats} layout="vertical">
                  <XAxis type="number" stroke="#94A3B8" fontSize={10} hide />
                  <YAxis dataKey="department" type="category" stroke="#94A3B8" fontSize={10} width={70} tickLine={false} />
                  <Tooltip />
                  <Bar dataKey="percentage" fill="#2563EB" radius={[0, 8, 8, 0]} barSize={14} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Pending Leaves Actions */}
        <div className="lg:col-span-2 glass-panel border border-slate-200 dark:border-slate-800 rounded-3xl p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h4 className="text-sm font-bold text-slate-800 dark:text-slate-100 uppercase tracking-wider">Pending Leave Requests</h4>
              <span className="bg-blue-100 dark:bg-blue-900/50 text-blue-600 dark:text-blue-400 text-xs px-2.5 py-1 rounded-full font-bold">
                {pendingLeaves.length} requests
              </span>
            </div>
            
            <div className="overflow-y-auto max-h-60 space-y-3">
              {pendingLeaves.length === 0 ? (
                <div className="h-48 flex flex-col items-center justify-center text-slate-400 text-xs">
                  <FileCheck className="w-8 h-8 text-slate-300 mb-2" />
                  <span>All leave requests are cleared!</span>
                </div>
              ) : (
                pendingLeaves.map((leave) => (
                  <div key={leave.id} className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-900/30 border border-slate-100 dark:border-slate-800/80 rounded-2xl">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-800 dark:text-slate-200">{leave.user_name}</span>
                        <span className="text-[10px] bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400 px-2 py-0.5 rounded-full font-bold">{leave.leave_type}</span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-1">{leave.start_date} to {leave.end_date}</p>
                      <p className="text-[11px] text-slate-400 italic mt-0.5 font-medium truncate max-w-md">" {leave.reason} "</p>
                    </div>
                    
                    <div className="flex gap-2">
                      <button 
                        onClick={() => handleLeaveAction(leave.id, 'approve')}
                        className="bg-green-600 hover:bg-green-700 p-2 rounded-xl text-white shadow-md shadow-green-600/10 transition-colors"
                      >
                        <Check className="w-4 h-4" />
                      </button>
                      <button 
                        onClick={() => handleLeaveAction(leave.id, 'reject')}
                        className="bg-red-600 hover:bg-red-700 p-2 rounded-xl text-white shadow-md shadow-red-600/10 transition-colors"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
