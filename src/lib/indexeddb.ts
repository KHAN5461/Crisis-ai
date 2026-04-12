/**
 * IndexedDB Schema and Operations for CrisisMesh AI
 * Handles local storage of incidents, pending actions, and sync queue
 */

import { IDBPDatabase, openDB } from 'idb';

export interface Incident {
  id: string;
  type: string;
  description: string;
  location: string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  status: 'Pending' | 'Assigned' | 'Completed';
  assignedTo?: string;
  timestamp: number;
  syncedAt?: number;
}

export interface PendingAction {
  id: string;
  type: 'SOS' | 'UPDATE' | 'ASSIGN' | 'RESOLVE';
  payload: any;
  timestamp: number;
  retries: number;
  maxRetries: number;
  lastRetryTime?: number;
}

export interface SyncStatus {
  isSyncing: boolean;
  lastSyncTime?: number;
  pendingCount: number;
  errorCount: number;
}

const DB_NAME = 'crisis-mesh-ai';
const DB_VERSION = 1;

let db: IDBPDatabase | null = null;

/**
 * Initialize IndexedDB with required stores
 */
export async function initDB(): Promise<IDBPDatabase> {
  if (db) return db;

  db = await openDB(DB_NAME, DB_VERSION, {
    upgrade(db) {
      // Incidents store
      if (!db.objectStoreNames.contains('incidents')) {
        const incidentStore = db.createObjectStore('incidents', { keyPath: 'id' });
        incidentStore.createIndex('timestamp', 'timestamp');
        incidentStore.createIndex('status', 'status');
        incidentStore.createIndex('syncedAt', 'syncedAt');
      }

      // Pending actions queue
      if (!db.objectStoreNames.contains('pendingActions')) {
        const actionStore = db.createObjectStore('pendingActions', { keyPath: 'id' });
        actionStore.createIndex('timestamp', 'timestamp');
        actionStore.createIndex('type', 'type');
        actionStore.createIndex('retries', 'retries');
      }

      // Metadata (sync status, last sync times)
      if (!db.objectStoreNames.contains('metadata')) {
        db.createObjectStore('metadata', { keyPath: 'key' });
      }
    },
  });

  return db;
}

/**
 * Save incident to IndexedDB
 */
export async function saveIncident(incident: Incident): Promise<void> {
  const database = await initDB();
  incident.syncedAt = Date.now();
  await database.put('incidents', incident);
}

/**
 * Batch save incidents
 */
export async function saveIncidents(incidents: Incident[]): Promise<void> {
  const database = await initDB();
  const tx = database.transaction('incidents', 'readwrite');
  for (const incident of incidents) {
    incident.syncedAt = Date.now();
    await tx.store.put(incident);
  }
  await tx.done;
}

/**
 * Get all incidents from IndexedDB
 */
export async function getAllIncidents(): Promise<Incident[]> {
  const database = await initDB();
  return await database.getAll('incidents');
}

/**
 * Get incident by ID
 */
export async function getIncident(id: string): Promise<Incident | undefined> {
  const database = await initDB();
  return await database.get('incidents', id);
}

/**
 * Add pending action to queue
 */
export async function addPendingAction(action: PendingAction): Promise<void> {
  const database = await initDB();
  await database.put('pendingActions', action);
}

/**
 * Get all pending actions
 */
export async function getPendingActions(): Promise<PendingAction[]> {
  const database = await initDB();
  return await database.getAll('pendingActions');
}

/**
 * Get pending actions by type
 */
export async function getPendingActionsByType(type: string): Promise<PendingAction[]> {
  const database = await initDB();
  return await database.getAllFromIndex('pendingActions', 'type', type);
}

/**
 * Remove pending action after successful sync
 */
export async function removePendingAction(id: string): Promise<void> {
  const database = await initDB();
  await database.delete('pendingActions', id);
}

/**
 * Update pending action retry count
 */
export async function updatePendingActionRetry(id: string, retries: number): Promise<void> {
  const database = await initDB();
  const action = await database.get('pendingActions', id);
  if (action) {
    action.retries = retries;
    action.lastRetryTime = Date.now();
    await database.put('pendingActions', action);
  }
}

/**
 * Get sync status metadata
 */
export async function getSyncStatus(): Promise<SyncStatus> {
  const database = await initDB();
  const metadata = await database.get('metadata', 'syncStatus');
  
  if (!metadata) {
    return {
      isSyncing: false,
      pendingCount: 0,
      errorCount: 0,
    };
  }

  return metadata;
}

/**
 * Update sync status
 */
export async function setSyncStatus(status: Partial<SyncStatus>): Promise<void> {
  const database = await initDB();
  const current = await getSyncStatus();
  const updated = { key: 'syncStatus', ...current, ...status };
  await database.put('metadata', updated);
}

/**
 * Clear all data (for testing or reset)
 */
export async function clearAllData(): Promise<void> {
  const database = await initDB();
  await database.clear('incidents');
  await database.clear('pendingActions');
}

/**
 * Delete incident
 */
export async function deleteIncident(id: string): Promise<void> {
  const database = await initDB();
  await database.delete('incidents', id);
}

export default {
  initDB,
  saveIncident,
  saveIncidents,
  getAllIncidents,
  getIncident,
  addPendingAction,
  getPendingActions,
  getPendingActionsByType,
  removePendingAction,
  updatePendingActionRetry,
  getSyncStatus,
  setSyncStatus,
  clearAllData,
  deleteIncident,
};
