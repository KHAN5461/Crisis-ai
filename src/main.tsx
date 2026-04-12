import {StrictMode, useEffect} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { registerSW } from 'virtual:pwa-register';
import { initDB } from './lib/indexeddb';
import { enableIndexedDbPersistence } from 'firebase/firestore';
import { db } from './firebase';

// Register service worker
const updateSW = registerSW({
  onNeedRefresh() {
    // Optional: show a prompt to user
    console.log('[CrisisMesh PWA] Update available');
  },
  onOfflineReady() {
    console.log('[CrisisMesh PWA] App ready for offline use');
  },
});

// Initialize IndexedDB and Firebase persistence
async function initializeOffline() {
  try {
    // Initialize IndexedDB
    await initDB();
    console.log('[CrisisMesh Offline] IndexedDB initialized');

    // Enable Firebase offline persistence
    try {
      await enableIndexedDbPersistence(db);
      console.log('[CrisisMesh Offline] Firebase persistence enabled');
    } catch (error: any) {
      if (error.code === 'failed-precondition') {
        console.warn('[CrisisMesh Offline] Firebase persistence: multiple tabs open');
      } else if (error.code === 'unimplemented') {
        console.warn('[CrisisMesh Offline] Firebase persistence: not supported');
      } else {
        console.error('[CrisisMesh Offline] Firebase persistence error:', error);
      }
    }
  } catch (error) {
    console.error('[CrisisMesh Offline] Initialization failed:', error);
  }
}

// Initialize before rendering
initializeOffline().then(() => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
});

