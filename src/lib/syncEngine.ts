/**
 * Sync Engine for CrisisMesh AI
 * Handles background synchronization of offline actions
 */

import {
  addDoc,
  collection,
  doc,
  setDoc,
  updateDoc,
  Timestamp,
} from 'firebase/firestore';
import { db } from '../firebase';
import {
  getPendingActions,
  removePendingAction,
  setSyncStatus,
  updatePendingActionRetry,
  PendingAction,
} from './indexeddb';

export type SyncActionType = 'SOS' | 'UPDATE' | 'ASSIGN' | 'RESOLVE';

const RETRY_DELAYS = [1000, 5000, 15000, 60000]; // Exponential backoff: 1s, 5s, 15s, 1m
const MAX_RETRIES = RETRY_DELAYS.length;

interface SyncResult {
  success: number;
  failed: number;
  retried: number;
  errors: Array<{ actionId: string; error: string }>;
}

/**
 * Sync all pending actions with Firestore
 */
export async function syncPendingActions(): Promise<SyncResult> {
  console.log('[CrisisMesh Sync] Starting sync...');
  
  const result: SyncResult = {
    success: 0,
    failed: 0,
    retried: 0,
    errors: [],
  };

  try {
    await setSyncStatus({ isSyncing: true });
    
    const pendingActions = await getPendingActions();
    console.log(`[CrisisMesh Sync] Found ${pendingActions.length} pending actions`);

    for (const action of pendingActions) {
      try {
        const success = await processPendingAction(action);
        
        if (success) {
          await removePendingAction(action.id);
          result.success++;
          console.log(`[CrisisMesh Sync] ✓ Synced ${action.type} action`);
        } else {
          // Check if we should retry
          if (action.retries < MAX_RETRIES) {
            await updatePendingActionRetry(action.id, action.retries + 1);
            result.retried++;
            console.log(`[CrisisMesh Sync] ⟳ Retrying ${action.type} action (${action.retries + 1}/${MAX_RETRIES})`);
          } else {
            result.failed++;
            result.errors.push({ actionId: action.id, error: 'Max retries exceeded' });
            console.error(`[CrisisMesh Sync] ✗ Failed ${action.type} action after max retries`);
          }
        }
      } catch (error: any) {
        result.failed++;
        result.errors.push({ 
          actionId: action.id, 
          error: error.message || 'Unknown error' 
        });
        console.error(`[CrisisMesh Sync] ✗ Error processing action:`, error);
      }
    }

    // Update sync status
    await setSyncStatus({
      isSyncing: false,
      lastSyncTime: Date.now(),
      pendingCount: result.retried,
      errorCount: result.failed,
    });

    console.log('[CrisisMesh Sync] Sync complete:', result);
    
  } catch (error) {
    console.error('[CrisisMesh Sync] Fatal sync error:', error);
    await setSyncStatus({ isSyncing: false });
  }

  return result;
}

/**
 * Process individual pending action
 */
async function processPendingAction(action: PendingAction): Promise<boolean> {
  try {
    switch (action.type) {
      case 'SOS':
        return await syncSOSAction(action);
      case 'UPDATE':
        return await syncUpdateAction(action);
      case 'ASSIGN':
        return await syncAssignAction(action);
      case 'RESOLVE':
        return await syncResolveAction(action);
      default:
        console.warn(`[CrisisMesh Sync] Unknown action type: ${action.type}`);
        return false;
    }
  } catch (error) {
    console.error(`[CrisisMesh Sync] Error in ${action.type}:`, error);
    return false;
  }
}

/**
 * Sync SOS incident submission
 */
async function syncSOSAction(action: PendingAction): Promise<boolean> {
  const { payload } = action;
  
  try {
    const incidentsRef = collection(db, 'incidents');
    const docRef = await addDoc(incidentsRef, {
      ...payload,
      type: 'SOS',
      status: 'Pending',
      timestamp: Timestamp.now(),
      createdAt: Timestamp.now(),
      syncedFromOffline: true,
    });
    
    console.log(`[CrisisMesh Sync] SOS synced with ID: ${docRef.id}`);
    return true;
  } catch (error) {
    console.error('[CrisisMesh Sync] SOS sync failed:', error);
    return false;
  }
}

/**
 * Sync incident update
 */
async function syncUpdateAction(action: PendingAction): Promise<boolean> {
  const { payload } = action;
  const { incidentId, updates } = payload;

  try {
    const incidentRef = doc(db, 'incidents', incidentId);
    await updateDoc(incidentRef, {
      ...updates,
      updatedAt: Timestamp.now(),
    });
    
    console.log(`[CrisisMesh Sync] Incident ${incidentId} updated`);
    return true;
  } catch (error) {
    console.error('[CrisisMesh Sync] Update sync failed:', error);
    return false;
  }
}

/**
 * Sync responder assignment
 */
async function syncAssignAction(action: PendingAction): Promise<boolean> {
  const { payload } = action;
  const { incidentId, responderId } = payload;

  try {
    const incidentRef = doc(db, 'incidents', incidentId);
    await updateDoc(incidentRef, {
      assignedTo: responderId,
      status: 'Assigned',
      assignedAt: Timestamp.now(),
    });
    
    console.log(`[CrisisMesh Sync] Incident ${incidentId} assigned`);
    return true;
  } catch (error) {
    console.error('[CrisisMesh Sync] Assign sync failed:', error);
    return false;
  }
}

/**
 * Sync incident resolution
 */
async function syncResolveAction(action: PendingAction): Promise<boolean> {
  const { payload } = action;
  const { incidentId } = payload;

  try {
    const incidentRef = doc(db, 'incidents', incidentId);
    await updateDoc(incidentRef, {
      status: 'Completed',
      completedAt: Timestamp.now(),
    });
    
    console.log(`[CrisisMesh Sync] Incident ${incidentId} resolved`);
    return true;
  } catch (error) {
    console.error('[CrisisMesh Sync] Resolve sync failed:', error);
    return false;
  }
}

/**
 * Queue an action for sync
 */
export async function queueAction(
  type: SyncActionType,
  payload: any
): Promise<string> {
  const actionId = `${type}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  
  const action: PendingAction = {
    id: actionId,
    type,
    payload,
    timestamp: Date.now(),
    retries: 0,
    maxRetries: MAX_RETRIES,
  };

  await addPendingAction(action);
  console.log(`[CrisisMesh Sync] Action queued: ${actionId}`);
  
  return actionId;
}

export { addPendingAction } from './indexeddb';

export default {
  syncPendingActions,
  queueAction,
  RETRY_DELAYS,
  MAX_RETRIES,
};
