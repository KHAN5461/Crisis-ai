/**
 * Hook for detecting network connectivity status
 */

import { useEffect, useState } from 'react';

export interface NetworkStatus {
  isOnline: boolean;
  wasOffline: boolean;
  connectionType?: string;
}

/**
 * Custom hook to detect and track network status
 * Provides isOnline state and triggers sync when connection is restored
 */
export function useNetworkStatus(): NetworkStatus {
  const [status, setStatus] = useState<NetworkStatus>({
    isOnline: typeof navigator !== 'undefined' ? navigator.onLine : true,
    wasOffline: false,
    connectionType: getConnectionType(),
  });

  useEffect(() => {
    const handleOnline = () => {
      console.log('[CrisisMesh] Back online - triggering sync');
      setStatus(prev => ({
        isOnline: true,
        wasOffline: true,
        connectionType: getConnectionType(),
      }));
      
      // Dispatch custom event for sync trigger
      window.dispatchEvent(new CustomEvent('network:online'));
    };

    const handleOffline = () => {
      console.log('[CrisisMesh] Network offline');
      setStatus(prev => ({
        isOnline: false,
        wasOffline: true,
        connectionType: getConnectionType(),
      }));
      
      window.dispatchEvent(new CustomEvent('network:offline'));
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return status;
}

/**
 * Get connection type from navigator
 */
function getConnectionType(): string {
  if (typeof navigator === 'undefined') return 'unknown';
  
  const connection = (navigator as any).connection || (navigator as any).mozConnection || (navigator as any).webkitConnection;
  if (connection) {
    return connection.effectiveType || connection.type;
  }
  
  return navigator.onLine ? 'online' : 'offline';
}

/**
 * Helper to check if device is online
 */
export function isOnline(): boolean {
  return typeof navigator !== 'undefined' && navigator.onLine;
}

/**
 * Helper to check if device is offline
 */
export function isOffline(): boolean {
  return !isOnline();
}

export default useNetworkStatus;
