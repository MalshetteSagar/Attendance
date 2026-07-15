import React, { useState, useEffect } from 'react';
import { api } from '../context/AuthContext';
import { UserPlus, Edit2, Trash2, Key, AlertCircle, X } from 'lucide-react';

const EmployeeManagement = () => {
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [showPassModal, setShowPassModal] = useState(false);
  const [currentEmp, setCurrentEmp] = useState(null);

  // Form Fields
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [role, setRole] = useState('employee');
  const [department, setDepartment] = useState('');
  const [position, setPosition] = useState('');
  const [shiftStart, setShiftStart] = useState('09:00:00');
  const [shiftEnd, setShiftEnd] = useState('17:00:00');

  // Password reset fields
  const [newPassword, setNewPassword] = useState('');

  const [formError, setFormError] = useState('');
  const [msg, setMsg] = useState({ text: '', type: '' });

  const fetchEmployees = async () => {
    setLoading(true);
    try {
      const response = await api.get('employees/');
      setEmployees(response.data);
    } catch (err) {
      console.error("Failed to load employees list", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEmployees();
  }, []);

  const showToast = (text, type = 'success') => {
    setMsg({ text, type });
    setTimeout(() => setMsg({ text: '', type: '' }), 4000);
  };

  const openCreateModal = () => {
    setCurrentEmp(null);
    setUsername('');
    setEmail('');
    setPassword('');
    setFirstName('');
    setLastName('');
    setRole('employee');
    setDepartment('');
    setPosition('');
    setShiftStart('09:00:00');
    setShiftEnd('17:00:00');
    setFormError('');
    setShowModal(true);
  };

  const openEditModal = (emp) => {
    setCurrentEmp(emp);
    setUsername(emp.username);
    setEmail(emp.email);
    setPassword('');
    setFirstName(emp.first_name);
    setLastName(emp.last_name);
    setRole(emp.role);
    setDepartment(emp.department || '');
    setPosition(emp.position || '');
    setShiftStart(emp.shift_start || '09:00:00');
    setShiftEnd(emp.shift_end || '17:00:00');
    setFormError('');
    setShowModal(true);
  };

  const openResetPassModal = (emp) => {
    setCurrentEmp(emp);
    setNewPassword('');
    setFormError('');
    setShowPassModal(true);
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    const payload = {
      username,
      email,
      first_name: firstName,
      last_name: lastName,
      role,
      department,
      position,
      shift_start: shiftStart,
      shift_end: shiftEnd,
    };

    try {
      if (currentEmp) {
        // Edit Mode
        await api.put(`employees/${currentEmp.id}/`, payload);
        showToast("Employee details updated successfully!");
      } else {
        // Create Mode
        if (!password) {
          setFormError("Password is required for new accounts.");
          return;
        }
        payload.password = password;
        await api.post('employees/', payload);
        showToast("New employee added successfully!");
      }
      setShowModal(false);
      fetchEmployees();
    } catch (err) {
      setFormError(JSON.stringify(err.response?.data) || "An error occurred.");
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (!newPassword) return;

    try {
      await api.patch(`employees/${currentEmp.id}/`, { password: newPassword });
      showToast("Password updated successfully!");
      setShowPassModal(false);
    } catch (err) {
      setFormError("Password reset failed.");
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this employee? This action is irreversible.")) return;

    try {
      await api.delete(`employees/${id}/`);
      showToast("Employee deleted successfully.");
      fetchEmployees();
    } catch (err) {
      showToast("Failed to delete employee.", "error");
    }
  };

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

      {/* Header section */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h3 className="text-xl font-bold text-slate-800 dark:text-slate-100">Employee Directory</h3>
          <p className="text-xs text-slate-400 font-medium">Create accounts, edit user roles, and adjust shifts</p>
        </div>

        <button
          onClick={openCreateModal}
          className="flex items-center justify-center gap-2 px-5 py-3 rounded-2xl font-bold text-sm bg-blue-600 hover:bg-blue-700 text-white shadow-lg shadow-blue-600/10 hover:shadow-blue-600/20 transition-all"
        >
          <UserPlus className="w-4.5 h-4.5" />
          Add Employee
        </button>
      </div>

      {/* Directory Table */}
      <div className="glass-panel border border-slate-200 dark:border-slate-800 rounded-3xl p-8">
        <div className="overflow-x-auto">
          {loading ? (
            <div className="h-48 flex items-center justify-center">
              <span className="w-6 h-6 border-3 border-blue-500 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : (
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800/80 text-slate-400 text-xs font-bold uppercase">
                  <th className="py-4">Name</th>
                  <th className="py-4">Username</th>
                  <th className="py-4">Department</th>
                  <th className="py-4">Position</th>
                  <th className="py-4">Shift Timings</th>
                  <th className="py-4">Role</th>
                  <th className="py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 text-slate-700 dark:text-slate-350">
                {employees.map((emp) => (
                  <tr key={emp.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/10 transition-all">
                    <td className="py-4 font-semibold">
                      {emp.first_name} {emp.last_name || emp.username}
                    </td>
                    <td className="py-4 font-medium text-slate-500">{emp.username}</td>
                    <td className="py-4">{emp.department || '-'}</td>
                    <td className="py-4">{emp.position || '-'}</td>
                    <td className="py-4 font-mono text-xs">{emp.shift_start} - {emp.shift_end}</td>
                    <td className="py-4">
                      <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold capitalize ${
                        emp.role === 'admin' ? 'bg-purple-500/10 text-purple-600 dark:text-purple-400' : 'bg-slate-500/10 text-slate-600 dark:text-slate-400'
                      }`}>
                        {emp.role}
                      </span>
                    </td>
                    <td className="py-4 text-right">
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => openEditModal(emp)}
                          className="p-2 rounded-xl text-slate-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/20 transition-all"
                        >
                          <Edit2 className="w-4.5 h-4.5" />
                        </button>
                        <button
                          onClick={() => openResetPassModal(emp)}
                          className="p-2 rounded-xl text-slate-500 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/20 transition-all"
                        >
                          <Key className="w-4.5 h-4.5" />
                        </button>
                        <button
                          onClick={() => handleDelete(emp.id)}
                          className="p-2 rounded-xl text-slate-500 hover:text-red-650 hover:bg-red-50 dark:hover:bg-red-950/20 transition-all"
                        >
                          <Trash2 className="w-4.5 h-4.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Add/Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="w-full max-w-2xl glass-panel border border-slate-200 dark:border-slate-800 rounded-3xl p-8 relative shadow-2xl overflow-y-auto max-h-[90vh]">
            <button 
              onClick={() => setShowModal(false)}
              className="absolute top-6 right-6 p-1.5 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>

            <h4 className="text-lg font-bold text-slate-800 dark:text-slate-100 mb-6">
              {currentEmp ? 'Edit Employee Details' : 'Add New Employee'}
            </h4>

            {formError && (
              <div className="mb-5 p-4 bg-red-500/10 border border-red-500/20 rounded-2xl text-red-500 text-xs flex items-start gap-2.5">
                <AlertCircle className="w-4.5 h-4.5 flex-shrink-0" />
                <span className="break-words leading-relaxed">{formError}</span>
              </div>
            )}

            <form onSubmit={handleFormSubmit} className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 uppercase mb-2">Username</label>
                  <input
                    type="text"
                    required
                    disabled={!!currentEmp}
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl text-xs text-slate-700 dark:text-slate-350 focus:outline-none focus:border-blue-500 disabled:opacity-50"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 uppercase mb-2">Email Address</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl text-xs text-slate-700 dark:text-slate-350 focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              {!currentEmp && (
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 uppercase mb-2">Initial Password</label>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl text-xs text-slate-700 dark:text-slate-350 focus:outline-none focus:border-blue-500"
                  />
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 uppercase mb-2">First Name</label>
                  <input
                    type="text"
                    required
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl text-xs text-slate-700 dark:text-slate-350 focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 uppercase mb-2">Last Name</label>
                  <input
                    type="text"
                    required
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl text-xs text-slate-700 dark:text-slate-350 focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 uppercase mb-2">Department</label>
                  <input
                    type="text"
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl text-xs text-slate-700 dark:text-slate-350 focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 uppercase mb-2">Position</label>
                  <input
                    type="text"
                    value={position}
                    onChange={(e) => setPosition(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl text-xs text-slate-700 dark:text-slate-350 focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 uppercase mb-2">Role</label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl text-xs text-slate-700 dark:text-slate-350 focus:outline-none focus:border-blue-500"
                  >
                    <option value="employee">Employee</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 uppercase mb-2">Shift Start (HH:MM:SS)</label>
                  <input
                    type="text"
                    required
                    value={shiftStart}
                    onChange={(e) => setShiftStart(e.target.value)}
                    placeholder="09:00:00"
                    className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl text-xs text-slate-700 dark:text-slate-350 focus:outline-none focus:border-blue-500 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 uppercase mb-2">Shift End (HH:MM:SS)</label>
                  <input
                    type="text"
                    required
                    value={shiftEnd}
                    onChange={(e) => setShiftEnd(e.target.value)}
                    placeholder="17:00:00"
                    className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl text-xs text-slate-700 dark:text-slate-350 focus:outline-none focus:border-blue-500 font-mono"
                  />
                </div>
              </div>

              <div className="flex gap-4 pt-4 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="submit"
                  className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs py-3.5 rounded-2xl shadow-lg shadow-blue-500/10 transition-colors"
                >
                  {currentEmp ? 'Save Changes' : 'Create User'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-350 font-bold text-xs py-3.5 rounded-2xl transition-colors"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Password Reset Modal */}
      {showPassModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="w-full max-w-md glass-panel border border-slate-200 dark:border-slate-800 rounded-3xl p-8 relative shadow-2xl">
            <h4 className="text-lg font-bold text-slate-800 dark:text-slate-100 mb-2">Reset Password</h4>
            <p className="text-xs text-slate-400 mb-6">Updating credentials for {currentEmp?.first_name} ({currentEmp?.username})</p>

            <form onSubmit={handleResetPassword} className="space-y-5">
              <div>
                <label className="block text-[11px] font-bold text-slate-400 uppercase mb-2">New Password</label>
                <input
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl text-xs text-slate-700 dark:text-slate-350 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="flex gap-4 pt-2">
                <button
                  type="submit"
                  className="flex-1 bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs py-3.5 rounded-2xl shadow-lg shadow-amber-500/10 transition-colors"
                >
                  Reset Password
                </button>
                <button
                  type="button"
                  onClick={() => setShowPassModal(false)}
                  className="flex-1 bg-slate-100 hover:bg-slate-200 dark:bg-slate-850 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold text-xs py-3.5 rounded-2xl transition-colors"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default EmployeeManagement;
