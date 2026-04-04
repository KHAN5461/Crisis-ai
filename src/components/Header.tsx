import React, { useState, useRef, useEffect } from 'react';
import { User } from 'firebase/auth';
import { motion, AnimatePresence } from 'motion/react';
import { Notification } from '../types';
import { Icon, Avatar, Button } from './ui/M3Components';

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
      case 'ALERT': return 'error';
      case 'SUCCESS': return 'check_circle';
      case 'INCIDENT': return 'warning';
      default: return 'info';
    }
  };

  const getNotificationColor = (type: string) => {
    switch (type) {
      case 'ALERT': return 'text-[var(--color-error)]';
      case 'SUCCESS': return 'text-[var(--color-success)]';
      case 'INCIDENT': return 'text-[var(--color-warning)]';
      default: return 'text-[var(--color-primary)]';
    }
  };

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: 'space_dashboard' },
    { id: 'map', label: 'Map', icon: 'map' },
    { id: 'request', label: 'Report', icon: 'report' },
    { id: 'volunteers', label: 'Responders', icon: 'engineering' },
    { id: 'profile', label: 'Profile', icon: 'account_circle' },
    ...(isAdmin || isResponder ? [{ id: 'users', label: 'Users', icon: 'person_add' }] : [])
  ];

  return (
    <header className="sticky top-0 z-50 bg-[var(--color-surface-container)] shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center gap-4">
        
        {/* Logo */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-[var(--color-primary)] rounded-xl flex items-center justify-center text-[var(--color-on-primary)] shadow-sm">
            <Icon name="sensors" size={22} />
          </div>
          <div className="hidden sm:block">
            <h1 className="font-semibold text-lg text-[var(--color-on-surface)] leading-none">
              CrisisMesh AI
            </h1>
            <p className="text-xs text-[var(--color-on-surface-variant)] mt-0.5">Emergency Response</p>
          </div>
        </div>
        
        {/* Desktop Navigation */}
        <nav className="hidden md:flex items-center gap-1 ml-8">
          {navItems.map((item) => (
            <button 
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`
                flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium
                transition-all duration-200
                ${activeTab === item.id 
                  ? 'bg-[var(--color-primary-container)] text-[var(--color-on-primary-container)]' 
                  : 'text-[var(--color-on-surface-variant)] hover:bg-[var(--color-surface-variant)]'
                }
              `}
            >
              <Icon name={item.icon} size={20} filled={activeTab === item.id} />
              {item.label}
            </button>
          ))}
        </nav>

        <div className="flex-1" />

        {/* Actions */}
        <div className="flex items-center gap-2">
          {/* Search Button */}
          <button className="hidden sm:flex w-10 h-10 items-center justify-center rounded-full text-[var(--color-on-surface-variant)] hover:bg-[var(--color-surface-variant)] transition-colors">
            <Icon name="search" size={22} />
          </button>
          
          {/* Notification Bell */}
          <div className="relative" ref={notificationRef}>
            <button 
              onClick={() => setShowNotifications(!showNotifications)}
              className={`
                relative w-10 h-10 flex items-center justify-center rounded-full transition-colors
                ${showNotifications 
                  ? 'bg-[var(--color-primary-container)] text-[var(--color-on-primary-container)]' 
                  : 'text-[var(--color-on-surface-variant)] hover:bg-[var(--color-surface-variant)]'
                }
              `}
            >
              <Icon name="notifications" size={22} filled={showNotifications} />
              {unreadCount > 0 && (
                <span className="absolute top-1 right-1 w-5 h-5 bg-[var(--color-error)] text-[var(--color-on-error)] text-[10px] font-bold rounded-full flex items-center justify-center">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            <AnimatePresence>
              {showNotifications && (
                <motion.div 
                  initial={{ opacity: 0, y: 8, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 8, scale: 0.96 }}
                  className="absolute right-0 mt-2 w-80 bg-[var(--color-surface-container)] rounded-2xl shadow-xl border border-[var(--color-outline-variant)] overflow-hidden"
                >
                  <div className="p-4 border-b border-[var(--color-outline-variant)] flex items-center justify-between bg-[var(--color-surface-container-high)]">
                    <h3 className="text-sm font-semibold text-[var(--color-on-surface)]">Notifications</h3>
                    {unreadCount > 0 && (
                      <button 
                        onClick={onMarkAllAsRead}
                        className="text-xs font-medium text-[var(--color-primary)] hover:underline"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="max-h-[360px] overflow-y-auto">
                    {notifications.length === 0 ? (
                      <div className="p-8 text-center">
                        <Icon name="notifications_off" size={40} className="text-[var(--color-outline)] mx-auto mb-3" />
                        <p className="text-sm text-[var(--color-on-surface-variant)]">No notifications</p>
                      </div>
                    ) : (
                      <div className="divide-y divide-[var(--color-outline-variant)]">
                        {notifications.map((notif) => (
                          <div 
                            key={notif.id} 
                            className={`p-4 hover:bg-[var(--color-surface-variant)] transition-colors relative group ${!notif.isRead ? 'bg-[var(--color-primary-container)]/20' : ''}`}
                          >
                            <div className="flex gap-3">
                              <Icon 
                                name={getNotificationIcon(notif.type)} 
                                size={20} 
                                className={getNotificationColor(notif.type)} 
                                filled 
                              />
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium text-[var(--color-on-surface)]">{notif.title}</p>
                                <p className="text-xs text-[var(--color-on-surface-variant)] mt-0.5 line-clamp-2">{notif.message}</p>
                                <p className="text-[10px] text-[var(--color-outline)] mt-2">
                                  {new Date(notif.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </p>
                              </div>
                              {!notif.isRead && (
                                <button 
                                  onClick={() => onMarkAsRead(notif.id)}
                                  className="opacity-0 group-hover:opacity-100 p-1.5 rounded-full bg-[var(--color-surface-container)] border border-[var(--color-outline-variant)] text-[var(--color-primary)] hover:bg-[var(--color-primary-container)] transition-all h-fit"
                                  title="Mark as read"
                                >
                                  <Icon name="check" size={14} />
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

          {/* Divider */}
          <div className="hidden sm:block w-px h-8 bg-[var(--color-outline-variant)]" />
          
          {/* User Profile */}
          <button 
            onClick={() => setActiveTab('profile')}
            className="flex items-center gap-3 px-2 py-1.5 rounded-full hover:bg-[var(--color-surface-variant)] transition-colors"
          >
            <div className="hidden sm:block text-right">
              <p className="text-sm font-medium text-[var(--color-on-surface)] leading-none">
                {user?.displayName || 'User'}
              </p>
              <p className="text-xs text-[var(--color-on-surface-variant)] mt-0.5">
                {isAdmin ? 'Administrator' : isResponder ? 'Responder' : 'Member'}
              </p>
            </div>
            <Avatar 
              src={user?.photoURL || undefined}
              name={user?.displayName || 'User'}
              size="medium"
              status="online"
            />
          </button>
        </div>
      </div>
    </header>
  );
};
