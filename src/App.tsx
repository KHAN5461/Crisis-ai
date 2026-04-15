import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'motion/react';
import { onAuthStateChanged, User, GoogleAuthProvider, signInWithPopup, signInWithRedirect, getRedirectResult, signOut } from 'firebase/auth';
import { 
  collection, 
  onSnapshot, 
  doc, 
  setDoc, 
  updateDoc, 
  addDoc,
  query, 
  orderBy, 
  getDoc,
  where
} from 'firebase/firestore';
import { Toaster } from 'sonner';

import { auth, db } from './firebase';
import { IncidentRequest, Volunteer, OperationType, UserProfile, Notification } from './types';
import { handleFirestoreError } from './lib/errorHandler';
import { Header } from './components/Header';
import { Dashboard } from './components/Dashboard';
import { IncidentForm } from './components/IncidentForm';
import { ResponderPanel } from './components/ResponderPanel';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Onboarding } from './components/Onboarding';
import { UserManagement } from './components/UserManagement';
import { Profile } from './components/Profile';
import { MapView } from './components/MapView';
import { MapSection } from './components/MapSection';
import { MessagingPage } from './components/MessagingPage';
import { SOSDialog } from './components/SOSDialog';
import { Notifications } from './components/Notifications';
import { NotificationPage } from './components/NotificationPage';
import { TeamManagement } from './components/TeamManagement';
import { DynamicFAB } from './components/DynamicFAB';
import { IncidentDetail } from './components/IncidentDetail';
import { FeedbackDialog } from './components/FeedbackDialog';
import { Icon, NavigationBar, Button, Card } from './components/ui/M3Components';

// --- HELPER FUNCTIONS ---
const calculatePriority = (text: string): 'HIGH' | 'MEDIUM' | 'LOW' => {
  const lowerText = text.toLowerCase();
  if (lowerText.includes('bleeding') || lowerText.includes('unconscious') || lowerText.includes('trapped') || lowerText.includes('critical') || lowerText.includes('dying')) return 'HIGH';
  if (lowerText.includes('hungry') || lowerText.includes('water') || lowerText.includes('food') || lowerText.includes('supplies') || lowerText.includes('medicine')) return 'MEDIUM';
  return 'LOW';
};

const simulateMeshDelay = () => {
  const delay = Math.floor(Math.random() * 1500) + 1000;
  return new Promise(resolve => setTimeout(resolve, delay));
};

