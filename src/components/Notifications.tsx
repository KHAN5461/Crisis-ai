import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Notification } from '../types';
import { Icon, Card, Button, Chip } from './ui/M3Components';
import { toast } from 'sonner';

interface NotificationsProps {
  notifications: Notification[];
  onMarkAsRead?: (id: string) => void;
  onDelete?: (id: string) => void;
  onMarkAllAsRead?: () => void;
  onClearAll?: () => void;
}

type NotificationFilter = 'ALL' | 'ALERTS' | 'MESSAGES' | 'ACTIVITY';
type TimeGrouping = 'Today' | 'Yesterday' | 'This Week' | 'Earlier';

export const Notifications: React.FC<NotificationsProps> = ({
  notifications,
  onMarkAsRead,
  onDelete,
  onMarkAllAsRead,
  onClearAll,
}) => {
  const [activeFilter, setActiveFilter] = useState<NotificationFilter>('ALL');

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
    
    return filtered.sort((a, b) => b.timestamp - a.timestamp);
  }, [notifications, activeFilter]);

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
    if (onMarkAsRead && !isRead) {
      onMarkAsRead(id);
    }
  };

  const renderTimeGroup = (timeGroup: TimeGrouping) => {
    const groupNotifications = groupedNotifications[timeGroup];
    if (groupNotifications.length === 0) return null;

    return (
      <div key={timeGroup} className="mb-6">
        <h3 className="text-xs font-semibold text-[var(--color-on-surface-variant)] uppercase tracking-wide px-4 mb-3">
          {timeGroup}
        </h3>
        <div className="space-y-2">
          <AnimatePresence>
            {groupNotifications.map((notification) => (
              <motion.div
                key={notification.id}
                layout
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                transition={{ duration: 0.2 }}
              >
                <div
                  className={`flex items-start gap-3 p-4 rounded-lg cursor-pointer transition-all group ${
                    notification.isRead
                      ? 'bg-[var(--color-surface)]'
                      : 'bg-[var(--color-primary-container)] hover:bg-[var(--color-surface-variant)]'
                  }`}
                  onClick={() => handleMarkAsRead(notification.id, notification.isRead)}
                >
                  {/* Left accent bar */}
                  <div
                    className={`w-1 h-12 rounded-full flex-shrink-0 ${getNotificationColor(notification.type)}`}
                  />

                  {/* Icon */}
                  <div className="flex-shrink-0 mt-1">
                    <Icon
                      name={getNotificationIcon(notification.type)}
                      size={20}
                      className={`${
                        notification.isRead
                          ? 'text-[var(--color-on-surface-variant)]'
                          : 'text-[var(--color-primary)]'
                      }`}
                    />
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <p
                      className={`text-sm font-medium ${
                        notification.isRead
                          ? 'text-[var(--color-on-surface-variant)]'
                          : 'text-[var(--color-on-surface)]'
                      }`}
                    >
                      {notification.title}
                    </p>
                    <p className="text-xs text-[var(--color-on-surface-variant)] mt-1 line-clamp-2">
                      {notification.message}
                    </p>
                  </div>

                  {/* Time and actions */}
                  <div className="flex-shrink-0 text-right flex flex-col items-end gap-2">
                    <span className="text-xs text-[var(--color-on-surface-variant)]">
                      {formatTime(notification.timestamp)}
                    </span>
                    <div className="hidden group-hover:flex gap-1">
                      {!notification.isRead && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleMarkAsRead(notification.id, notification.isRead);
                          }}
                          className="p-1 rounded hover:bg-[var(--color-surface-variant)] transition-colors"
                          title="Mark as read"
                        >
                          <Icon name="done" size={16} />
                        </button>
                      )}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDelete(notification.id);
                        }}
                        className="p-1 rounded hover:bg-[var(--color-error-container)] transition-colors text-[var(--color-error)]"
                        title="Delete"
                      >
                        <Icon name="delete" size={16} />
                      </button>
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </div>
    );
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="flex flex-col h-full bg-[var(--color-background)]"
    >
      {/* Header */}
      <div className="sticky top-0 z-10 bg-[var(--color-surface)] border-b border-[var(--color-outline-variant)] p-4 sm:p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-2xl font-bold text-[var(--color-on-surface)]">Notifications</h1>
            {unreadCount > 0 && (
              <p className="text-sm text-[var(--color-on-surface-variant)] mt-1">
                {unreadCount} unread
              </p>
            )}
          </div>
          <Chip
            label={`${notifications.length}`}
            color={unreadCount > 0 ? 'error' : 'outline'}
          />
        </div>

        {/* Quick actions */}
        {notifications.length > 0 && (
          <div className="flex gap-2">
            {unreadCount > 0 && (
              <Button
                variant="text"
                size="small"
                icon="done_all"
                onClick={onMarkAllAsRead}
              >
                Mark all as read
              </Button>
            )}
            {notifications.length > 0 && (
              <Button
                variant="text"
                size="small"
                icon="delete_sweep"
                onClick={onClearAll}
              >
                Clear all
              </Button>
            )}
          </div>
        )}
      </div>

      {/* Filter tabs */}
      <div className="sticky top-16 z-9 bg-[var(--color-surface)] border-b border-[var(--color-outline-variant)] px-4 sm:px-6 py-3">
        <div className="flex gap-2 overflow-x-auto scrollbar-hide">
          {(['ALL', 'ALERTS', 'MESSAGES', 'ACTIVITY'] as NotificationFilter[]).map(
            (filter) => (
              <button
                key={filter}
                onClick={() => setActiveFilter(filter)}
                className={`whitespace-nowrap px-3 py-2 rounded-full text-sm font-medium transition-colors ${
                  activeFilter === filter
                    ? 'bg-[var(--color-primary)] text-[var(--color-on-primary)]'
                    : 'text-[var(--color-on-surface-variant)] hover:bg-[var(--color-surface-variant)]'
                }`}
              >
                {filter}
              </button>
            )
          )}
        </div>
      </div>

      {/* Notification list */}
      <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4">
        {filteredNotifications.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center py-12">
            <Icon
              name="notifications_none"
              size={48}
              className="text-[var(--color-on-surface-variant)] mb-4 opacity-50"
            />
            <p className="text-lg font-medium text-[var(--color-on-surface-variant)]">
              No notifications
            </p>
            <p className="text-sm text-[var(--color-on-surface-variant)] mt-2">
              {activeFilter === 'ALL'
                ? 'You&apos;re all caught up!'
                : `No ${activeFilter.toLowerCase()} notifications`}
            </p>
          </div>
        ) : (
          <>
            {(['Today', 'Yesterday', 'This Week', 'Earlier'] as TimeGrouping[]).map(
              renderTimeGroup
            )}
          </>
        )}
      </div>
    </motion.div>
  );
};

// Utility function to format time
function formatTime(timestamp: number): string {
  const now = Date.now();
  const diff = now - timestamp;
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);

  if (minutes < 1) return 'now';
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 7) return `${days}d ago`;

  const date = new Date(timestamp);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}
