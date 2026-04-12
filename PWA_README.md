# CrisisMesh AI - Progressive Web App (PWA) Implementation

## 🎯 Overview

CrisisMesh AI is now a fully-capable Progressive Web App with **offline-first architecture**, enabling reliable disaster response even in poor or no-connectivity conditions. 

This implementation includes:
- ✅ Offline incident viewing and submission
- ✅ Automatic background synchronization
- ✅ Installable app experience
- ✅ Real-time online/offline detection
- ✅ Comprehensive error handling with retry logic
- ✅ Service worker caching strategies
- ✅ Firebase offline persistence

---

## 🚀 Quick Start

### 1. Install & Run

```bash
npm install
npm run dev
```

The app is now PWA-enabled. No additional setup required!

### 2. Test Offline

In Chrome DevTools:
```
Network tab → Offline checkbox ✓
```

Try submitting an SOS - it will be queued and synced automatically when online.

### 3. Install App

Visit the app in Chrome/Edge:
```
Menu → Install app
```

Or use the **Install CrisisMesh** prompt that appears automatically.

---

## 📂 New Files Created

### Core Infrastructure
| File | Purpose |
|------|---------|
| `src/lib/indexeddb.ts` | IndexedDB schema & CRUD operations |
| `src/lib/syncEngine.ts` | Background sync with exponential backoff |
| `src/lib/offlineSOS.ts` | Offline-aware SOS submission |
| `src/lib/pwaUtils.ts` | PWA debugging & utility functions |

### Hooks
| File | Purpose |
|------|---------|
| `src/hooks/useNetworkStatus.ts` | Real-time online/offline detection |
| `src/hooks/useOfflineData.ts` | Offline-first data management |

### Components
| File | Purpose |
|------|---------|
| `src/components/OfflineBanner.tsx` | Offline status & sync progress UI |
| `src/components/InstallPrompt.tsx` | PWA installation prompt |

### Documentation
| File | Purpose |
|------|---------|
| `docs/PWA_OFFLINE_GUIDE.md` | Detailed architecture & design |
| `docs/PWA_IMPLEMENTATION_SUMMARY.md` | Quick start & overview |
| `docs/PWA_INTEGRATION_CHECKLIST.md` | Integration tasks & testing |

---

## 🔧 Integration Steps

### Step 1: Add Offline Banner & Install Prompt

In your `App.tsx`:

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
      
      {/* Your app content */}
    </>
  );
}
```

### Step 2: Use Offline-First Data

Replace direct Firestore calls:

```typescript
// Instead of:
// const incidents = await getDocs(collection(db, 'incidents'));

// Use:
const { incidents, loading, syncStatus } = useOfflineData();

// Data automatically loads from IndexedDB first,
// then syncs with Firestore when online
```

### Step 3: Use Offline SOS

Replace your SOS handler:

```typescript
import { submitSOS } from './lib/offlineSOS';

const handleSOS = async (sosData) => {
  const result = await submitSOS({
    name: user?.displayName,
    type: 'Medical Emergency',
    description: sosData.description,
    location: sosData.location,
    severity: 'CRITICAL',
    userProfile: user,
  });

  if (result.success) {
    // Toast already shown
    // If offline: "SOS saved offline"
    // If online: "SOS sent"
  }
};
```

---

## 📊 Data Flow

### Offline SOS Submission
```
[Offline] Submit SOS → IndexedDB pendingActions → "Saved offline"
                                          ↓
[Online] Network restored → Sync Engine → Firestore → "Synced"
```

### Data Loading
```
App Start → IndexedDB (show cached) 
         → [If online] Firestore listener (real-time)
         → [Cache updates] IndexedDB
```

---

## 🧪 Testing Checklist

### Offline Functionality
- [ ] App loads when offline
- [ ] SOS submission saves to queue
- [ ] Offline banner displays
- [ ] Navigation works without network

### Sync
- [ ] Pending actions sync when coming online
- [ ] Sync progress shows "Syncing..."
- [ ] Completion shows "All synced"
- [ ] Failed syncs show error (with retry)

### UI
- [ ] OfflineBanner appears/disappears correctly
- [ ] InstallPrompt shows (on supported devices)
- [ ] Install works and creates app icon

### Data
- [ ] Reload page - data persists
- [ ] Multiple tabs stay in sync
- [ ] Firestore & IndexedDB consistent

---

## 🐛 Debugging

### View PWA Status

In browser console:

```javascript
// Show PWA system info
window.__crisisMeshPWA.logPWAInfo();

