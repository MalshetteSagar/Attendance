import React, { useState, useEffect } from 'react';
import { api, useAuth } from '../context/AuthContext';
import { FileDown, Calendar, Search, SlidersHorizontal } from 'lucide-react';

const AttendanceHistory = () => {
  const { user } = useAuth();
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(false);
  
  // Filters
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [deptFilter, setDeptFilter] = useState('');
  const [searchName, setSearchName] = useState('');

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const params = {};
      if (startDate) params.start_date = startDate;
      if (endDate) params.end_date = endDate;
      if (statusFilter) params.status = statusFilter;
      if (deptFilter && user?.role === 'admin') params.department = deptFilter;
      
      const response = await api.get('attendance/history/', { params });
      let data = response.data;
      
      // Client-side search for employee name
      if (searchName && user?.role === 'admin') {
        const query = searchName.toLowerCase();
        data = data.filter(log => 
          log.user_name?.toLowerCase().includes(query) || 
          log.user_username?.toLowerCase().includes(query)
        );
      }
      
      setLogs(data);
    } catch (err) {
      console.error("Failed to fetch attendance history", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, [startDate, endDate, statusFilter, deptFilter]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchLogs();
  };

  const handleExport = async (format) => {
    try {
      const queryParams = new URLSearchParams();
      if (startDate) queryParams.append('start_date', startDate);
      if (endDate) queryParams.append('end_date', endDate);
      if (statusFilter) queryParams.append('status', statusFilter);
      queryParams.append('format', format);

      // We obtain token from localStorage to send in request
      const token = localStorage.getItem('accessToken');
      
      // Perform window download or fetch and create blob download
      const response = await api.get(`reports/export/?${queryParams.toString()}`, {
        responseType: 'blob'
      });
      
      const blob = new Blob([response.data], { 
        type: format === 'excel' ? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' : 'application/pdf' 
      });
      
      const link = document.createElement('a');
      link.href = window.URL.createObjectURL(blob);
      link.download = `attendance_report_${new Date().toISOString().split('T')[0]}.${format === 'excel' ? 'xlsx' : 'pdf'}`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      console.error("Export failed", err);
    }
  };

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Page header and Actions */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h3 className="text-xl font-bold text-slate-800 dark:text-slate-100">Attendance History Logs</h3>
          <p className="text-xs text-slate-400 font-medium">Filter, inspect, and export office presence records</p>
        </div>
        
        {/* Export buttons */}
        <div className="flex gap-3">
          <button
            onClick={() => handleExport('excel')}
            className="flex items-center gap-2 px-4.5 py-2.5 rounded-xl font-bold text-xs bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg shadow-emerald-600/10 hover:shadow-emerald-600/20 transition-all"
          >
            <FileDown className="w-4 h-4" />
            Export Excel
          </button>
          <button
            onClick={() => handleExport('pdf')}
            className="flex items-center gap-2 px-4.5 py-2.5 rounded-xl font-bold text-xs bg-rose-600 hover:bg-rose-700 text-white shadow-lg shadow-rose-600/10 hover:shadow-rose-600/20 transition-all"
          >
            <FileDown className="w-4 h-4" />
            Export PDF
          </button>
        </div>
      </div>

      {/* Filters Form */}
      <div className="glass-panel border border-slate-200 dark:border-slate-800 rounded-3xl p-6">
        <form onSubmit={handleSearchSubmit} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 items-end">
          
          {/* Start Date */}
          <div>
            <label className="block text-[11px] font-bold text-slate-400 uppercase mb-2 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5" /> Start Date
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl text-xs text-slate-700 dark:text-slate-350 focus:outline-none focus:border-blue-500"
            />
          </div>

          {/* End Date */}
          <div>
            <label className="block text-[11px] font-bold text-slate-400 uppercase mb-2 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5" /> End Date
            </label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl text-xs text-slate-700 dark:text-slate-350 focus:outline-none focus:border-blue-500"
            />
          </div>

          {/* Status Filter */}
          <div>
            <label className="block text-[11px] font-bold text-slate-400 uppercase mb-2 flex items-center gap-1.5">
              <SlidersHorizontal className="w-3.5 h-3.5" /> Status
            </label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl text-xs text-slate-700 dark:text-slate-350 focus:outline-none focus:border-blue-500"
            >
              <option value="">All Statuses</option>
              <option value="Present">Present</option>
              <option value="Late">Late</option>
              <option value="Half Day">Half Day</option>
              <option value="Absent">Absent</option>
            </select>
          </div>

          {/* Department Filter (Admin only) */}
          {user?.role === 'admin' ? (
            <div>
              <label className="block text-[11px] font-bold text-slate-400 uppercase mb-2">Department</label>
              <input
                type="text"
                placeholder="e.g. Engineering"
                value={deptFilter}
                onChange={(e) => setDeptFilter(e.target.value)}
                className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl text-xs text-slate-700 dark:text-slate-350 focus:outline-none focus:border-blue-500"
              />
            </div>
          ) : (
            <div className="hidden lg:block" />
          )}

          {/* Search by Employee Name (Admin only) */}
          {user?.role === 'admin' ? (
            <div>
              <label className="block text-[11px] font-bold text-slate-400 uppercase mb-2">Search Staff</label>
              <div className="relative">
                <input
                  type="text"
                  placeholder="Search name/username"
                  value={searchName}
                  onChange={(e) => setSearchName(e.target.value)}
                  className="w-full pl-9 pr-4 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl text-xs text-slate-700 dark:text-slate-350 focus:outline-none focus:border-blue-500"
                />
                <span className="absolute inset-y-0 left-3 flex items-center text-slate-400 pointer-events-none">
                  <Search className="w-4 h-4" />
                </span>
              </div>
            </div>
          ) : (
            <div className="hidden lg:block" />
          )}

          {/* Search Button for custom name queries */}
          {user?.role === 'admin' && (
            <button
              type="submit"
              className="lg:hidden w-full py-2.5 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md shadow-blue-600/10 transition-colors"
            >
              Apply Filter
            </button>
          )}

        </form>
      </div>

      {/* Logs Table */}
      <div className="glass-panel border border-slate-200 dark:border-slate-800 rounded-3xl p-8">
        <div className="overflow-x-auto">
          {loading ? (
            <div className="h-64 flex items-center justify-center">
              <span className="w-7 h-7 border-3 border-blue-500 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : (
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800/80 text-slate-400 text-xs font-bold uppercase">
                  <th className="py-4">Date</th>
                  {user?.role === 'admin' && <th className="py-4">Employee</th>}
                  {user?.role === 'admin' && <th className="py-4">Dept</th>}
                  <th className="py-4">Check-In</th>
                  <th className="py-4">Check-Out</th>
                  <th className="py-4">Working Hours</th>
                  <th className="py-4">Late Mins</th>
                  <th className="py-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 text-slate-700 dark:text-slate-350">
                {logs.length === 0 ? (
                  <tr>
                    <td colSpan={user?.role === 'admin' ? 8 : 6} className="text-center py-10 text-slate-400">
                      No matching records found.
                    </td>
                  </tr>
                ) : (
                  logs.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/10 transition-all">
                      <td className="py-4 font-semibold">{log.date}</td>
                      {user?.role === 'admin' && (
                        <td className="py-4 font-medium">
                          {log.user_name || log.user_username}
                        </td>
                      )}
                      {user?.role === 'admin' && (
                        <td className="py-4 text-xs text-slate-400">{log.department || '-'}</td>
                      )}
                      <td className="py-4">
                        {log.check_in ? new Date(log.check_in).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) : '-'}
                      </td>
                      <td className="py-4">
                        {log.check_out ? new Date(log.check_out).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) : '-'}
                      </td>
                      <td className="py-4 font-mono text-xs">{log.working_hours} hrs</td>
                      <td className="py-4 font-mono text-xs text-amber-500">{log.late_minutes} min</td>
                      <td className="py-4">
                        <span className={`inline-block px-3 py-1 rounded-full text-[10px] font-bold ${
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
          )}
        </div>
      </div>
    </div>
  );
};

export default AttendanceHistory;
