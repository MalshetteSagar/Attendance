import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  LayoutDashboard, 
  CalendarDays, 
  FileSpreadsheet, 
  Users, 
  UserCircle, 
  LogOut,
  Clock
} from 'lucide-react';

const Sidebar = () => {
  const { user, logout } = useAuth();

  const navItems = [
    { name: 'Dashboard', path: '/', icon: LayoutDashboard, roles: ['admin', 'employee'] },
    { name: 'Attendance History', path: '/history', icon: CalendarDays, roles: ['admin', 'employee'] },
    { name: 'Leave Requests', path: '/leaves', icon: FileSpreadsheet, roles: ['admin', 'employee'] },
    { name: 'Employees', path: '/employees', icon: Users, roles: ['admin'] },
    { name: 'Profile Settings', path: '/profile', icon: UserCircle, roles: ['admin', 'employee'] },
  ];

  const filteredItems = navItems.filter(item => item.roles.includes(user?.role));

  return (
    <aside className="w-64 h-screen fixed left-0 top-0 glass-panel border-r border-slate-200 dark:border-slate-800 flex flex-col justify-between p-6 transition-all duration-300 z-20">
      <div>
        {/* Brand */}
        <div className="flex items-center gap-3 px-2 py-4 mb-8">
          <div className="bg-blue-600 dark:bg-blue-500 p-2.5 rounded-xl text-white shadow-lg shadow-blue-500/20">
            <Clock className="w-6 h-6 animate-pulse" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-800 dark:text-slate-100 leading-none">Attendify</h1>
            <span className="text-[11px] text-slate-400 font-medium tracking-wider uppercase">Portal v1.0</span>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="space-y-1.5">
          {filteredItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.name}
                to={item.path}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200 ${
                    isActive
                      ? 'bg-blue-600 text-white shadow-md shadow-blue-600/10'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50 dark:text-slate-400 dark:hover:text-slate-200 dark:hover:bg-slate-800/50'
                  }`
                }
              >
                <Icon className="w-5 h-5 flex-shrink-0" />
                <span>{item.name}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>

      {/* Logout / User Info */}
      <div className="border-t border-slate-100 dark:border-slate-800 pt-6">
        <div className="flex items-center gap-3 mb-4 px-2">
          {user?.avatar ? (
            <img 
              src={user.avatar} 
              alt="Avatar" 
              className="w-10 h-10 rounded-full object-cover border-2 border-slate-200 dark:border-slate-800"
            />
          ) : (
            <div className="w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-900/50 flex items-center justify-center text-blue-600 dark:text-blue-400 font-semibold">
              {user?.first_name ? user.first_name[0] : user?.username[0]}
            </div>
          )}
          <div className="overflow-hidden">
            <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-200 truncate leading-tight">
              {user?.first_name} {user?.last_name}
            </h2>
            <span className="text-[11px] text-slate-400 font-medium capitalize block">{user?.role}</span>
          </div>
        </div>

        <button
          onClick={logout}
          className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-red-600 hover:text-red-700 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/20 transition-colors duration-200"
        >
          <LogOut className="w-5 h-5" />
          <span>Logout</span>
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
