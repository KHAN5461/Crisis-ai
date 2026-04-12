import React, { useState, useRef, useEffect } from 'react';
import { User } from 'firebase/auth';
import { motion, AnimatePresence } from 'motion/react';
import { Notification } from '../types';
import { Icon, Avatar } from './ui/M3Components';

interface HeaderProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  user: User | null;
  isAdmin: boolean;
  isResponder: boolean;
  notifications: Notification[];
  onMarkAsRead: (id: string) => Promise<void>;
  onMarkAllAsRead: () => Promise<void>;
  onShowFeedback?: () => void;
  onShowNotifications?: () => void;
}

// Menu items per role
const COMMON_MENU_ITEMS = [
  { id: 'feedback', icon: 'feedback',    label: 'Send Feedback' },
  { id: 'help',    icon: 'help',          label: 'Help Center' },
  { id: 'contact', icon: 'contact_support', label: 'Contact Us' },
  { id: 'faq',     icon: 'quiz',          label: 'FAQ' },
];

const ADMIN_ONLY_ITEMS = [
  { id: 'users',   icon: 'manage_accounts', label: 'User Management' },
];

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  user,
  isAdmin,
  isResponder,
  notifications,
  onMarkAsRead,
  onMarkAllAsRead,
  onShowFeedback,
  onShowNotifications,
}) => {
  const [showNotifications, setShowNotifications] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const notificationRef = useRef<HTMLDivElement>(null);
  const drawerRef = useRef<HTMLDivElement>(null);
  const unreadCount = notifications.filter(n => !n.isRead).length;

  // Close notifications on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (notificationRef.current && !notificationRef.current.contains(e.target as Node)) {
        setShowNotifications(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Close drawer on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (drawerRef.current && !drawerRef.current.contains(e.target as Node)) {
        setDrawerOpen(false);
      }
    };
    if (drawerOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [drawerOpen]);

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'ALERT':    return 'error';
      case 'SUCCESS':  return 'check_circle';
      case 'INCIDENT': return 'warning';
      default:         return 'info';
    }
  };

  const getNotificationColor = (type: string) => {
    switch (type) {
      case 'ALERT':    return 'text-[var(--color-error)]';
      case 'SUCCESS':  return 'text-[var(--color-success)]';
      case 'INCIDENT': return 'text-[var(--color-warning)]';
      default:         return 'text-[var(--color-primary)]';
    }
  };

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: 'space_dashboard' },
    { id: 'map',       label: 'Map',        icon: 'map' },
    { id: 'request',   label: 'Report',     icon: 'report' },
    { id: 'volunteers',label: 'Responders', icon: 'engineering' },
    { id: 'profile',   label: 'Profile',    icon: 'account_circle' },
    ...(isAdmin || isResponder ? [{ id: 'users', label: 'Users', icon: 'person_add' }] : []),
  ];

  // Build the drawer menu based on role
  const drawerMenuItems = [
    ...(isAdmin ? ADMIN_ONLY_ITEMS : []),
    ...COMMON_MENU_ITEMS,
  ];

  const handleDrawerNav = (id: string) => {
    setDrawerOpen(false);
    if (id === 'users') {
      setActiveTab('users');
    } else if (id === 'feedback' && onShowFeedback) {
      onShowFeedback();
    }
    // help / contact / faq are informational — could be extended to real pages
  };

  const roleLabel = isAdmin ? 'Administrator' : isResponder ? 'Responder' : 'Member';

  return (
    <>
      <header className="sticky top-0 z-50 bg-[var(--color-surface-container)] shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center gap-3">

          {/* Hamburger button */}
          <button
            onClick={() => setDrawerOpen(true)}
            className="w-10 h-10 flex items-center justify-center rounded-full text-[var(--color-on-surface-variant)] hover:bg-[var(--color-surface-variant)] transition-colors flex-shrink-0"
            aria-label="Open menu"
          >
            <Icon name="menu" size={22} />
          </button>

          {/* Logo */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-[var(--color-primary)] rounded-xl flex items-center justify-center text-[var(--color-on-primary)] shadow-sm flex-shrink-0">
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
          <nav className="hidden md:flex items-center gap-1 ml-6">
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

          {/* Right actions */}
          <div className="flex items-center gap-2">

            {/* Search */}
            <button className="hidden sm:flex w-10 h-10 items-center justify-center rounded-full text-[var(--color-on-surface-variant)] hover:bg-[var(--color-surface-variant)] transition-colors">
              <Icon name="search" size={22} />
            </button>

            {/* Notification Bell */}
            <div className="relative" ref={notificationRef}>
              <motion.button
                whileHover={{ scale: 1.08 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setShowNotifications(!showNotifications)}
                className={`
                  relative w-10 h-10 flex items-center justify-center rounded-full transition-colors
                  ${showNotifications
                    ? 'bg-[var(--color-primary-container)] text-[var(--color-on-primary-container)]'
                    : 'text-[var(--color-on-surface-variant)] hover:bg-[var(--color-surface-variant)]'
                  }
                `}
                aria-label="Notifications"
              >
                <Icon name="notifications" size={22} filled={showNotifications} />
                {unreadCount > 0 && (
                  <motion.span 
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: 'spring', stiffness: 300, damping: 20 }}
                    className="absolute top-0 right-0 w-6 h-6 bg-[var(--color-error)] text-[var(--color-on-error)] text-[11px] font-bold rounded-full flex items-center justify-center shadow-lg ring-2 ring-[var(--color-background)]"
                  >
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </motion.span>
                )}
              </motion.button>

              <AnimatePresence>
                {showNotifications && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.94 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 8, scale: 0.94 }}
                    transition={{ type: 'spring', stiffness: 300, damping: 25 }}
                    className="absolute right-0 mt-3 w-80 bg-[var(--color-surface-container)] rounded-2xl shadow-2xl border border-[var(--color-outline-variant)] overflow-hidden z-50"
                  >
                    <div className="p-4 border-b border-[var(--color-outline-variant)] flex items-center justify-between bg-[var(--color-surface-container-high)]">
                      <h3 className="text-sm font-semibold text-[var(--color-on-surface)]">Notifications</h3>
                      <div className="flex items-center gap-2">
                        {unreadCount > 0 && (
                          <button
                            onClick={onMarkAllAsRead}
                            className="text-xs font-medium text-[var(--color-primary)] hover:underline"
                          >
                            Mark all read
                          </button>
                        )}
                        {onShowNotifications && (
                          <button
                            onClick={() => {
                              setShowNotifications(false);
                              onShowNotifications();
                            }}
                            className="text-xs font-medium text-[var(--color-primary)] hover:underline"
                          >
                            View All
                          </button>
                        )}
                      </div>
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

            {/* User profile chip */}
            <button
              onClick={() => setActiveTab('profile')}
              className="flex items-center gap-3 px-2 py-1.5 rounded-full hover:bg-[var(--color-surface-variant)] transition-colors"
            >
              <div className="hidden sm:block text-right">
                <p className="text-sm font-medium text-[var(--color-on-surface)] leading-none">
                  {user?.displayName || 'User'}
                </p>
                <p className="text-xs text-[var(--color-on-surface-variant)] mt-0.5">{roleLabel}</p>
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

      {/* ── Hamburger Drawer ── */}
      <AnimatePresence>
        {drawerOpen && (
          <>
            {/* Scrim */}
            <motion.div
              key="scrim"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 z-[60] bg-black/40 backdrop-blur-[2px]"
              onClick={() => setDrawerOpen(false)}
            />

            {/* Drawer panel */}
            <motion.div
              key="drawer"
              ref={drawerRef}
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', stiffness: 320, damping: 32 }}
              className="fixed left-0 top-0 bottom-0 z-[61] w-72 flex flex-col bg-[var(--color-surface-container)] shadow-2xl"
            >
              {/* Drawer header */}
              <div className="flex items-center gap-3 px-5 pt-6 pb-5 border-b border-[var(--color-outline-variant)]">
                <div className="w-10 h-10 bg-[var(--color-primary)] rounded-xl flex items-center justify-center text-[var(--color-on-primary)] shadow-sm flex-shrink-0">
                  <Icon name="sensors" size={22} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-base text-[var(--color-on-surface)] leading-none">CrisisMesh AI</p>
                  <p className="text-xs text-[var(--color-on-surface-variant)] mt-1">Emergency Response</p>
                </div>
                <button
                  onClick={() => setDrawerOpen(false)}
                  className="w-9 h-9 flex items-center justify-center rounded-full text-[var(--color-on-surface-variant)] hover:bg-[var(--color-surface-variant)] transition-colors flex-shrink-0"
                  aria-label="Close menu"
                >
                  <Icon name="close" size={20} />
                </button>
              </div>

              {/* User identity strip */}
              <div className="flex items-center gap-3 px-5 py-4 bg-[var(--color-primary-container)]/30">
                <Avatar
                  src={user?.photoURL || undefined}
                  name={user?.displayName || 'User'}
                  size="medium"
                  status="online"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-[var(--color-on-surface)] truncate leading-none">
                    {user?.displayName || 'User'}
                  </p>
                  <span className="inline-flex items-center gap-1 mt-1.5 px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wide bg-[var(--color-primary)] text-[var(--color-on-primary)]">
                    <Icon name={isAdmin ? 'shield' : isResponder ? 'engineering' : 'person'} size={11} />
                    {roleLabel}
                  </span>
                </div>
              </div>

              {/* Menu items */}
              <nav className="flex-1 overflow-y-auto py-3">

                {/* Admin-only section */}
                {isAdmin && (
                  <>
                    <p className="px-5 pt-2 pb-1 text-[10px] font-semibold uppercase tracking-widest text-[var(--color-outline)]">
                      Administration
                    </p>
                    {ADMIN_ONLY_ITEMS.map((item) => (
                      <DrawerItem
                        key={item.id}
                        icon={item.icon}
                        label={item.label}
                        active={activeTab === item.id}
                        onClick={() => handleDrawerNav(item.id)}
                      />
                    ))}
                    <div className="mx-5 my-3 h-px bg-[var(--color-outline-variant)]" />
                  </>
                )}

                <p className="px-5 pt-2 pb-1 text-[10px] font-semibold uppercase tracking-widest text-[var(--color-outline)]">
                  Support
                </p>
                {COMMON_MENU_ITEMS.map((item) => (
                  <DrawerItem
                    key={item.id}
                    icon={item.icon}
                    label={item.label}
                    active={false}
                    onClick={() => handleDrawerNav(item.id)}
                  />
                ))}
              </nav>

              {/* Drawer footer */}
              <div className="px-5 py-4 border-t border-[var(--color-outline-variant)]">
                <p className="text-[10px] text-[var(--color-outline)] text-center">
                  CrisisMesh AI &copy; {new Date().getFullYear()} &mdash; v1.0
                </p>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
};

// ── Reusable drawer row ──────────────────────────────────────────────────────
interface DrawerItemProps {
  icon: string;
  label: string;
  active: boolean;
  onClick: () => void;
}

const DrawerItem: React.FC<DrawerItemProps> = ({ icon, label, active, onClick }) => (
  <button
    onClick={onClick}
    className={`
      w-full flex items-center gap-4 px-5 py-3 text-sm font-medium transition-colors text-left
      ${active
        ? 'bg-[var(--color-primary-container)] text-[var(--color-on-primary-container)]'
        : 'text-[var(--color-on-surface-variant)] hover:bg-[var(--color-surface-variant)] hover:text-[var(--color-on-surface)]'
      }
    `}
  >
    <span
      className={`
        w-9 h-9 flex items-center justify-center rounded-xl flex-shrink-0
        ${active
          ? 'bg-[var(--color-primary)] text-[var(--color-on-primary)]'
          : 'bg-[var(--color-surface-variant)] text-[var(--color-on-surface-variant)]'
        }
      `}
    >
      <Icon name={icon} size={20} filled={active} />
    </span>
    {label}
  </button>
);
