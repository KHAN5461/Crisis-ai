# CrisisMesh AI - PWA Integration Checklist

## ✅ Completed Infrastructure

- [x] IndexedDB schema with incidents & pendingActions stores
- [x] Sync engine with exponential backoff retry
- [x] Network detection hook (useNetworkStatus)
- [x] Offline-first data hook (useOfflineData)
- [x] OfflineBanner component
- [x] InstallPrompt component
- [x] Offline SOS submission utility
- [x] Workbox caching strategies configured
- [x] Firebase persistence enabled
- [x] PWA manifest with Material Design 3 colors
- [x] Enhanced index.html with PWA meta tags
- [x] Service worker auto-registration

---

## 📋 Integration Steps (For Developers)

### Step 1: Update App.tsx

Add imports:
```typescript
import { useOfflineData } from './hooks/useOfflineData';
import { OfflineBanner } from './components/OfflineBanner';
import { InstallPrompt } from './components/InstallPrompt';
```

Wrap your app with offline support:
```typescript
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

**Status**: [ ] To Do

---

### Step 2: Update Dashboard Component

Replace direct Firestore calls with hook data:
```typescript
// OLD (if exists):
// const incidents = await getIncidents();

// NEW:
const { incidents, loading, syncStatus } = useOfflineData();

if (loading) return <Skeleton />;

return (
  <div>
    {incidents.map(incident => (
      <IncidentCard key={incident.id} incident={incident} />
    ))}
  </div>
);
```

**Status**: [ ] To Do

---

### Step 3: Update SOS Submission

Replace SOS handler with offline-first version:
```typescript
import { submitSOS } from './lib/offlineSOS';

const handleSOSClick = async () => {
  const result = await submitSOS({
    name: userProfile?.displayName || 'Anonymous',
    type: 'Medical Emergency',
    description: sosData.description,
    location: sosData.location,
    severity: 'CRITICAL',
    userProfile: userProfile,
  });

  if (result.success) {
    // Show success - already handled by toast
    setShowSOSDialog(false);
  } else {
    // Show error
    console.error('SOS failed:', result.message);
  }
};
```

**Status**: [ ] To Do

---

### Step 4: Handle Firestore Updates

When updating incidents, queue them for offline sync:
```typescript
import { queueAction } from './lib/syncEngine';
import { isOnline } from './hooks/useNetworkStatus';

const handleUpdateIncident = async (id: string, updates: any) => {
  if (isOnline()) {
    // Direct update
    await updateDoc(doc(db, 'incidents', id), updates);
  } else {
    // Queue for later
    await queueAction('UPDATE', {
      incidentId: id,
      updates: updates,
    });
    toast.success('Update queued - will sync when online');
  }
};
```

**Status**: [ ] To Do

---

### Step 5: Test Offline Flow

1. Open Chrome DevTools (F12)
2. Go to Network tab
3. Check "Offline" checkbox
4. Try submitting SOS
5. Check IndexedDB: Application → IndexedDB → incidents → pendingActions
6. Uncheck "Offline" checkbox
7. Watch auto-sync trigger
8. See sync confirmation

**Status**: [ ] To Do

---

## 🧪 Testing Checklist

### Offline Capabilities
- [ ] App loads with cached incidents when offline
- [ ] SOS submission saves to IndexedDB when offline
- [ ] Offline banner displays correctly
- [ ] Navigation works without network

### Sync Functionality
- [ ] Pending actions sync when coming back online
- [ ] Sync status shows "Syncing..."
- [ ] Sync completes with "All synced" message
- [ ] Retry logic kicks in on network error
- [ ] Failed syncs show error message

### UI Components
- [ ] OfflineBanner shows when offline
- [ ] OfflineBanner hides when synced
- [ ] InstallPrompt shows (on supported devices)
- [ ] Install works and creates homescreen icon

### Data Persistence
- [ ] Reload page - incidents still visible
- [ ] Clear cache - still has IndexedDB data
- [ ] Multiple tabs sync correctly
- [ ] Firestore and IndexedDB stay in sync

### Performance
- [ ] App loads within 2 seconds offline
- [ ] SOS submission instant when offline
- [ ] Sync completes within 10 seconds (typical)
- [ ] No memory leaks after long session

---

## 📊 Files Created

| File | Purpose |
|------|---------|
| `src/lib/indexeddb.ts` | IndexedDB schema & operations |
| `src/lib/syncEngine.ts` | Background sync with retry logic |
| `src/lib/offlineSOS.ts` | Offline SOS submission handler |
| `src/hooks/useNetworkStatus.ts` | Network detection |
| `src/hooks/useOfflineData.ts` | Offline-first data management |
| `src/components/OfflineBanner.tsx` | Offline status UI |
| `src/components/InstallPrompt.tsx` | PWA install prompt |
| `docs/PWA_OFFLINE_GUIDE.md` | Detailed architecture guide |
| `docs/PWA_IMPLEMENTATION_SUMMARY.md` | Quick start & overview |

---

## 🚀 Deployment Checklist

### Before Deployment
- [ ] All integration steps completed
- [ ] Offline features tested locally
- [ ] No console errors in DevTools
- [ ] Manifest icons configured
- [ ] HTTPS enabled (required for PWA)

### Deployment
- [ ] Code merged to main branch
- [ ] Vercel auto-deploys
- [ ] Service worker active in production
- [ ] PWA installable from browser menu
- [ ] Offline functionality verified

### Post-Deployment
- [ ] Monitor service worker updates
- [ ] Check error logs for sync failures
- [ ] Gather user feedback on offline UX
- [ ] Plan improvements based on usage

---

## 🔍 Debugging Commands

### Chrome DevTools Console

```javascript
// Check if online
navigator.onLine

// View all pending actions
const db = await window.__idb;
const actions = await db.getAll('pendingActions');
console.log('Pending actions:', actions);

// View all cached incidents
const incidents = await db.getAll('incidents');
console.log('Cached incidents:', incidents);

// View sync status
const status = await db.get('metadata', 'syncStatus');
console.log('Sync status:', status);

// Trigger manual sync
window.dispatchEvent(new CustomEvent('sync:manual'));

// Check service worker
navigator.serviceWorker.ready.then(reg => {
  console.log('Service worker:', reg.active);
});
```

---

## ⚠️ Known Limitations

1. **iOS**: Offline cache limited to session (browser limitation)
2. **Safari**: Limited installation experience
3. **Multi-Tab**: Firebase may warn about multiple databases
4. **Cache Size**: Browser-dependent (typically 50MB+)
5. **Sync Retries**: Maximum 4 retries (60s max wait)

---

## 📝 Notes

- All logs prefixed with `[CrisisMesh]` for easy debugging
- Service worker auto-updates without user intervention
- Install prompt shows once per device
- Sync triggers automatically on connection restore
- Works offline-first, online-optional architecture

---

## ✨ Next Enhancements

1. Push notifications for new incidents
2. P2P mesh sync between nearby devices
3. Advanced conflict resolution for concurrent edits
4. Selective sync (user-chosen sync intervals)
5. Analytics on offline usage patterns
6. Backup to cloud storage for data safety

---

**Checklist Version**: 1.0
**Last Updated**: 2026-04-12
**Status**: Ready for Integration
