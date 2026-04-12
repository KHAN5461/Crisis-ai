/**
 * Hook for managing offline-first data operations
 */

import { useEffect, useState, useCallback } from 'react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '../firebase';
import { useNetworkStatus, isOnline } from './useNetworkStatus';
import {
  getAllIncidents,
  saveIncidents,
  Incident,
  getSyncStatus,
  SyncStatus,
} from '../lib/indexeddb';
import { syncPendingActions } from '../lib/syncEngine';

export interface OfflineDataState {
  incidents: Incident[];
  loading: boolean;
  error: string | null;
  syncStatus: SyncStatus;
  isRefreshing: boolean;
}

/**
 * Hook to manage offline-first incident data
 */
export function useOfflineData() {
  const networkStatus = useNetworkStatus();
  const [state, setState] = useState<OfflineDataState>({
    incidents: [],
    loading: true,
    error: null,
    syncStatus: { isSyncing: false, pendingCount: 0, errorCount: 0 },
    isRefreshing: false,
  });

  // Load initial data from IndexedDB
  useEffect(() => {
    const loadOfflineData = async () => {
      try {
        const incidents = await getAllIncidents();
        const syncStatus = await getSyncStatus();
        
        setState(prev => ({
          ...prev,
          incidents,
          syncStatus,
          loading: false,
        }));
      } catch (error: any) {
        setState(prev => ({
          ...prev,
          error: error.message || 'Failed to load offline data',
          loading: false,
        }));
      }
    };

    loadOfflineData();
  }, []);

  // Set up real-time Firestore listener when online
  useEffect(() => {
    if (!isOnline() || state.loading) return;

    try {
      const incidentsRef = collection(db, 'incidents');
      const q = query(incidentsRef, where('status', '!=', 'Completed'));

      const unsubscribe = onSnapshot(q, async (snapshot) => {
        const incidents: Incident[] = [];
        
        snapshot.docs.forEach(doc => {
          incidents.push({
            id: doc.id,
            type: doc.data().type || 'Incident',
            description: doc.data().description || '',
            location: doc.data().location || '',
            priority: doc.data().priority || 'MEDIUM',
            status: doc.data().status || 'Pending',
            assignedTo: doc.data().assignedTo,
            timestamp: doc.data().timestamp?.toMillis() || Date.now(),
            syncedAt: Date.now(),
          });
        });

        // Save to IndexedDB for offline access
        await saveIncidents(incidents);

        setState(prev => ({
          ...prev,
          incidents,
          error: null,
        }));
      });

      return unsubscribe;
    } catch (error: any) {
      console.error('[CrisisMesh Offline] Firestore listener error:', error);
      setState(prev => ({
        ...prev,
        error: error.message || 'Failed to sync with Firestore',
      }));
    }
  }, [isOnline(), state.loading]);

  // Trigger sync when coming back online
  useEffect(() => {
    if (!networkStatus.wasOffline || !isOnline()) return;

    const handleSync = async () => {
      setState(prev => ({ ...prev, isRefreshing: true }));
      try {
        await syncPendingActions();
        const syncStatus = await getSyncStatus();
        setState(prev => ({
          ...prev,
          syncStatus,
          isRefreshing: false,
        }));
      } catch (error) {
        console.error('[CrisisMesh Offline] Sync failed:', error);
        setState(prev => ({ ...prev, isRefreshing: false }));
      }
    };

    const timer = setTimeout(handleSync, 500); // Debounce sync
    return () => clearTimeout(timer);
  }, [networkStatus.wasOffline, networkStatus.isOnline]);

  // Listen for manual sync trigger
  useEffect(() => {
    const handleManualSync = async () => {
      if (!isOnline()) {
        setState(prev => ({
          ...prev,
          error: 'Cannot sync while offline',
        }));
        return;
      }

      setState(prev => ({ ...prev, isRefreshing: true }));
      try {
        await syncPendingActions();
        const syncStatus = await getSyncStatus();
        setState(prev => ({
          ...prev,
          syncStatus,
          isRefreshing: false,
        }));
      } catch (error: any) {
        setState(prev => ({
          ...prev,
          error: error.message || 'Sync failed',
          isRefreshing: false,
        }));
      }
    };

    window.addEventListener('sync:manual', handleManualSync as EventListener);
    return () => {
      window.removeEventListener('sync:manual', handleManualSync as EventListener);
    };
  }, []);

  const manualSync = useCallback(() => {
    window.dispatchEvent(new CustomEvent('sync:manual'));
  }, []);

  return {
    ...state,
    networkStatus,
    manualSync,
  };
}

export default useOfflineData;
