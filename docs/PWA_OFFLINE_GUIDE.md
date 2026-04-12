# CrisisMesh AI - Progressive Web App (PWA) Implementation Guide

## Overview

This document outlines the complete offline-first PWA implementation for CrisisMesh AI, enabling reliable disaster response even in poor or no-connectivity conditions.

---

## Architecture

```
┌─────────────────────────────────────────┐
│         User Interface Layer            │
│  (React Components + Material Design 3) │
└──────────────┬──────────────────────────┘
               │
┌──────────────▼──────────────────────────┐
│      Offline-First Data Layer           │
│  (useOfflineData, useNetworkStatus)     │
└──────────────┬──────────────────────────┘
               │
┌──────────────▼──────────────────────────┐
│  IndexedDB Storage (incidents, queue)   │
│  + Sync Engine (background sync)        │
└──────────────┬──────────────────────────┘
               │
┌──────────────▼──────────────────────────┐
│  Service Worker (Workbox)               │
│  - Caching strategies                   │
│  - Offline fallback                     │
│  - Background sync                      │
└──────────────┬──────────────────────────┘
               │
┌──────────────▼──────────────────────────┐
│      Firebase (Source of Truth)         │
│  - Firestore (incidents)                │
│  - Authentication                       │
└─────────────────────────────────────────┘
```

---

## Components & Files

### 1. **IndexedDB Storage** (`src/lib/indexeddb.ts`)

**Purpose**: Local data persistence across app sessions

**Stores**:
- `incidents`: Cached incident data
- `pendingActions`: Offline actions queued for sync
- `metadata`: Sync status and timestamps

**Key Functions**:
```typescript
initDB()                    // Initialize database
saveIncident(incident)      // Cache single incident
saveIncidents(incidents)    // Batch save incidents
getAllIncidents()           // Load all cached incidents
addPendingAction(action)    // Queue action for sync
getPendingActions()         // Get all pending actions
syncPendingActions()        // Trigger sync
```

### 2. **Sync Engine** (`src/lib/syncEngine.ts`)

**Purpose**: Background synchronization of offline changes

**Features**:
- Exponential backoff retry logic (1s → 5s → 15s → 60s)
- Support for multiple action types (SOS, UPDATE, ASSIGN, RESOLVE)
- Automatic error handling and retry management

**Key Functions**:
```typescript
syncPendingActions()        // Sync all pending actions
queueAction(type, payload)  // Queue action for later sync
```

### 3. **Network Detection Hook** (`src/hooks/useNetworkStatus.ts`)

**Purpose**: Track connectivity status in real-time

**Returns**:
```typescript
{
  isOnline: boolean,        // Current connection status
  wasOffline: boolean,      // Was offline at any point
  connectionType: string    // Network type (wifi, 4g, etc.)
}
```

### 4. **Offline Data Hook** (`src/hooks/useOfflineData.ts`)

**Purpose**: Manage offline-first data flow

**Features**:
- Loads data from IndexedDB first
- Syncs with Firestore when online
- Automatic retry on connection restore
- Manual sync trigger support

**Returns**:
```typescript
{
  incidents: Incident[],
  loading: boolean,
  error: string | null,
  syncStatus: SyncStatus,
  isRefreshing: boolean,
  networkStatus: NetworkStatus,
  manualSync: () => void
}
```

### 5. **UI Components**

#### **OfflineBanner** (`src/components/OfflineBanner.tsx`)
- Shows when offline
- Displays sync status in real-time
- Auto-hide when all synced

#### **InstallPrompt** (`src/components/InstallPrompt.tsx`)
- Shows install prompt on supported devices
- One-click installation
- Persistent dismissal

---

## Data Flow

### Online Incident Submission
```
User submits incident
         ↓
Firebase Firestore (direct save)
         ↓
IndexedDB (cache)
         ↓
UI confirmation
```

### Offline Incident Submission
```
User submits incident
         ↓
IndexedDB (pending queue)
         ↓
UI: "Saved offline"
         ↓
[Connection restored]
         ↓
Sync Engine: Process queue
         ↓
Firebase Firestore (batch sync)
         ↓
IndexedDB (mark as synced)
         ↓
UI: "Synced successfully"
```

### Data Loading
```
App loads
         ↓
IndexedDB (show cached data)
         ↓
[If online]
         ↓
Firestore listener (real-time updates)
         ↓
IndexedDB (update cache)
         ↓
UI (show updated data)
```

---

## Caching Strategies (Workbox)

### Static Assets (Cache First)
- **Files**: `.js`, `.css`, `.woff2`
- **Cache Duration**: 30 days
- **Strategy**: Serve from cache, fallback to network
- **Max Entries**: 60

### Images (Cache First)
- **Files**: `.png`, `.jpg`, `.jpeg`, `.svg`, `.gif`, `.webp`
- **Cache Duration**: 30 days
- **Strategy**: Serve from cache, fallback to network
- **Max Entries**: 50

### Firestore API (Network First)
- **Endpoint**: `https://firestore.googleapis.com/`
- **Cache Duration**: 24 hours
- **Strategy**: Try network first, fallback to cache
- **Max Entries**: 100

### Navigation (Fallback)
- **Type**: All HTML navigation requests
- **Fallback**: Served from cache or app shell
- **Enables**: Offline-capable SPA navigation

---

## Offline SOS Submission Flow

### Step 1: User Initiates SOS

```typescript
// In MapView or IncidentForm
const handleSOSSubmit = async (sosData) => {
  if (isOnline()) {
    // Direct submission
    await submitToFirestore(sosData);
  } else {
    // Queue for later
    await queueAction('SOS', sosData);
    showToast('SOS saved offline - will send when online');
  }
};
```