const generateTicketId = () => {
  return `REQ-${Math.floor(1000 + Math.random() * 9000)}`;
};

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [showSOSDialog, setShowSOSDialog] = useState(false);
  
  const [requests, setRequests] = useState<IncidentRequest[]>([]);
  const [volunteers, setVolunteers] = useState<Volunteer[]>([]);
  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);
  const [authError, setAuthError] = useState<string | null>(null);
  const [selectedIncident, setSelectedIncident] = useState<IncidentRequest | null>(null);
  const [showFeedbackDialog, setShowFeedbackDialog] = useState(false);
  const [showNotificationPage, setShowNotificationPage] = useState(false);
  const [showMessagingPage, setShowMessagingPage] = useState(false);
  const [messagingRecipient, setMessagingRecipient] = useState<{ id: string; name: string } | null>(null);
  const [mapSeverityFilter, setMapSeverityFilter] = useState<'all' | 'critical' | 'warning' | 'normal'>('all');

  // Handle redirect result on page load (for redirect-based sign-in)
  useEffect(() => {
    const handleRedirectResult = async () => {
      // Check if we're returning from a redirect
      const urlParams = new URLSearchParams(window.location.search);
      const hasAuthParams = urlParams.has('apiKey') || urlParams.has('oobCode') || window.location.hash.includes('access_token');
      
      if (hasAuthParams) {
        setIsLoggingIn(true);
      }
      
      try {
        const result = await getRedirectResult(auth);
        if (result?.user) {
          setAuthError(null);
          // Clean up URL params after successful redirect
          if (hasAuthParams) {
            window.history.replaceState({}, document.title, window.location.pathname);
          }
        }
      } catch (error: any) {
        console.error("Redirect result error:", error);
        if (error.code === 'auth/unauthorized-domain') {
          const currentDomain = window.location.hostname;
          setAuthError(
            `Domain "${currentDomain}" is not authorized for authentication. Please add it to Firebase Console > Authentication > Settings > Authorized domains.`
          );
        } else if (error.code === 'auth/popup-closed-by-user') {
          setAuthError('Sign-in was cancelled. Please try again.');
        } else if (error.code) {
          setAuthError(`Authentication failed: ${error.message}`);
        }
      } finally {
        setIsLoggingIn(false);
      }
    };
    handleRedirectResult();
  }, []);

  // Auth Initialization - listens for authentication state changes
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setIsLoggingIn(false);
      if (currentUser) {
        setUser(currentUser);
        
        const hasSeenOnboarding = localStorage.getItem(`onboarding_${currentUser.uid}`);
        if (!hasSeenOnboarding) {
          setShowOnboarding(true);
        }

        const userRef = doc(db, 'users', currentUser.uid);
        try {
          const userDoc = await getDoc(userRef);
          if (!userDoc.exists()) {
            const profile: UserProfile = {
              uid: currentUser.uid,
              email: currentUser.email,
              roles: currentUser.email === 'khanhassan5451@gmail.com' ? ['admin', 'user'] : ['user'],
              lat: null,
              lng: null
            };
            await setDoc(userRef, profile);
            setUserProfile(profile);
          } else {
            setUserProfile(userDoc.data() as UserProfile);
          }
        } catch (error) {
          console.error("Error fetching user profile:", error);
        }
      } else {
        setUser(null);
        setUserProfile(null);
      }
      setIsAuthReady(true);
    });
    return unsubscribe;
  }, []);

  const handleOnboardingComplete = () => {
    if (user) {
      localStorage.setItem(`onboarding_${user.uid}`, 'true');
    }
    setShowOnboarding(false);
  };

  const handleLogin = async () => {
    setIsLoggingIn(true);
    setAuthError(null);
    try {
      const provider = new GoogleAuthProvider();
      // Add scopes for better profile access
      provider.addScope('email');
      provider.addScope('profile');
      
      // Try popup first, fall back to redirect if it fails
      try {
        await signInWithPopup(auth, provider);
      } catch (popupError: any) {
        // Handle specific error codes
        if (popupError.code === 'auth/unauthorized-domain') {
          const currentDomain = window.location.hostname;
          setAuthError(
            `Domain "${currentDomain}" is not authorized for Google Sign-In. Please add it to Firebase Console > Authentication > Settings > Authorized domains.`
          );
          setIsLoggingIn(false);
          return;
        }
        
        // If popup is blocked or closed, try redirect
        if (
          popupError.code === 'auth/popup-blocked' ||
          popupError.code === 'auth/popup-closed-by-user' ||
          popupError.code === 'auth/operation-not-supported-in-this-environment'
        ) {
          console.log("[v0] Falling back to redirect sign-in...");
          await signInWithRedirect(auth, provider);
        } else {
          throw popupError;
        }
      }
    } catch (error: any) {
      console.error("[v0] Login error:", error);
      setAuthError(error.message || 'Failed to sign in. Please try again.');
      setIsLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      setUser(null);
      setUserProfile(null);
      setActiveTab('dashboard');
    } catch (error) {
      console.error("Logout error:", error);
    }
  };

  const isAdmin = userProfile?.roles?.includes('admin') || user?.email === 'khanhassan5451@gmail.com';
  const isResponder = userProfile?.roles?.includes('responder');

  const adminStats = {
    totalUsers: allUsers.length,
    activeResponders: allUsers.filter(u => u.roles?.includes('responder') && u.responderStatus === 'approved').length,
    pendingRequests: requests.filter(r => r.status === 'Pending').length
  };

  // Firestore Listeners
  useEffect(() => {
    if (!isAuthReady || !user) return;

    const testConnection = async () => {
      try {
        const { getDocFromServer } = await import('firebase/firestore');
        await getDocFromServer(doc(db, 'users', user.uid));
      } catch (error) {
        if (error instanceof Error && error.message.includes('the client is offline')) {
          console.error("Please check your Firebase configuration.");
        }
      }
    };
    testConnection();

    const seedResponders = async () => {
      if (!isAdmin) return;
      const volRef = collection(db, 'volunteers');
      const { getDocs } = await import('firebase/firestore');
      const snap = await getDocs(volRef);
      if (snap.empty) {
        await setDoc(doc(db, 'volunteers', 'vol-1'), { name: 'Dr. Sarah Jenkins', role: 'Medical Responder', isAvailable: true, location: 'Sector 4 Base' });
        await setDoc(doc(db, 'volunteers', 'vol-2'), { name: 'Marcus Cole', role: 'Search & Rescue', isAvailable: true, location: 'Downtown Grid' });
        await setDoc(doc(db, 'volunteers', 'vol-3'), { name: 'Elena Rodriguez', role: 'Logistics Coordinator', isAvailable: true, location: 'Central Hub' });
      }
    };
    seedResponders();

    const reqQuery = query(collection(db, 'requests'), orderBy('timestamp', 'desc'));
    const unsubReq = onSnapshot(reqQuery, (snap) => {
      const data = snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as unknown as IncidentRequest));
      setRequests(data);
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'requests'));

    const unsubVols = onSnapshot(collection(db, 'volunteers'), (snap) => {
      const data = snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Volunteer));
      setVolunteers(data);
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'volunteers'));

    let unsubUsers = () => {};
    if (isAdmin) {
      unsubUsers = onSnapshot(collection(db, 'users'), (snap) => {
        const data = snap.docs.map(doc => ({ uid: doc.id, ...doc.data() } as UserProfile));
        setAllUsers(data);
      }, (error) => handleFirestoreError(error, OperationType.LIST, 'users'));
    }

    return () => {
      unsubReq();
      unsubVols();
      unsubUsers();
    };
  }, [isAuthReady, user, isAdmin]);

  // Notifications Subscription
  useEffect(() => {
    if (!user) {
      setNotifications([]);
      return;
    }

    const q = query(
      collection(db, 'notifications'),
      where('userId', '==', user.uid),
      orderBy('timestamp', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const notifs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Notification));
      setNotifications(notifs);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'notifications');
    });

    return () => unsubscribe();
  }, [user]);

  // AI Assignment Logic
  useEffect(() => {
    if (!user || !isAdmin || requests.length === 0 || volunteers.length === 0) return;
    
    const pending = requests.filter(r => r.status === 'Pending');
    const available = volunteers.filter(v => v.isAvailable);
    
    if (pending.length === 0 || available.length === 0) return;

    const priorityWeights = { 'HIGH': 3, 'MEDIUM': 2, 'LOW': 1 };
    pending.sort((a, b) => priorityWeights[b.priority] - priorityWeights[a.priority]);

    const assignTask = async () => {
      const targetReq = pending[0];
      const targetVol = available[0];
      
      try {
        await updateDoc(doc(db, 'requests', targetReq.id), {
          status: 'Assigned',
          assignedTo: targetVol.name,
          assignedToId: targetVol.uid || null
        });
        await updateDoc(doc(db, 'volunteers', targetVol.id), {
          isAvailable: false
        });
      } catch (err) {
        console.error("Assignment error:", err);
      }
    };

    const timer = setTimeout(assignTask, 2000);
    return () => clearTimeout(timer);
  }, [requests, volunteers, user]);

  const handleMarkAsRead = useCallback(async (id: string) => {
    try {
      await updateDoc(doc(db, 'notifications', id), { isRead: true });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `notifications/${id}`);
    }
  }, []);

  const handleMarkAllAsRead = useCallback(async () => {
    try {
      const unread = notifications.filter(n => !n.isRead);
      await Promise.all(unread.map(n => updateDoc(doc(db, 'notifications', n.id), { isRead: true })));
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, 'notifications');
    }
  }, [notifications]);

  const handleIncidentSubmit = useCallback(async (formData: any) => {
    if (!user) return;

    await simulateMeshDelay();

    const priority = formData.severity || calculatePriority(formData.description);
    const ticketId = generateTicketId();
    
    const lat = formData.lat || (34.0522 + (Math.random() - 0.5) * 0.1);
    const lng = formData.lng || (-118.2437 + (Math.random() - 0.5) * 0.1);

    try {
      const newRequest: Omit<IncidentRequest, 'id'> = {
        ...formData,
        priority,
        status: 'Pending',
        assignedTo: null,
        timestamp: Date.now(),
        authorId: user.uid,
        lat,
        lng
      };
      await setDoc(doc(db, 'requests', ticketId), newRequest);
      
      const admins = allUsers.filter(u => u.roles?.includes('admin'));
      await Promise.all(admins.map(admin => 
        addDoc(collection(db, 'notifications'), {
          userId: admin.uid,
          title: 'New Incident Reported',
          message: `A new ${priority} priority incident has been reported: ${formData.type}.`,
          type: 'ALERT',
          isRead: false,
          timestamp: Date.now()
        })
      ));

      setActiveTab('dashboard');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `requests/${ticketId}`);
    }
  }, [user]);

  const handleUpdateIncident = useCallback(async (id: string, updates: Partial<IncidentRequest>) => {
    try {
      await updateDoc(doc(db, 'requests', id), updates);
      
      if (updates.assignedToId) {
        const vol = volunteers.find(v => v.uid === updates.assignedToId);
        if (vol) {
          await updateDoc(doc(db, 'volunteers', vol.id), { isAvailable: false });
          
          await addDoc(collection(db, 'notifications'), {
            userId: vol.uid,
            title: 'New Assignment',
            message: `You have been assigned to a new incident.`,
            type: 'INCIDENT',
            isRead: false,
            timestamp: Date.now()
          });
        }
      }

      if (updates.status === 'Completed') {
        const req = requests.find(r => r.id === id);
        if (req && req.authorId) {
          await addDoc(collection(db, 'notifications'), {
            userId: req.authorId,
            title: 'Incident Resolved',
            message: `Your incident report #${id.slice(0, 6)} has been marked as completed.`,
            type: 'SUCCESS',
            isRead: false,
            timestamp: Date.now()
          });
        }
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `requests/${id}`);
    }
  }, [volunteers]);

  const handleToggleAvailability = useCallback(async (vol: Volunteer) => {
    try {
      await updateDoc(doc(db, 'volunteers', vol.id), { isAvailable: !vol.isAvailable });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `volunteers/${vol.id}`);
    }
  }, []);

  const handleUpdateVolunteerStatus = useCallback(async (volId: string, status: 'Active' | 'On Break' | 'Offline', durationMinutes?: number) => {
    try {
      const updates: any = { 
        status,
        isAvailable: status === 'Active'
      };
      if (durationMinutes) {
        updates.statusUntil = Date.now() + durationMinutes * 60000;
      } else {
        updates.statusUntil = null;
      }
      await updateDoc(doc(db, 'volunteers', volId), updates);

      const vol = volunteers.find(v => v.id === volId);
      if (vol && vol.uid) {
        await addDoc(collection(db, 'notifications'), {
          userId: vol.uid,
          title: 'Status Updated',
          message: `Your status has been set to ${status}${durationMinutes ? ` for ${durationMinutes}m` : ''}.`,
          type: 'INFO',
          isRead: false,
          timestamp: Date.now()
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `volunteers/${volId}`);
    }
  }, []);

  const handleCompleteRequest = useCallback(async (id: string) => {
    try {
      const req = requests.find(r => r.id === id);
      await updateDoc(doc(db, 'requests', id), { status: 'Completed' });
      
      if (req?.assignedTo) {
        const vol = volunteers.find(v => v.name === req.assignedTo);
        if (vol) {
          await updateDoc(doc(db, 'volunteers', vol.id), { isAvailable: true });
        }
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `requests/${id}`);
    }
  }, [requests, volunteers]);

  const handleUpdateUserRole = useCallback(async (uid: string, newRole: 'admin' | 'user' | 'responder') => {
    try {
      const userToUpdate = allUsers.find(u => u.uid === uid);
      if (!userToUpdate) return;
      
      const currentRoles = userToUpdate.roles || [];
      let newRoles = [...currentRoles];
      
      if (!newRoles.includes(newRole)) {
        newRoles.push(newRole);
      } else {
        newRoles = [newRole];
      }
      
      await updateDoc(doc(db, 'users', uid), { roles: newRoles });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
    }
  }, [allUsers]);

  const handleApproveResponder = useCallback(async (uid: string, approve: boolean) => {
    try {
      if (approve) {
        const userToApprove = allUsers.find(u => u.uid === uid);
        if (!userToApprove) return;

        const newRoles = [...(userToApprove.roles || [])];
        if (!newRoles.includes('responder')) {
          newRoles.push('responder');
        }

        await updateDoc(doc(db, 'users', uid), { 
          roles: newRoles,
          responderStatus: 'approved'
        });
        
        if (userToApprove) {
          await addDoc(collection(db, 'volunteers'), {
            uid: uid,
            name: userToApprove.displayName || userToApprove.email || 'Responder',
            role: 'Field Responder',
            isAvailable: true,
            location: 'Active'
          });
        }
      } else {
        await updateDoc(doc(db, 'users', uid), { 
          responderStatus: 'rejected'
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
    }
  }, [allUsers]);

  // Notification handlers
  const handleDeleteNotification = useCallback((id: string) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
  }, []);

  const handleClearAllNotifications = useCallback(() => {
    setNotifications([]);
  }, []);

  // Loading State
  if (!isAuthReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--color-background)]">
        <div className="flex flex-col items-center gap-6">
          <div className="w-12 h-12 rounded-full border-4 border-[var(--color-primary-container)] border-t-[var(--color-primary)] animate-spin" />
          <div className="text-center">
            <h1 className="text-lg font-semibold text-[var(--color-on-surface)] mb-1">Authenticating Node...</h1>
            <p className="text-sm text-[var(--color-on-surface-variant)]">Connecting to local CrisisMesh protocol</p>
          </div>
        </div>
      </div>
    );
  }

  // Login Screen
  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[var(--color-background)] via-[var(--color-surface-dim)] to-[var(--color-background)] p-4 relative overflow-hidden">
        {/* Background decorative elements */}
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute -top-40 -right-40 w-80 h-80 bg-[var(--color-primary)]/10 rounded-full blur-3xl"></div>
          <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-[var(--color-primary)]/5 rounded-full blur-3xl"></div>
        </div>

        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5 }}
          className="relative z-10 w-full max-w-md"
        >
          <Card className="p-8 text-center">
            {/* Logo */}
            <motion.div 
              whileHover={{ rotate: 5, scale: 1.05 }}
              className="w-16 h-16 bg-gradient-to-br from-[var(--color-primary)] to-[var(--color-primary-container)] rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-lg"
            >
              <Icon name="sensors" size={32} className="text-white" />
            </motion.div>

            <motion.h1 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="text-3xl font-bold bg-gradient-to-r from-[var(--color-primary)] to-[var(--color-primary-container)] bg-clip-text text-transparent mb-2"
            >
              CrisisMesh AI
            </motion.h1>

            <motion.p 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="text-sm text-[var(--color-on-surface-variant)] mb-8"
            >
              Secure disaster response management. Please sign in to access the local mesh network.
            </motion.p>
            
            {/* Error Message */}
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: authError ? 1 : 0, height: authError ? 'auto' : 0 }}
              transition={{ duration: 0.3 }}
            >
              {authError && (
                <div className="mb-6 p-4 bg-[var(--color-error-container)] rounded-xl text-left border border-[var(--color-error)]/20">
                  <div className="flex items-start gap-3">
                    <Icon name="error" size={20} className="text-[var(--color-error)] flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-medium text-[var(--color-on-error-container)] mb-1">Authentication Error</p>
                      <p className="text-xs text-[var(--color-on-error-container)] opacity-80">{authError}</p>
                    </div>
                  </div>
                </div>
              )}
            </motion.div>
            
            {/* Sign In Button */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="space-y-3"
            >
              <Button
                variant="filled"
                icon="login"
                onClick={handleLogin}
                loading={isLoggingIn}
                className="w-full text-base font-semibold"
                disabled={isLoggingIn}
              >
                {isLoggingIn ? 'Signing in...' : 'Sign in with Google'}
              </Button>

              {/* Terms Text */}
              <p className="text-xs text-[var(--color-outline)]">
                By signing in, you agree to the local protocol terms of service.
              </p>
            </motion.div>

            {/* Status Indicator */}
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.4 }}
              className="mt-8 pt-6 border-t border-[var(--color-outline-variant)]"
            >
              <div className="flex items-center justify-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[var(--color-success)] animate-pulse"></span>
                <span className="text-xs text-[var(--color-on-surface-variant)]">Network Status: Connected</span>
              </div>
            </motion.div>
          </Card>
        </motion.div>
      </div>
    );
  }

  const navItems = [
    { id: 'dashboard', icon: 'dashboard', label: 'Dashboard' },
    { id: 'map', icon: 'map', label: 'Map' },
    { id: 'messages', icon: 'chat', label: 'Messages' },
    { id: 'request', icon: 'report', label: 'Report' },
    { id: 'team', icon: 'group', label: 'Team' },
    { id: 'profile', icon: 'account_circle', label: 'Profile' },
  ];

  return (
    <ErrorBoundary>
      <Toaster position="top-right" />
      <div className="min-h-screen bg-[var(--color-background)] text-[var(--color-on-background)] font-sans pb-24 md:pb-0 flex flex-col">
        <Header 
          activeTab={activeTab} 
          setActiveTab={setActiveTab} 
          user={user} 
          isAdmin={isAdmin} 
          isResponder={isResponder}
          notifications={notifications}
          onMarkAsRead={handleMarkAsRead}
          onMarkAllAsRead={handleMarkAllAsRead}
          onShowFeedback={() => setShowFeedbackDialog(true)}
          onShowNotifications={() => setShowNotificationPage(true)}
        />

        {showOnboarding && <Onboarding onComplete={handleOnboardingComplete} />}
        
        {/* Dynamic FAB - Context-aware floating action button */}
        <DynamicFAB
          screenContext={
            activeTab === 'dashboard' ? 'home' :
            activeTab === 'map' ? 'map' :
            activeTab === 'messages' ? 'messages' :
            activeTab === 'team' ? 'team' :
            activeTab === 'profile' ? 'profile' :
            selectedIncident ? 'incident' : 'default'
          }
          userRole={isAdmin ? 'admin' : isResponder ? 'responder' : 'user'}
          onSOSClick={() => setShowSOSDialog(true)}
          onAIAssistClick={() => {
            // TODO: Implement AI Assist feature
            console.log('AI Assist clicked');
          }}
          onNewIncidentClick={() => setActiveTab('request')}
          onSeverityFilterChange={setMapSeverityFilter}
          currentSeverityFilter={mapSeverityFilter}
          onAssignClick={() => {
            // Open incident assignment UI
            if (selectedIncident) {
              console.log('Assign incident:', selectedIncident.id);
            }
          }}
          onResolveClick={() => {
            if (selectedIncident) {
              handleCompleteRequest(selectedIncident.id);
              setSelectedIncident(null);
            }
          }}
          disabled={showNotificationPage || showMessagingPage}
        />
        
        <FeedbackDialog open={showFeedbackDialog} onClose={() => setShowFeedbackDialog(false)} />
        <IncidentDetail 
          incident={selectedIncident}
          onClose={() => setSelectedIncident(null)}
          onResolve={handleCompleteRequest}
        />
        <SOSDialog 
          open={showSOSDialog}
          onClose={() => setShowSOSDialog(false)}
          onSubmit={handleIncidentSubmit}
          userProfile={userProfile}
        />

        {/* Notification Page Modal */}
        {showNotificationPage && (
          <div className="fixed inset-0 z-50 bg-[var(--color-background)]">
            <NotificationPage 
              notifications={notifications}
              onMarkAsRead={handleMarkAsRead}
              onMarkAllAsRead={handleMarkAllAsRead}
              onDelete={handleDeleteNotification}
              onClearAll={handleClearAllNotifications}
              onBack={() => setShowNotificationPage(false)}
            />
          </div>
        )}

        {/* Messaging Page - Full Screen */}
        {showMessagingPage && (
          <div className="flex-1 overflow-hidden">
            <MessagingPage
              currentUser={userProfile}
              teamMembers={volunteers}
              onBack={() => {
                setShowMessagingPage(false);
                setMessagingRecipient(null);
              }}
              initialRecipientId={messagingRecipient?.id}
              initialRecipientName={messagingRecipient?.name}
            />
          </div>
        )}

        {/* Map Section - Full Screen when active */}
        {!showNotificationPage && !showMessagingPage && activeTab === 'map' && (
          <div className="flex-1 overflow-hidden">
            <MapSection 
              requests={requests} 
              onComplete={handleCompleteRequest}
              onOpenSOSForm={() => setShowSOSDialog(true)}
              onSelectIncident={setSelectedIncident}
              severityFilter={mapSeverityFilter}
            />
          </div>
        )}

        {/* Main Content */}
        {!showNotificationPage && !showMessagingPage && activeTab !== 'map' && (
          <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 overflow-y-auto">
          {activeTab === 'dashboard' && (
            <Dashboard 
              requests={requests} 
              volunteers={volunteers}
              onComplete={handleCompleteRequest} 
              onUpdateIncident={handleUpdateIncident}
              userProfile={userProfile} 
              stats={adminStats}
              onSelectIncident={setSelectedIncident}
            />
          )}
          {activeTab === 'messages' && (
            <div className="h-full -mx-4 sm:-mx-6 -my-6">
              <MessagingPage
                currentUser={userProfile}
                teamMembers={volunteers}
                onBack={() => setActiveTab('dashboard')}
              />
            </div>
          )}
          {activeTab === 'request' && <IncidentForm onSubmit={handleIncidentSubmit} userProfile={userProfile} />}
          {activeTab === 'team' && (
            <TeamManagement 
              volunteers={volunteers}
              onSendMessage={(memberId, memberName) => {
                setMessagingRecipient({ id: memberId, name: memberName });
                setShowMessagingPage(true);
              }}
            />
          )}
          {activeTab === 'profile' && userProfile && <Profile user={userProfile} onLogout={handleLogout} />}
          {activeTab === 'users' && (isAdmin || isResponder) && (
            <UserManagement 
              users={allUsers} 
              onUpdateRole={handleUpdateUserRole} 
              onApproveResponder={handleApproveResponder} 
              isAdmin={isAdmin}
            />
          )}
        </main>
        )}

        {/* Mobile Navigation */}
        {!showNotificationPage && !showMessagingPage && (
          <div className="md:hidden fixed bottom-0 left-0 right-0 bg-[var(--color-surface)] border-t border-[var(--color-outline-variant)] z-50">
            <NavigationBar
              items={navItems}
              activeId={activeTab}
              onChange={(tabId) => {
                setActiveTab(tabId);
                // Reset messaging recipient when changing tabs
                setMessagingRecipient(null);
              }}
            />
          </div>
        )}
      </div>
    </ErrorBoundary>
  );
}
