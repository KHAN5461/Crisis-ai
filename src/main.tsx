import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { initDB } from './lib/indexeddb';
import { enableIndexedDbPersistence } from 'firebase/firestore';
import { db } from './firebase';
import { initA11yStyles, skipLink } from './lib/a11y';

// Register service worker at runtime (production only)
function registerServiceWorker() {
  if ('serviceWorker' in navigator && import.meta.env.PROD) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js')
        .then((registration) => {
          console.log('[CrisisMesh PWA] Service worker registered:', registration.scope);
          
          registration.addEventListener('updatefound', () => {
            console.log('[CrisisMesh PWA] Update available');
          });
        })
        .catch((error) => {
          console.error('[CrisisMesh PWA] Service worker registration failed:', error);
        });
    });
  }
}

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

// Register service worker
registerServiceWorker();

// Initialize accessibility features
initA11yStyles();
skipLink.addSkipLink('main-content');

// Initialize offline support and render app
initializeOffline().then(() => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
});