### Step 2: Background Sync Processes Queue

```typescript
// In sync engine (triggered on network restore)
const pendingActions = await getPendingActions();
for (const action of pendingActions) {
  try {
    await submitToFirestore(action.payload);
    await removePendingAction(action.id);
  } catch (error) {
    // Retry with backoff
    await retryWithBackoff(action);
  }
}
```

### Step 3: User Gets Feedback

```typescript
// UI shows:
- "Saving offline..." (during submission)
- "Syncing 2 actions..." (when online)
- "All changes synced" (after completion)
```

---

## Integration with App

### 1. Update App.tsx to Use Offline Hooks

```typescript
import { useOfflineData } from './hooks/useOfflineData';
import { OfflineBanner } from './components/OfflineBanner';
import { InstallPrompt } from './components/InstallPrompt';

export function App() {
  const { incidents, loading, syncStatus, networkStatus } = useOfflineData();

  return (
    <>
      <OfflineBanner isOnline={networkStatus.isOnline} syncStatus={syncStatus} />
      <InstallPrompt />
      
      {/* Rest of app */}
    </>
  );
}
```

### 2. Update SOS Submission

```typescript
import { queueAction } from './lib/syncEngine';
import { isOnline } from './hooks/useNetworkStatus';

const handleSOSSubmit = async (data) => {
  if (isOnline()) {
    await submitDirectly(data);
  } else {
    await queueAction('SOS', data);
    toast.success('SOS saved offline - will sync later');
  }
};
```

### 3. Use Cached Data

```typescript
import { useOfflineData } from './hooks/useOfflineData';

const Dashboard = () => {
  const { incidents, loading, networkStatus } = useOfflineData();

  if (loading) return <Skeleton />;

  return (
    <div>
      {!networkStatus.isOnline && (
        <p>Showing cached data from {lastSyncTime}</p>
      )}
      {incidents.map(incident => (
        <IncidentCard key={incident.id} incident={incident} />
      ))}
    </div>
  );
};
```

---

## Service Worker Features

### Precaching
- All static assets on install
- App shell for instant loading
- Fallback page for navigation

### Runtime Caching
- Network-first for API calls
- Cache-first for assets
- Stale-while-revalidate pattern

### Background Sync
- Queued actions sync on connection
- Automatic retry with exponential backoff
- Failure notifications

---

## PWA Manifest

Located in `vite.config.ts`:

```json
{
  "name": "CrisisMesh AI",
  "short_name": "CrisisMesh",
  "theme_color": "#4338CA",
  "background_color": "#FAFAFA",
  "display": "standalone",
  "start_url": "/",
  "scope": "/",
  "orientation": "portrait-primary",
  "categories": ["emergency", "disaster", "response"]
}
```

---

## Installation & Deployment

### Development
```bash
npm install  # Install dependencies (includes idb, workbox)
npm run dev  # Service worker auto-registered in dev
```

### Production Build
```bash
npm run build  # Builds with service worker
npm run preview  # Test PWA locally
```

### Deploy to Vercel
```bash
git push origin main
# Vercel auto-deploys with PWA assets
```

---

## Testing Offline Functionality

### Chrome DevTools

1. **Simulate Offline**:
   - DevTools → Network → Offline checkbox
   - Try submitting incident
   - Should queue for later

2. **Test Service Worker**:
   - DevTools → Application → Service Workers
   - Check "Offline" checkbox
   - Navigate pages offline

3. **Check Cache**:
   - DevTools → Application → Cache Storage
   - View cached assets

### Real Device

1. Install app (add to homescreen)
2. Enable airplane mode
3. Try SOS submission
4. Disable airplane mode
5. Watch sync complete

---

## Monitoring & Debugging

### Console Logs

```typescript
// All logs prefixed with [CrisisMesh]
console.log('[CrisisMesh Offline] IndexedDB initialized');
console.log('[CrisisMesh Sync] Starting sync...');
console.log('[CrisisMesh PWA] Update available');
console.log('[CrisisMesh Network] Back online');
```

### Network Tab

Shows which requests are served from cache vs network

### Application Tab

- Verify service worker active
- Check cached assets
- Inspect IndexedDB stores

---

## Limitations & Considerations

1. **Multi-Tab Sync**: Firebase offline persistence may warn with multiple tabs
2. **Cache Size**: Browser-dependent (typically 50MB+)
3. **Sync Retries**: Max 4 retries with 60s final delay
4. **Data Conflicts**: Simple last-write-wins strategy
5. **iOS Limitations**: No persistent offline cache on iOS (limited to session)

---

## Future Enhancements

1. **Conflict Resolution**: Implement operational transformation for concurrent edits
2. **Cloud Sync**: Push Notifications when server-side incidents change
3. **Advanced Retry**: Exponential backoff with jitter
4. **Analytics**: Track offline usage patterns
5. **Selective Sync**: User-chosen sync periods
6. **P2P Sync**: Mesh networking between nearby devices

---

## Support & Troubleshooting

### App Won't Install
- Check iOS/Android version requirements
- Verify manifest.json is valid
- Test with HTTPS only

### Offline Data Not Syncing
- Check browser console for errors
- Verify Firebase credentials
- Test network connectivity

### Service Worker Not Activating
- Hard refresh (Cmd+Shift+R)
- Clear browser cache
- Re-visit domain

---

## Resources

- [MDN: Service Workers](https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API)
- [Workbox Documentation](https://developers.google.com/web/tools/workbox)
- [Firebase Offline Persistence](https://firebase.google.com/docs/firestore/manage-data/enable-offline-persistence)
- [Web App Manifest](https://developer.mozilla.org/en-US/docs/Web/Manifest)

---

**Last Updated**: 2026-04-12
**Version**: 1.0
