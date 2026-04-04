import { initializeApp } from 'firebase/app';
import { getAuth, browserLocalPersistence, setPersistence } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

// Import the Firebase configuration
import firebaseConfigBase from '../firebase-applet-config.json';

// Determine the correct authDomain based on environment
// For production deployments, use the app's own domain to handle OAuth redirects
const getAuthDomain = () => {
  // Check if we're in a browser environment
  if (typeof window !== 'undefined') {
    const currentHost = window.location.hostname;
    
    // List of known deployment domains that should use themselves as authDomain
    const deploymentDomains = [
      'crisis-ai-five.vercel.app',
      'ais-dev-3znct5j5p7mrojnb343s3p-274251171185.asia-southeast1.run.app',
      'run.app',
      'vercel.app',
      'v0.dev'
    ];
    
    // Check if current host matches any deployment domain
    const isDeployment = deploymentDomains.some(domain => currentHost.includes(domain));
    
    if (isDeployment) {
      // For deployed apps, try using the Firebase default authDomain
      // The domain must be added to Firebase Console > Authentication > Settings > Authorized domains
      return firebaseConfigBase.authDomain;
    }
  }
  
  // Default to the Firebase project's authDomain
  return firebaseConfigBase.authDomain;
};

const firebaseConfig = {
  ...firebaseConfigBase,
  authDomain: getAuthDomain()
};

// Initialize Firebase SDK
const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfigBase.firestoreDatabaseId);
export const auth = getAuth(app);

// Set auth persistence to LOCAL (survives browser restarts)
setPersistence(auth, browserLocalPersistence).catch((error) => {
  console.error('[CrisisMesh] Failed to set auth persistence:', error);
});
