import React, { useState, useRef, useEffect } from 'react';
import { Signal, LayoutDashboard, AlertTriangle, Users, Bell, Search, User as UserIcon, Map as MapIcon, Check, X, Info, AlertCircle, CheckCircle2 } from 'lucide-react';
import { User } from 'firebase/auth';
import { motion, AnimatePresence } from 'motion/react';
import { Notification } from '../types';

interface HeaderProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  user: User | null;
  isAdmin: boolean;
  isResponder: boolean;
  notifications: Notification[];
  onMarkAsRead: (id: string) => Promise<void>;
  onMarkAllAsRead: () => Promise<void>;
}

export const Header: React.FC<HeaderProps> = ({ 
  activeTab, 
  setActiveTab, 
  user, 
  isAdmin, 
  isResponder,
  notifications,
  onMarkAsRead,
  onMarkAllAsRead
}) => {
  const [showNotifications, setShowNotifications] = useState(false);
  const notificationRef = useRef<HTMLDivElement>(null);
  const unreadCount = notifications.filter(n => !n.isRead).length;

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (notificationRef.current && !notificationRef.current.contains(event.target as Node)) {
        setShowNotifications(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'ALERT': return <AlertCircle size={16} className="text-red-500" />;
      case 'SUCCESS': return <CheckCircle2 size={16} className="text-emerald-500" />;
      case 'INCIDENT': return <AlertTriangle size={16} className="text-amber-500" />;
      default: return <Info size={16} className="text-blue-500" />;
    }
  };

  return (
    <header className="bg-white/90 backdrop-blur-xl sticky top-0 z-50 border-b border-slate-200/50 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        
        {/* Logo Section */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-blue-600 rounded-2xl flex items-center justify-center text-white shadow-md shadow-blue-600/20">
            <Signal size={20} strokeWidth={2.5} />
          </div>
          <div>
            <h1 className="font-bold text-xl tracking-tight text-slate-900 leading-none">
              CrisisMesh
            </h1>
          </div>
        </div>
        
        {/* Desktop Center Nav */}
        <div className="hidden md:flex items-center gap-2">
          {[
            { id: 'dashboard', label: 'Home', icon: LayoutDashboard },
            { id: 'map', label: 'Map', icon: MapIcon },
            { id: 'request', label: 'Report', icon: AlertTriangle },
            { id: 'volunteers', label: 'Team', icon: Users },
            { id: 'profile', label: 'Profile', icon: UserIcon },
            ...(isAdmin || isResponder ? [{ id: 'users', label: 'Users', icon: UserIcon }] : [])
          ].map((tab) => (
            <button 
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2 text-sm font-bold rounded-full transition-all duration-200 ${
                activeTab === tab.id 
                  ? 'bg-blue-100 text-blue-800 shadow-inner' 
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <tab.icon size={16} className={activeTab === tab.id ? 'text-blue-700' : 'text-slate-400'} />
              {tab.label}
            </button>
          ))}
        </div>

        {/* Right Header Controls (Profile & Notifs) */}
        <div className="flex items-center gap-3">
          <button className="w-9 h-9 flex items-center justify-center rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors hidden sm:flex">
            <Search size={18} />
          </button>
          
          {/* Notification Center */}
          <div className="relative" ref={notificationRef}>
            <button 
              onClick={() => setShowNotifications(!showNotifications)}
              className={`text-slate-400 hover:text-slate-600 transition-colors relative p-2 rounded-full hover:bg-slate-50 ${showNotifications ? 'text-blue-600 bg-blue-50' : ''}`}
            >
              <Bell size={20} />
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-1.5 w-4 h-4 bg-red-500 text-white text-[10px] font-black rounded-full border-2 border-white flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </button>

            <AnimatePresence>
              {showNotifications && (
                <motion.div 
                  initial={{ opacity: 0, y: 10, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 10, scale: 0.95 }}
                  className="absolute right-0 mt-3 w-80 bg-white rounded-2xl shadow-2xl border border-slate-100 overflow-hidden z-[60]"
                >
                  <div className="p-4 border-b border-slate-50 flex items-center justify-between bg-slate-50/50">
                    <h3 className="text-xs font-black text-slate-900 uppercase tracking-widest">Notifications</h3>
                    {unreadCount > 0 && (
                      <button 
                        onClick={onMarkAllAsRead}
                        className="text-[10px] font-black text-blue-600 hover:text-blue-700 uppercase tracking-widest"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="max-h-[400px] overflow-y-auto">
                    {notifications.length === 0 ? (
                      <div className="p-8 text-center">
                        <Bell size={32} className="text-slate-200 mx-auto mb-3" />
                        <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">No notifications</p>
                      </div>
                    ) : (
                      <div className="divide-y divide-slate-50">
                        {notifications.map((notif) => (
                          <div 
                            key={notif.id} 
                            className={`p-4 hover:bg-slate-50 transition-colors relative group ${!notif.isRead ? 'bg-blue-50/30' : ''}`}
                          >
                            <div className="flex gap-3">
                              <div className="mt-1">{getNotificationIcon(notif.type)}</div>
                              <div className="flex-1">
                                <p className="text-xs font-black text-slate-900 leading-tight">{notif.title}</p>
                                <p className="text-[11px] text-slate-500 font-medium mt-1 leading-relaxed">{notif.message}</p>
                                <p className="text-[9px] text-slate-400 font-bold mt-2 uppercase tracking-widest">
                                  {new Date(notif.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </p>
                              </div>
                              {!notif.isRead && (
                                <button 
                                  onClick={() => onMarkAsRead(notif.id)}
                                  className="opacity-0 group-hover:opacity-100 p-1.5 bg-white border border-slate-100 rounded-lg text-blue-600 hover:bg-blue-50 transition-all shadow-sm h-fit"
                                  title="Mark as read"
                                >
                                  <Check size={12} strokeWidth={3} />
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="h-6 w-px bg-slate-200 hidden sm:block"></div>
          
          {/* User Profile Area */}
          <div className="flex items-center gap-2 cursor-pointer group" onClick={() => setActiveTab('profile')}>
            <div className="hidden sm:block text-right">
              <div className="text-sm font-bold text-slate-900 leading-none group-hover:text-blue-600 transition-colors">
                {user?.displayName || (isAdmin ? 'Admin User' : 'Standard User')}
              </div>
              <div className="text-xs font-medium text-slate-500 mt-0.5">
                {isAdmin ? 'Control Center' : 'Field Node'}
              </div>
            </div>
            <div className="relative">
              <div className="w-9 h-9 bg-slate-100 border border-slate-200 text-slate-600 rounded-full flex items-center justify-center font-bold text-sm overflow-hidden">
                {user?.photoURL ? (
                  <img src={user.photoURL} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                ) : (
                  user?.displayName?.[0] || (isAdmin ? 'AD' : 'US')
                )}
              </div>
              <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-green-500 border-2 border-white rounded-full"></span>
            </div>
          </div>
        </div>

      </div>
    </header>
  );
};
