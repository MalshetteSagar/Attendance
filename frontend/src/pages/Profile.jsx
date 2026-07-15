import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { User, Mail, ShieldAlert, Clock, Image, Key, AlertCircle } from 'lucide-react';

const Profile = () => {
  const { user, updateProfile } = useAuth();
  
  // Fields
  const [firstName, setFirstName] = useState(user?.first_name || '');
  const [lastName, setLastName] = useState(user?.last_name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [password, setPassword] = useState('');
  const [avatar, setAvatar] = useState(user?.avatar || '');
  
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');
  const [loading, setLoading] = useState(false);

  // Convert uploaded image to Base64 string
  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        setError("Image size must be smaller than 2MB.");
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setAvatar(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMsg('');
    setLoading(true);

    const payload = {
      first_name: firstName,
      last_name: lastName,
      email,
      avatar
    };

    if (password) {
      payload.password = password;
    }

    try {
      await updateProfile(payload);
      setMsg("Profile details updated successfully!");
      setPassword(''); // Clear password
    } catch (err) {
      setError(err.response?.data?.error || "Profile update failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-fade-in">
      <div>
        <h3 className="text-xl font-bold text-slate-800 dark:text-slate-100">Profile Settings</h3>
        <p className="text-xs text-slate-400 font-medium">Update your account details and security settings</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        
        {/* Avatar Sidebar Info Card */}
        <div className="md:col-span-1 glass-panel border border-slate-200 dark:border-slate-800 rounded-3xl p-6 flex flex-col items-center text-center">
          <div className="relative group">
            {avatar ? (
              <img 
                src={avatar} 
                alt="Profile Avatar" 
                className="w-28 h-28 rounded-full object-cover border-4 border-white dark:border-slate-850 shadow-lg"
              />
            ) : (
              <div className="w-28 h-28 rounded-full bg-blue-100 dark:bg-blue-900/50 flex items-center justify-center text-blue-600 dark:text-blue-400 text-3xl font-extrabold border-4 border-white dark:border-slate-850 shadow-lg">
                {firstName ? firstName[0] : user?.username[0]}
              </div>
            )}
            
            <label className="absolute inset-0 flex items-center justify-center bg-black/50 text-white rounded-full opacity-0 group-hover:opacity-100 cursor-pointer transition-opacity duration-200 text-xs font-semibold">
              <Image className="w-4 h-4 mr-1" /> Change
              <input 
                type="file" 
                accept="image/*" 
                className="hidden" 
                onChange={handleImageUpload} 
              />
            </label>
          </div>

          <h4 className="text-base font-bold text-slate-800 dark:text-slate-200 mt-4">
            {firstName} {lastName}
          </h4>
          <span className="text-[11px] text-slate-400 font-semibold uppercase tracking-wider block mt-0.5">{user?.role}</span>
          
          <div className="w-full border-t border-slate-100 dark:border-slate-800 mt-6 pt-6 text-left space-y-3.5">
            <div className="flex items-center justify-between text-xs font-medium">
              <span className="text-slate-400">Department</span>
              <span className="text-slate-700 dark:text-slate-300 font-bold">{user?.department || 'Unassigned'}</span>
            </div>
            <div className="flex items-center justify-between text-xs font-medium">
              <span className="text-slate-400">Position</span>
              <span className="text-slate-700 dark:text-slate-300 font-bold">{user?.position || 'Unassigned'}</span>
            </div>
            <div className="flex items-center justify-between text-xs font-medium">
              <span className="text-slate-400 flex items-center gap-1"><Clock className="w-3.5 h-3.5 text-slate-400" /> Shift Hours</span>
              <span className="text-slate-700 dark:text-slate-300 font-bold font-mono">{user?.shift_start} - {user?.shift_end}</span>
            </div>
          </div>
        </div>

        {/* Edit profile form card */}
        <div className="md:col-span-2 glass-panel border border-slate-200 dark:border-slate-800 rounded-3xl p-8">
          
          {/* Notification feedback */}
          {error && (
            <div className="mb-5 p-4 bg-red-500/10 border border-red-500/20 rounded-2xl text-red-500 text-xs flex items-start gap-2.5">
              <AlertCircle className="w-4.5 h-4.5 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}
          {msg && (
            <div className="mb-5 p-4 bg-green-500/10 border border-green-500/20 rounded-2xl text-green-600 dark:text-green-400 text-xs flex items-start gap-2.5">
              <AlertCircle className="w-4.5 h-4.5 flex-shrink-0" />
              <span>{msg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] font-bold text-slate-400 uppercase mb-2 flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-slate-400" /> First Name
                </label>
                <input
                  type="text"
                  required
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl text-xs text-slate-700 dark:text-slate-350 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-400 uppercase mb-2 flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-slate-400" /> Last Name
                </label>
                <input
                  type="text"
                  required
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl text-xs text-slate-700 dark:text-slate-350 focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-400 uppercase mb-2 flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-slate-400" /> Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl text-xs text-slate-700 dark:text-slate-350 focus:outline-none focus:border-blue-500"
              />
            </div>

            <div className="border-t border-slate-100 dark:border-slate-800 pt-6 mt-6">
              <label className="block text-[11px] font-bold text-slate-400 uppercase mb-2 flex items-center gap-1.5">
                <Key className="w-3.5 h-3.5 text-slate-400" /> Change Password
              </label>
              <input
                type="password"
                placeholder="Leave blank to keep current password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl text-xs text-slate-700 dark:text-slate-350 focus:outline-none focus:border-blue-500"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-800 text-white font-bold py-3.5 rounded-2xl shadow-lg shadow-blue-500/10 hover:shadow-blue-500/20 disabled:shadow-none transition-all text-xs flex items-center justify-center"
            >
              {loading ? (
                <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                'Save Profile Updates'
              )}
            </button>
          </form>

        </div>
      </div>
    </div>
  );
};

export default Profile;
