# Post-Deployment Verification Plan

## CrisisMesh AI - Authentication Flow Verification
**Deployment URL:** https://crisis-ai-five.vercel.app/

---

## 1. Pre-Verification Checklist

### Firebase Console Configuration
Before testing, ensure the following are configured in [Firebase Console](https://console.firebase.google.com):

- [ ] **Authorized Domains** (Authentication > Settings > Authorized domains):
  - `crisis-ai-five.vercel.app`
  - `localhost` (for local development)
  - Any preview deployment URLs (e.g., `*.vercel.app`)

- [ ] **Sign-in Providers** (Authentication > Sign-in method):
  - Google provider is enabled
  - OAuth consent screen is configured in Google Cloud Console

- [ ] **OAuth Redirect URIs** (Google Cloud Console > APIs & Services > Credentials):
  - `https://crisis-ai-five.vercel.app/__/auth/handler`
  - `https://gen-lang-client-0078750575.firebaseapp.com/__/auth/handler`

---

## 2. Step-by-Step Testing Procedures

### Test Case 1: Fresh User Access (No Session)
**Objective:** Verify login screen appears for unauthenticated users

1. Open an incognito/private browser window
2. Navigate to `https://crisis-ai-five.vercel.app/`
3. **Expected:** Login screen with "CrisisMesh AI" branding and "Sign in with Google" button
4. **Pass Criteria:** No automatic redirect loops, loading spinner resolves within 3 seconds

### Test Case 2: Google Sign-In Flow
**Objective:** Verify Google OAuth popup/redirect works correctly

1. Click "Sign in with Google" button
2. **Expected (Desktop):** Google OAuth popup opens
3. **Expected (Mobile):** Redirects to Google sign-in page
4. Select a Google account
5. **Expected:** Returns to app, dashboard loads
6. **Pass Criteria:** User avatar appears in header, dashboard content loads

### Test Case 3: Session Persistence
**Objective:** Verify authentication persists across page reloads

1. Sign in successfully
2. Close the browser tab (not the entire browser)
3. Open a new tab and navigate to `https://crisis-ai-five.vercel.app/`
4. **Expected:** Dashboard loads immediately without login screen
5. **Pass Criteria:** No login prompt, user session maintained

### Test Case 4: Cross-Tab Session Sync
**Objective:** Verify auth state syncs across browser tabs

1. Sign in on Tab A
2. Open a new Tab B to the same URL
3. **Expected:** Tab B should also be authenticated
4. Sign out on Tab A
5. **Expected:** Tab B should also be signed out (may require refresh)

### Test Case 5: Sign-Out Flow
**Objective:** Verify clean logout with proper redirect

1. Click user avatar in header
2. Click "Sign Out"
3. **Expected:** Redirects to login screen
4. Refresh the page
5. **Expected:** Login screen persists (session cleared)

---

## 3. Technical Troubleshooting Guidelines

### Issue: Infinite Loading Spinner

**Symptoms:**
- Page shows "Authenticating Node..." indefinitely
- `isAuthReady` never becomes `true`

**Diagnostic Steps:**
1. Open browser DevTools (F12) > Console
2. Look for Firebase errors:
   ```
   FirebaseError: Firebase: Error (auth/...)
   ```
3. Check Network tab for failed requests to `firebaseapp.com`

**Fixes:**
- Verify `firebase-applet-config.json` has correct `projectId` and `apiKey`
- Check if Firebase project exists and is active
- Ensure Firestore database exists with correct ID

### Issue: "Unauthorized Domain" Error

**Symptoms:**
- Error message: `Domain "..." is not authorized`
- Sign-in popup closes immediately

**Diagnostic Steps:**
1. Check the exact domain in the error message
2. Compare with Firebase Console authorized domains list

**Fixes:**
```
Firebase Console > Authentication > Settings > Authorized domains
Add: crisis-ai-five.vercel.app
```

### Issue: Popup Blocked

**Symptoms:**
- Nothing happens when clicking "Sign in with Google"
- Browser shows popup blocked icon

**Diagnostic Steps:**
1. Check browser address bar for popup blocker icon
2. Review browser popup settings

**Fixes:**
- The app automatically falls back to redirect-based auth
- User may need to allow popups for the domain
- Redirect flow should work regardless

### Issue: Redirect Loop

**Symptoms:**
- Page continuously refreshes
- URL keeps changing between app and Google

**Diagnostic Steps:**
1. Clear browser cookies and cache
2. Open DevTools > Application > Cookies
3. Check for malformed auth tokens

**Fixes:**
- Clear all site data for the domain
- Clear Firebase IndexedDB data:
  - DevTools > Application > IndexedDB > firebaseLocalStorageDb > Delete database
- Try incognito mode to isolate the issue

### Issue: CORS Errors

**Symptoms:**
- Console shows CORS-related errors
- Network requests to Firebase fail

**Diagnostic Steps:**
1. Check Console for specific CORS error messages
2. Verify the request URL matches authorized domains

**Fixes:**
- Ensure all request domains are in Firebase authorized list
- Check if any browser extensions are interfering

---

## 4. Console Debugging Commands

Run these in browser DevTools Console for diagnostics:

```javascript
// Check current auth state
firebase.auth().currentUser

// Check if auth is initialized
firebase.auth().onAuthStateChanged(user => {
  console.log('Current user:', user?.email || 'Not signed in');
});

// Force sign out (if stuck)
firebase.auth().signOut().then(() => {
  console.log('Signed out successfully');
  window.location.reload();
});

// Check localStorage auth data
console.log('Auth persistence:', localStorage.getItem('firebase:authUser:' + firebaseConfig.apiKey));

// Check IndexedDB
indexedDB.databases().then(dbs => {
  console.log('IndexedDB databases:', dbs);
});
```

---

## 5. Configuration Verification Script

Add this temporary debug component to verify configuration:

```typescript
// Add to App.tsx temporarily for debugging
useEffect(() => {
  console.group('🔍 CrisisMesh Auth Diagnostics');
  console.log('Current hostname:', window.location.hostname);
  console.log('Auth domain configured:', auth.app.options.authDomain);
  console.log('Project ID:', auth.app.options.projectId);
  console.log('Auth state ready:', isAuthReady);
  console.log('Current user:', user?.email || 'None');
  console.groupEnd();
}, [isAuthReady, user]);
```

---

## 6. Quick Fix Checklist

If users report sign-in issues, check these in order:

1. **Firebase Console > Authentication > Settings > Authorized domains**
   - Add the exact deployment URL (no trailing slash)

2. **Google Cloud Console > OAuth consent screen**
   - Ensure app is not in "Testing" mode with limited test users
   - Or add affected users to test user list

3. **Firebase Console > Authentication > Sign-in method**
   - Verify Google provider shows as "Enabled"

4. **Vercel Environment Variables**
   - Ensure no conflicting Firebase config overrides

5. **Browser-specific issues**
   - Test in incognito mode
   - Try a different browser
   - Disable browser extensions

---

## 7. Post-Fix Verification

After applying any fix:

1. Wait 2-3 minutes for DNS/CDN propagation
2. Clear browser cache (Ctrl+Shift+R or Cmd+Shift+R)
3. Test in incognito mode first
4. Run through Test Cases 1-5 above
5. Test on both desktop and mobile browsers

---

## 8. Support Escalation

If issues persist after following this guide:

1. Collect browser console logs (full output)
2. Collect Network tab HAR file
3. Note exact browser version and OS
4. Document exact steps to reproduce
5. Check Firebase Console > Authentication > Usage for failed attempts