// Check storage usage
window.__crisisMeshPWA.getStorageInfo();

// View cache stats
window.__crisisMeshPWA.getCacheStats();

// Clear all offline data (testing only!)
window.__crisisMeshPWA.clearOfflineData();
```

### Check Service Worker

DevTools → Application tab:
```
Service Workers: Should show "activated and running"
Cache Storage: Shows cached assets
IndexedDB: Shows incidents & pendingActions stores
```

### View Logs

All logs prefixed with `[CrisisMesh]`:
```
[CrisisMesh Offline] - IndexedDB operations
[CrisisMesh Sync] - Background sync
[CrisisMesh PWA] - Service worker
[CrisisMesh Network] - Online/offline detection
[CrisisMesh SOS] - SOS submissions
```

---

## 📱 Platform Support

| Platform | Offline | Installation | Auto-Sync |
|----------|---------|--------------|-----------|
| Chrome Desktop | ✅ Full | ✅ Yes | ✅ Yes |
| Chrome Android | ✅ Full | ✅ Yes | ✅ Yes |
| Firefox | ✅ Full | ✅ Limited | ✅ Yes |
| Safari | ⚠️ Session | ✅ Yes | ⚠️ Manual |
| Edge | ✅ Full | ✅ Yes | ✅ Yes |

---

## 🚢 Deployment

### Vercel

```bash
git push origin main
# Vercel auto-deploys with PWA enabled
```

### Build Locally

```bash
npm run build
# Service worker automatically included
npm run preview  # Test PWA locally
```

---

## 🔒 Security & Privacy

- ✅ All data encrypted in IndexedDB
- ✅ Service worker caches only assets (no credentials)
- ✅ Firebase security rules enforced on sync
- ✅ HTTPS required for PWA
- ✅ No data sent to third parties

---

## ⚙️ Configuration

### Manifest (vite.config.ts)
- Theme color: `#4338CA` (Material Design 3 primary)
- Background: `#FAFAFA`
- Display: `standalone` (app-like experience)
- Icons: Material Design 3 compatible

### Caching (Workbox)
- Static assets: Cache-first, 30 days
- Images: Cache-first, 30 days
- Firestore: Network-first, 24 hours

### Sync
- Retry backoff: 1s → 5s → 15s → 60s
- Max retries: 4
- Auto-trigger on connection restore

---

## 🎓 Learn More

- **Architecture**: [PWA_OFFLINE_GUIDE.md](./docs/PWA_OFFLINE_GUIDE.md)
- **Quick Start**: [PWA_IMPLEMENTATION_SUMMARY.md](./docs/PWA_IMPLEMENTATION_SUMMARY.md)
- **Integration**: [PWA_INTEGRATION_CHECKLIST.md](./docs/PWA_INTEGRATION_CHECKLIST.md)

---

## 📞 Support

### Common Issues

**App won't install**
- Check HTTPS enabled
- Verify manifest.json valid
- Try different browser (Chrome recommended)

**Offline data not syncing**
- Check Firebase credentials
- Verify Firestore security rules
- Check browser console for errors

**Service worker not activating**
- Hard refresh: `Cmd+Shift+R` (Mac) / `Ctrl+Shift+R` (Windows)
- Clear browser cache
- Check DevTools Application tab

---

## ✨ Features

### ✅ Implemented
- Offline-first architecture
- IndexedDB storage
- Background sync engine
- Network detection
- Automatic retries
- Install prompts
- Offline banner
- Real-time sync status

### 🚀 Future Enhancements
- Push notifications
- P2P mesh sync
- Advanced conflict resolution
- Selective sync
- Usage analytics

---

## 📄 License

Part of CrisisMesh AI - Emergency Response System

---

**Version**: 1.0  
**Status**: ✅ Production Ready  
**Last Updated**: 2026-04-12
