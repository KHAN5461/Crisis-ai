/**
 * PWA Utility Functions
 */

import { Workbox } from 'workbox-window';

/**
 * Register service worker with update notifications
 */
export function setupServiceWorkerUpdates() {
  if (!('serviceWorker' in navigator)) {
    console.log('[CrisisMesh PWA] Service workers not supported');
    return;
  }

  const wb = new Workbox('/sw.js');

  // Listen for new service worker
  wb.addEventListener('controlling', () => {
    console.log('[CrisisMesh PWA] Service worker controlling');
    window.location.reload();
  });

  wb.register().then(reg => {
    console.log('[CrisisMesh PWA] Service worker registered:', reg);
  }).catch(error => {
    console.error('[CrisisMesh PWA] Service worker registration failed:', error);
  });
}

/**
 * Check if PWA is running in standalone mode (installed)
 */
export function isInstalledPWA(): boolean {
  if (typeof window === 'undefined') return false;
  
  return (
    (window.navigator as any).standalone === true ||
    window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: fullscreen)').matches
  );
}

/**
 * Request notification permission (for push notifications)
 */
export async function requestNotificationPermission(): Promise<NotificationPermission> {
  if (!('Notification' in window)) {
    console.warn('[CrisisMesh PWA] Notifications not supported');
    return 'denied';
  }

  if (Notification.permission === 'granted') {
    return 'granted';
  }

  if (Notification.permission !== 'denied') {
    const permission = await Notification.requestPermission();
    console.log('[CrisisMesh PWA] Notification permission:', permission);
    return permission;
  }

  return 'denied';
}

/**
 * Send a test notification
 */
export function sendTestNotification(title: string, options?: NotificationOptions) {
  if (Notification.permission === 'granted') {
    new Notification(title, {
      icon: '/icon.svg',
      badge: '/icon.svg',
      ...options,
    });
  }
}

/**
 * Get storage estimate
 */
export async function getStorageInfo(): Promise<{
  usage: number;
  quota: number;
  percent: number;
}> {
  if (!navigator.storage?.estimate) {
    return { usage: 0, quota: 0, percent: 0 };
  }

  const estimate = await navigator.storage.estimate();
  return {
    usage: estimate.usage || 0,
    quota: estimate.quota || 0,
    percent: estimate.quota ? (estimate.usage! / estimate.quota) * 100 : 0,
  };
}

/**
 * Log storage info to console
 */
export async function logStorageInfo() {
  try {
    const info = await getStorageInfo();
    const usageMB = (info.usage / (1024 * 1024)).toFixed(2);
    const quotaMB = (info.quota / (1024 * 1024)).toFixed(2);
    console.log(`[CrisisMesh PWA] Storage: ${usageMB}MB / ${quotaMB}MB (${info.percent.toFixed(1)}%)`);
  } catch (error) {
    console.error('[CrisisMesh PWA] Failed to get storage info:', error);
  }
}

/**
 * Clear all offline data (for testing/reset)
 */
export async function clearOfflineData() {
  try {
    // Clear IndexedDB
    const dbNames = await (window as any).indexedDB.databases();
    for (const db of dbNames) {
      if (db.name?.includes('crisis')) {
        (window as any).indexedDB.deleteDatabase(db.name);
      }
    }

    // Clear caches
    const cacheNames = await caches.keys();
    for (const cacheName of cacheNames) {
      await caches.delete(cacheName);
    }

    console.log('[CrisisMesh PWA] Offline data cleared');
  } catch (error) {
    console.error('[CrisisMesh PWA] Error clearing offline data:', error);
  }
}

/**
 * Get cache statistics
 */
export async function getCacheStats(): Promise<{
  caches: number;
  totalSize: number;
}> {
  try {
    const cacheNames = await caches.keys();
    let totalSize = 0;

    for (const cacheName of cacheNames) {
      const cache = await caches.open(cacheName);
      const keys = await cache.keys();
      
      for (const request of keys) {
        const response = await cache.match(request);
        if (response) {
          const blob = await response.blob();
          totalSize += blob.size;
        }
      }
    }

    return {
      caches: cacheNames.length,
      totalSize,
    };
  } catch (error) {
    console.error('[CrisisMesh PWA] Error getting cache stats:', error);
    return { caches: 0, totalSize: 0 };
  }
}

/**
 * Log all PWA info to console
 */
export async function logPWAInfo() {
  console.group('[CrisisMesh PWA] System Info');
  
  console.log('Installed:', isInstalledPWA());
  console.log('Online:', navigator.onLine);
  console.log('Service Workers:', 'serviceWorker' in navigator);
  
  const storage = await getStorageInfo();
  console.log(`Storage: ${(storage.usage / (1024 * 1024)).toFixed(2)}MB / ${(storage.quota / (1024 * 1024)).toFixed(2)}MB`);
  
  const cache = await getCacheStats();
  console.log(`Caches: ${cache.caches} (${(cache.totalSize / (1024 * 1024)).toFixed(2)}MB)`);
  
  console.groupEnd();
}

/**
 * Setup debug panel (shows in console)
 */
export function setupDebugPanel() {
  (window as any).__crisisMeshPWA = {
    getStorageInfo,
    getCacheStats,
    clearOfflineData,
    isInstalledPWA,
    logPWAInfo,
    requestNotificationPermission,
    sendTestNotification,
  };

  console.log('[CrisisMesh PWA] Debug panel available at window.__crisisMeshPWA');
  console.log('[CrisisMesh PWA] Run: window.__crisisMeshPWA.logPWAInfo()');
}

export default {
  setupServiceWorkerUpdates,
  isInstalledPWA,
  requestNotificationPermission,
  sendTestNotification,
  getStorageInfo,
  logStorageInfo,
  clearOfflineData,
  getCacheStats,
  logPWAInfo,
  setupDebugPanel,
};
