import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Notification } from '../types';
import { Icon, Card, Button, Chip } from './ui/M3Components';
import { toast } from 'sonner';

interface NotificationPageProps {
  notifications: Notification[];
  onMarkAsRead?: (id: string) => void;
  onDelete?: (id: string) => void;
  onMarkAllAsRead?: () => void;
  onClearAll?: () => void;
  onBack: () => void;
}

type NotificationFilter = 'ALL' | 'ALERTS' | 'MESSAGES' | 'ACTIVITY';
type TimeGrouping = 'Today' | 'Yesterday' | 'This Week' | 'Earlier';

export const NotificationPage: React.FC<NotificationPageProps> = ({
  notifications,
  onMarkAsRead,
  onDelete,
  onMarkAllAsRead,
  onClearAll,
  onBack,
}) => {
  const [activeFilter, setActiveFilter] = useState<NotificationFilter>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Filter notifications
  const filteredNotifications = useMemo(() => {
    let filtered = [...notifications];
    
    if (activeFilter === 'ALERTS') {
      filtered = filtered.filter(n => n.type === 'ALERT' || n.type === 'INCIDENT');
    } else if (activeFilter === 'MESSAGES') {
      filtered = filtered.filter(n => n.type === 'INFO');
    } else if (activeFilter === 'ACTIVITY') {
      filtered = filtered.filter(n => n.type === 'SUCCESS');
    }

    if (searchQuery) {
      filtered = filtered.filter(n => 
        n.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        n.message.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }
    
    return filtered.sort((a, b) => b.timestamp - a.timestamp);
  }, [notifications, activeFilter, searchQuery]);

  // Group notifications by time
  const groupedNotifications = useMemo(() => {
    const now = Date.now();
    const oneDay = 24 * 60 * 60 * 1000;
    const groups: Record<TimeGrouping, Notification[]> = {
      'Today': [],
      'Yesterday': [],
      'This Week': [],
      'Earlier': [],
    };

    filteredNotifications.forEach((notification) => {
      const timeDiff = now - notification.timestamp;
      if (timeDiff < oneDay) {
        groups['Today'].push(notification);
      } else if (timeDiff < 2 * oneDay) {
        groups['Yesterday'].push(notification);
      } else if (timeDiff < 7 * oneDay) {
        groups['This Week'].push(notification);
      } else {
        groups['Earlier'].push(notification);
      }
    });

    return groups;
  }, [filteredNotifications]);

  const unreadCount = notifications.filter(n => !n.isRead).length;

  const getNotificationColor = (type: Notification['type']) => {
    switch (type) {
      case 'ALERT':
      case 'INCIDENT':
        return 'bg-[var(--color-error)]';
      case 'INFO':
        return 'bg-[var(--color-primary)]';
      case 'SUCCESS':
        return 'bg-[var(--color-success)]';
      default:
        return 'bg-[var(--color-outline)]';
    }
  };

  const getNotificationIcon = (type: Notification['type']) => {
    switch (type) {
      case 'ALERT':
      case 'INCIDENT':
        return 'warning';
      case 'INFO':
        return 'info';
      case 'SUCCESS':
        return 'check_circle';
      default:
        return 'notifications';
    }
  };

  const handleDelete = (id: string) => {
    if (onDelete) {
      onDelete(id);
      toast.success('Notification deleted');
    }
  };

  const handleMarkAsRead = (id: string, isRead: boolean) => {
    if (!isRead && onMarkAsRead) {
      onMarkAsRead(id);
    }
  };

  const handleClearAll = () => {
    if (onClearAll) {
      onClearAll();
      toast.success('All notifications cleared');
    }
  };

  const hasUnread = unreadCount > 0;
  const hasNotifications = filteredNotifications.length > 0;
  const totalByFilter = (filter: NotificationFilter) => {
    let count = 0;
    if (filter === 'ALERTS') {
      count = notifications.filter(n => n.type === 'ALERT' || n.type === 'INCIDENT').length;
    } else if (filter === 'MESSAGES') {
      count = notifications.filter(n => n.type === 'INFO').length;
    } else if (filter === 'ACTIVITY') {
      count = notifications.filter(n => n.type === 'SUCCESS').length;
    } else {
      count = notifications.length;
    }
    return count;
  };

  return (
    <div className="min-h-screen bg-[var(--color-background)] text-[var(--color-on-background)] font-sans">
      {/* Header */}
      <motion.div 
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="sticky top-0 z-40 bg-[var(--color-surface)] border-b border-[var(--color-outline-variant)]"
      >
        <div className="max-w-2xl mx-auto px-4 sm:px-6 py-4">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <Button 
                variant="tonal" 
                icon="arrow_back"
                onClick={onBack}
                className="!rounded-full"
                aria-label="Go back"
              />
              <div>
                <h1 className="text-2xl font-bold text-[var(--color-on-surface)]">Notifications</h1>
                {hasUnread && (
                  <span className="text-xs text-[var(--color-on-surface-variant)]">{unreadCount} unread</span>
                )}
              </div>
            </div>
            {hasUnread && (
              <Button 
                variant="tonal"
                onClick={onMarkAllAsRead}
                className="text-xs"
              >
                Mark all as read
              </Button>
            )}
          </div>

          {/* Search Bar */}
          <div className="relative mb-4">
            <Icon name="search" className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-on-surface-variant)]" size={20} />
            <input 
              type="text"
              placeholder="Search notifications..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-3 rounded-lg bg-[var(--color-surface-container)] text-[var(--color-on-surface)] border border-[var(--color-outline)] placeholder-[var(--color-on-surface-variant)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
            />
          </div>

          {/* Filter Tabs */}
          <div className="flex gap-2 overflow-x-auto pb-2">
            {(['ALL', 'ALERTS', 'MESSAGES', 'ACTIVITY'] as const).map((filter) => (
              <motion.button
                key={filter}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setActiveFilter(filter)}
                className={`px-4 py-2 rounded-full font-medium text-sm transition-all whitespace-nowrap ${
                  activeFilter === filter
                    ? 'bg-[var(--color-primary)] text-[var(--color-on-primary)]'
                    : 'bg-[var(--color-surface-container)] text-[var(--color-on-surface-variant)] hover:bg-[var(--color-surface-container-high)]'
                }`}
              >
                {filter} {totalByFilter(filter) > 0 && <span className="ml-2 text-xs opacity-75">({totalByFilter(filter)})</span>}
              </motion.button>
            ))}
          </div>
        </div>
      </motion.div>

      {/* Main Content */}
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-6 pb-24">
        {hasNotifications ? (
          <AnimatePresence>
            {Object.entries(groupedNotifications).map(([timeGroup, groupNotifications]) => 
              groupNotifications.length > 0 && (
                <div key={timeGroup} className="mb-8">
                  <h2 className="text-sm font-semibold text-[var(--color-on-surface-variant)] uppercase tracking-wide mb-3 px-2">
                    {timeGroup}
                  </h2>
                  <div className="space-y-3">
                    <AnimatePresence mode="popLayout">
                      {groupNotifications.map((notification) => (
                        <motion.div
                          key={notification.id}
                          initial={{ opacity: 0, x: -20 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: 20 }}
                          layout
                        >
                          <Card 
                            className={`p-4 cursor-pointer transition-all border-l-4 ${
                              !notification.isRead 
                                ? `border-l-[var(--color-primary)] bg-[var(--color-surface-container-high)]` 
                                : 'border-l-transparent'
                            } hover:shadow-md`}
                            onClick={() => handleMarkAsRead(notification.id, notification.isRead)}
                          >
                            <div className="flex gap-4">
                              <div className={`w-12 h-12 rounded-full flex items-center justify-center flex-shrink-0 ${getNotificationColor(notification.type)}`}>
                                <Icon name={getNotificationIcon(notification.type)} size={24} className="text-white" />
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-start justify-between gap-2">
                                  <div>
                                    <h3 className="font-semibold text-[var(--color-on-surface)] break-words">
                                      {notification.title}
                                    </h3>
                                    <p className="text-sm text-[var(--color-on-surface-variant)] line-clamp-2 mt-1">
                                      {notification.message}
                                    </p>
                                  </div>
                                  <Button 
                                    variant="ghost"
                                    icon="close"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleDelete(notification.id);
                                    }}
                                    className="!p-1"
                                    aria-label="Delete notification"
                                  />
                                </div>
                                <div className="flex items-center justify-between mt-3">
                                  <span className="text-xs text-[var(--color-on-surface-variant)]">
                                    {new Date(notification.timestamp).toLocaleTimeString([], { 
                                      hour: '2-digit', 
                                      minute: '2-digit' 
                                    })}
                                  </span>
                                  {!notification.isRead && (
                                    <span className="w-2 h-2 rounded-full bg-[var(--color-primary)]" />
                                  )}
                                </div>
                              </div>
                            </div>
                          </Card>
                        </motion.div>
                      ))}
                    </AnimatePresence>
                  </div>
                </div>
              )
            )}
          </AnimatePresence>
        ) : (
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex flex-col items-center justify-center py-20"
          >
            <div className="w-20 h-20 rounded-full bg-[var(--color-surface-container)] flex items-center justify-center mb-4">
              <Icon name="notifications_none" size={40} className="text-[var(--color-on-surface-variant)]" />
            </div>
            <h2 className="text-xl font-semibold text-[var(--color-on-surface)] mb-2">No notifications</h2>
            <p className="text-sm text-[var(--color-on-surface-variant)] text-center">
              {searchQuery ? 'No notifications match your search' : 'You&apos;re all caught up!'}
            </p>
            {searchQuery && (
              <Button 
                variant="tonal"
                onClick={() => setSearchQuery('')}
                className="mt-4"
              >
                Clear search
              </Button>
            )}
          </motion.div>
        )}
      </div>

      {/* Clear All Button - Sticky Footer */}
      {hasNotifications && filteredNotifications.length > 0 && (
        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="fixed bottom-0 left-0 right-0 bg-gradient-to-t from-[var(--color-background)] to-transparent p-4"
        >
          <div className="max-w-2xl mx-auto">
            <Button 
              variant="outlined"
              onClick={handleClearAll}
              icon="delete_outline"
              className="w-full"
            >
              Clear all notifications
            </Button>
          </div>
        </motion.div>
      )}
    </div>
  );
};
