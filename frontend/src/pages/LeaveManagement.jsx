import React, { useState, useEffect } from 'react';
import { api, useAuth } from '../context/AuthContext';
import { FilePlus, CalendarDays, FileText, AlertCircle } from 'lucide-react';

const LeaveManagement = () => {
  const { user } = useAuth();
  const [leaves, setLeaves] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showApplyModal, setShowApplyModal] = useState(false);

  // Form Fields
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [leaveType, setLeaveType] = useState('Sick');
  const [reason, setReason] = useState('');
  const [formError, setFormError] = useState('');

  const [msg, setMsg] = useState({ text: '', type: '' });

  const fetchLeaves = async () => {
    setLoading(true);
    try {
      const response = await api.get('leaves/');
      setLeaves(response.data);
    } catch (err) {
      console.error("Failed to load leave requests", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeaves();
  }, []);

  const showToast = (text, type = 'success') => {
    setMsg({ text, type });
    setTimeout(() => setMsg({ text: '', type: '' }), 4000);
  };

  const handleApplySubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!startDate || !endDate || !reason) {
      setFormError('Please fill out all fields.');
      return;
    }

    if (new Date(startDate) > new Date(endDate)) {
      setFormError('Start date must be before or equal to end date.');
      return;
    }

    try {
      await api.post('leaves/', {
        start_date: startDate,
        end_date: endDate,
        leave_type: leaveType,
        reason: reason
      });
      showToast("Leave request submitted successfully!");
      setShowApplyModal(false);
      
      // Reset form
      setStartDate('');
      setEndDate('');
      setLeaveType('Sick');
      setReason('');
      
      fetchLeaves();
    } catch (err) {
      setFormError(err.response?.data?.error || "Failed to submit request.");
    }
  };

  const handleAction = async (id, action) => {
    try {
      await api.post(`leaves/${id}/action/`, { action });
      showToast(`Leave request ${action === 'approve' ? 'Approved' : 'Rejected'}!`);
      fetchLeaves();
    } catch (err) {
      showToast("Failed to update leave request status.", "error");
    }
  };

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Toast Alert */}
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

      {/* Header and apply button */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h3 className="text-xl font-bold text-slate-800 dark:text-slate-100">Leave Management</h3>
          <p className="text-xs text-slate-400 font-medium">Apply for leaves and review application statuses</p>
        </div>

        {user?.role === 'employee' && (
          <button
            onClick={() => setShowApplyModal(true)}
            className="flex items-center justify-center gap-2 px-5 py-3 rounded-2xl font-bold text-sm bg-blue-600 hover:bg-blue-700 text-white shadow-lg shadow-blue-600/10 hover:shadow-blue-600/20 transition-all"
          >
            <FilePlus className="w-4.5 h-4.5" />
            Apply For Leave
          </button>
        )}
      </div>

      {/* Apply Leave Modal */}
      {showApplyModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="w-full max-w-lg glass-panel border border-slate-200 dark:border-slate-800 rounded-3xl p-8 relative shadow-2xl">
            <h4 className="text-lg font-bold text-slate-800 dark:text-slate-100 mb-6 flex items-center gap-2">
              <FilePlus className="w-5 h-5 text-blue-600" /> Apply For Leave
            </h4>

            {formError && (
              <div className="mb-5 p-4 bg-red-500/10 border border-red-500/20 rounded-2xl text-red-500 text-xs flex items-start gap-2.5">
                <AlertCircle className="w-4.5 h-4.5 flex-shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleApplySubmit} className="space-y-5">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 uppercase mb-2">Start Date</label>
                  <input
                    type="date"
                    required
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl text-xs text-slate-700 dark:text-slate-350 focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 uppercase mb-2">End Date</label>
                  <input
                    type="date"
                    required
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl text-xs text-slate-700 dark:text-slate-350 focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-400 uppercase mb-2">Leave Type</label>
                <select
                  value={leaveType}
                  onChange={(e) => setLeaveType(e.target.value)}
                  className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl text-xs text-slate-700 dark:text-slate-350 focus:outline-none focus:border-blue-500"
                >
                  <option value="Sick">Sick Leave</option>
                  <option value="Casual">Casual Leave</option>
                  <option value="Paid">Paid Leave</option>
                  <option value="Unpaid">Unpaid Leave</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-400 uppercase mb-2">Reason</label>
                <textarea
                  required
                  rows="4"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Explain why you are requesting leave..."
                  className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl text-xs text-slate-700 dark:text-slate-350 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="flex gap-4 pt-2">
                <button
                  type="submit"
                  className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs py-3.5 rounded-2xl shadow-lg shadow-blue-500/10 transition-colors"
                >
                  Submit Application
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowApplyModal(false);
                    setFormError('');
                  }}
                  className="flex-1 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold text-xs py-3.5 rounded-2xl transition-colors"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Leaves List Panel */}
      <div className="glass-panel border border-slate-200 dark:border-slate-800 rounded-3xl p-8">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100">
            {user?.role === 'admin' ? 'Leave Application Dashboard' : 'Your Leave History'}
          </h3>
        </div>

        <div className="overflow-x-auto">
          {loading ? (
            <div className="h-48 flex items-center justify-center">
              <span className="w-6 h-6 border-3 border-blue-500 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : (
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800/80 text-slate-400 text-xs font-bold uppercase">
                  {user?.role === 'admin' && <th className="py-4">Employee</th>}
                  {user?.role === 'admin' && <th className="py-4">Department</th>}
                  <th className="py-4">Type</th>
                  <th className="py-4">Dates</th>
                  <th className="py-4">Reason</th>
                  <th className="py-4">Status</th>
                  {user?.role === 'admin' && <th className="py-4 text-center">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 text-slate-700 dark:text-slate-350">
                {leaves.length === 0 ? (
                  <tr>
                    <td colSpan={user?.role === 'admin' ? 7 : 5} className="text-center py-10 text-slate-400">
                      No leave requests found.
                    </td>
                  </tr>
                ) : (
                  leaves.map((leave) => (
                    <tr key={leave.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/10 transition-all">
                      {user?.role === 'admin' && (
                        <td className="py-4.5 font-semibold">{leave.user_name || leave.user_username}</td>
                      )}
                      {user?.role === 'admin' && (
                        <td className="py-4.5 text-xs text-slate-400">{leave.department || '-'}</td>
                      )}
                      <td className="py-4.5">
                        <span className="text-xs font-bold">{leave.leave_type}</span>
                      </td>
                      <td className="py-4.5">
                        <div className="flex items-center gap-1 text-xs">
                          <CalendarDays className="w-3.5 h-3.5 text-slate-400" />
                          <span>{leave.start_date} to {leave.end_date}</span>
                        </div>
                      </td>
                      <td className="py-4.5 max-w-xs truncate text-xs font-medium text-slate-500 italic">
                        "{leave.reason}"
                      </td>
                      <td className="py-4.5">
                        <span className={`inline-block px-3 py-1 rounded-full text-[10px] font-bold ${
                          leave.status === 'Approved' ? 'bg-green-500/10 text-green-600 dark:text-green-400' :
                          leave.status === 'Rejected' ? 'bg-red-500/10 text-red-600 dark:text-red-400' :
                          'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                        }`}>
                          {leave.status}
                        </span>
                      </td>
                      {user?.role === 'admin' && (
                        <td className="py-4.5 text-center">
                          {leave.status === 'Pending' ? (
                            <div className="flex justify-center gap-2">
                              <button
                                onClick={() => handleAction(leave.id, 'approve')}
                                className="px-3 py-1.5 rounded-xl bg-green-600 hover:bg-green-700 text-white text-xs font-bold transition-colors"
                              >
                                Approve
                              </button>
                              <button
                                onClick={() => handleAction(leave.id, 'reject')}
                                className="px-3 py-1.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold transition-colors"
                              >
                                Reject
                              </button>
                            </div>
                          ) : (
                            <span className="text-xs text-slate-400 font-medium">
                              Actioned by {leave.actioned_by_name || 'Admin'}
                            </span>
                          )}
                        </td>
                      )}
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

export default LeaveManagement;
