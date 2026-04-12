import { useState, useCallback, useEffect } from 'react';
import { Notification } from '../types';
import { toast } from 'sonner';

interface UseNotificationsReturn {
  notifications: Notification[];
  unreadCount: number;
  addNotification: (notification: Omit<Notification, 'id' | 'timestamp'>) => void;
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
  deleteNotification: (id: string) => void;
  clearAllNotifications: () => void;
  getNotificationsByType: (type: Notification['type']) => Notification[];
  getUnreadNotifications: () => Notification[];
}

/**
 * Hook for managing notifications
 * Provides full CRUD operations and filtering capabilities
 */
export const useNotifications = (userId?: string): UseNotificationsReturn => {
  const [notifications, setNotifications] = useState<Notification[]>([]);

  // Generate unique ID for notification
  const generateId = useCallback((): string => {
    return `notif_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }, []);

  // Add new notification
  const addNotification = useCallback(
    (notification: Omit<Notification, 'id' | 'timestamp'>) => {
      const newNotification: Notification = {
        ...notification,
        id: generateId(),
        timestamp: Date.now(),
      };

      setNotifications(prev => [newNotification, ...prev]);

      // Auto-dismiss info notifications after 5 seconds
      if (notification.type === 'INFO') {
        setTimeout(() => {
          deleteNotification(newNotification.id);
        }, 5000);
      }

      // Show toast for alerts
      if (notification.type === 'ALERT' || notification.type === 'INCIDENT') {
        toast.error(notification.title);
      } else if (notification.type === 'SUCCESS') {
        toast.success(notification.title);
      }
    },
    [generateId]
  );

  // Mark notification as read
  const markAsRead = useCallback((id: string) => {
    setNotifications(prev =>
      prev.map(notif =>
        notif.id === id ? { ...notif, isRead: true } : notif
      )
    );
  }, []);

  // Mark all as read
  const markAllAsRead = useCallback(() => {
    setNotifications(prev =>
      prev.map(notif => ({ ...notif, isRead: true }))
    );
    toast.success('All notifications marked as read');
  }, []);

  // Delete notification
  const deleteNotification = useCallback((id: string) => {
    setNotifications(prev => prev.filter(notif => notif.id !== id));
  }, []);

  // Clear all notifications
  const clearAllNotifications = useCallback(() => {
    setNotifications([]);
    toast.success('All notifications cleared');
  }, []);

  // Get notifications by type
  const getNotificationsByType = useCallback(
    (type: Notification['type']): Notification[] => {
      return notifications.filter(notif => notif.type === type);
    },
    [notifications]
  );

  // Get unread notifications
  const getUnreadNotifications = useCallback((): Notification[] => {
    return notifications.filter(notif => !notif.isRead);
  }, [notifications]);

  // Calculate unread count
  const unreadCount = notifications.filter(notif => !notif.isRead).length;

  return {
    notifications,
    unreadCount,
    addNotification,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    clearAllNotifications,
    getNotificationsByType,
    getUnreadNotifications,
  };
};

/**
 * Hook for notification badge (shows unread count)
 */
export const useNotificationBadge = (notifications: Notification[]) => {
  const unreadCount = notifications.filter(n => !n.isRead).length;

  return {
    unreadCount,
    shouldShowBadge: unreadCount > 0,
    badgeLabel: unreadCount > 99 ? '99+' : String(unreadCount),
  };
};

/**
 * Hook for notification persistence (IndexedDB)
 */
export const usePersistedNotifications = (userId?: string) => {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Load from IndexedDB
  useEffect(() => {
    const loadNotifications = async () => {
      try {
        if (!userId) {
          setIsLoading(false);
          return;
        }

        // Try to load from IndexedDB (if available)
        if ('indexedDB' in window) {
          const request = indexedDB.open('CrisisMeshDB', 1);
          
          request.onsuccess = () => {
            const db = request.result;
            const transaction = db.transaction('notifications', 'readonly');
            const store = transaction.objectStore('notifications');
            const query = store.index('userId').getAll(userId);

            query.onsuccess = () => {
              setNotifications(query.result || []);
              setIsLoading(false);
            };
          };

          request.onerror = () => {
            setIsLoading(false);
          };
        } else {
          setIsLoading(false);
        }
      } catch (error) {
        console.error('Error loading notifications:', error);
        setIsLoading(false);
      }
    };

    loadNotifications();
  }, [userId]);

  // Save to IndexedDB
  const saveNotification = async (notification: Notification) => {
    try {
      if ('indexedDB' in window && userId) {
        const request = indexedDB.open('CrisisMeshDB', 1);
        
        request.onsuccess = () => {
          const db = request.result;
          const transaction = db.transaction('notifications', 'readwrite');
          const store = transaction.objectStore('notifications');
          store.add(notification);
        };
      }
    } catch (error) {
      console.error('Error saving notification:', error);
    }
  };

  return {
    notifications,
    isLoading,
    saveNotification,
  };
};

/**
 * Hook for notification filtering and search
 */
export const useNotificationFilter = (notifications: Notification[]) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState<Notification['type'] | 'ALL'>('ALL');
  const [dateFilter, setDateFilter] = useState<'today' | 'week' | 'all'>('all');

  const filterNotifications = useCallback((): Notification[] => {
    let filtered = [...notifications];

    // Type filter
    if (typeFilter !== 'ALL') {
      filtered = filtered.filter(n => n.type === typeFilter);
    }

    // Search filter
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(
        n =>
          n.title.toLowerCase().includes(term) ||
          n.message.toLowerCase().includes(term)
      );
    }

    // Date filter
    const now = Date.now();
    const oneDay = 24 * 60 * 60 * 1000;
    const oneWeek = 7 * oneDay;

    if (dateFilter === 'today') {
      filtered = filtered.filter(n => now - n.timestamp < oneDay);
    } else if (dateFilter === 'week') {
      filtered = filtered.filter(n => now - n.timestamp < oneWeek);
    }

    return filtered;
  }, [notifications, searchTerm, typeFilter, dateFilter]);

  return {
    searchTerm,
    setSearchTerm,
    typeFilter,
    setTypeFilter,
    dateFilter,
    setDateFilter,
    filteredNotifications: filterNotifications(),
  };
};

/**
 * Hook for notification auto-refresh
 */
export const useNotificationRefresh = (
  onRefresh: () => Promise<void>,
  intervalMs: number = 30000 // 30 seconds
) => {
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastRefresh, setLastRefresh] = useState<Date>(new Date());

  const refresh = useCallback(async () => {
    setIsRefreshing(true);
    try {
      await onRefresh();
      setLastRefresh(new Date());
    } catch (error) {
      console.error('Notification refresh failed:', error);
    } finally {
      setIsRefreshing(false);
    }
  }, [onRefresh]);

  // Auto-refresh on interval
  useEffect(() => {
    const interval = setInterval(refresh, intervalMs);
    return () => clearInterval(interval);
  }, [refresh, intervalMs]);

  return {
    isRefreshing,
    lastRefresh,
    refresh,
  };
};

/**
 * Hook for notification sound/vibration
 */
export const useNotificationAlert = () => {
  const playNotificationSound = useCallback(() => {
    try {
      // Use Web Audio API or fallback to system sound
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      const now = audioContext.currentTime;

      // Create a simple beep sound
      const osc = audioContext.createOscillator();
      const gain = audioContext.createGain();

      osc.connect(gain);
      gain.connect(audioContext.destination);

      osc.frequency.setValueAtTime(800, now);
      osc.frequency.setValueAtTime(600, now + 0.1);
      gain.gain.setValueAtTime(0.3, now);
      gain.gain.setValueAtTime(0, now + 0.1);

      osc.start(now);
      osc.stop(now + 0.1);
    } catch (error) {
      console.error('Error playing notification sound:', error);
    }
  }, []);

  const triggerVibration = useCallback(() => {
    if ('vibrate' in navigator) {
      navigator.vibrate([100, 50, 100]);
    }
  }, []);

  const notify = useCallback((withSound: boolean = true, withVibration: boolean = true) => {
    if (withSound) playNotificationSound();
    if (withVibration) triggerVibration();
  }, [playNotificationSound, triggerVibration]);

  return {
    playNotificationSound,
    triggerVibration,
    notify,
  };
};
