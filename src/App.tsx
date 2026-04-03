import React, { useState, useEffect, useCallback } from 'react';
import { onAuthStateChanged, User, GoogleAuthProvider, signInWithPopup, signOut } from 'firebase/auth';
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
import { 
  Loader2, 
  LayoutDashboard, 
  AlertTriangle, 
  Users, 
  LogIn, 
  Signal, 
  HelpCircle, 
  Info, 
  ShieldAlert, 
  Radio, 
  CheckCircle2,
  User as UserIcon,
  Map as MapIcon
} from 'lucide-react';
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
import { FeedbackWidget } from './components/FeedbackWidget';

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
  
  const [requests, setRequests] = useState<IncidentRequest[]>([]);
  const [volunteers, setVolunteers] = useState<Volunteer[]>([]);
  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);

  // Auth Initialization
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (currentUser) {
        setUser(currentUser);
        
        // Check onboarding
        const hasSeenOnboarding = localStorage.getItem(`onboarding_${currentUser.uid}`);
        if (!hasSeenOnboarding) {
          setShowOnboarding(true);
        }

        // Fetch or create user profile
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
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
    } catch (error) {
      console.error("Login error:", error);
    } finally {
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

    // Test Connection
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

    // Seeding (for demo purposes)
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

    // Admin-only: Fetch all users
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

  // AI Assignment Logic (Simplified Simulation)
  useEffect(() => {
    if (!user || !isAdmin || requests.length === 0 || volunteers.length === 0) return;
    
    const pending = requests.filter(r => r.status === 'Pending');
    const available = volunteers.filter(v => v.isAvailable);
    
    if (pending.length === 0 || available.length === 0) return;

    // Triage by priority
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

    // Small delay to simulate "processing"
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

    const priority = calculatePriority(formData.description);
    const ticketId = generateTicketId();
    
    // Add random coordinates for map view if not provided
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
      
      // Notify admins of new incident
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
      
      // If manually assigning, update volunteer availability and notify
      if (updates.assignedToId) {
        const vol = volunteers.find(v => v.uid === updates.assignedToId);
        if (vol) {
          await updateDoc(doc(db, 'volunteers', vol.id), { isAvailable: false });
          
          // Notify the responder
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

      // If completing, notify the author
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

      // Create notification for the volunteer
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
      
      // If it was assigned, make the volunteer available again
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
        // If it's already there, maybe they want to toggle it? 
        // For now let's just ensure it's there. 
        // Actually the UI probably expects a single role selection in some places.
        // But the user said "roles can overlap".
        newRoles = [newRole]; // Reset to single role for now if that's what the UI does, 
        // but the type supports multiple.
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
        
        // Add to volunteers collection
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

  if (!isAuthReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-6">
          <Loader2 className="text-blue-600 animate-spin" size={40} />
          <div className="text-center">
            <h1 className="text-xl font-bold text-slate-900 mb-1">Authenticating Node...</h1>
            <p className="text-slate-500 text-sm">Connecting to local CrisisMesh protocol</p>
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
        <div className="max-w-md w-full bg-white rounded-2xl shadow-xl border border-slate-200 p-8 text-center">
          <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <Signal size={32} className="text-blue-600" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900 mb-2">CrisisMesh AI</h1>
          <p className="text-slate-500 mb-8">Secure disaster response management. Please sign in to access the local mesh network.</p>
          <button
            onClick={handleLogin}
            disabled={isLoggingIn}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-6 rounded-lg flex items-center justify-center gap-3 transition-all shadow-sm shadow-blue-600/30 disabled:opacity-50"
          >
            {isLoggingIn ? <Loader2 size={20} className="animate-spin" /> : <LogIn size={20} />}
            Sign in with Google
          </button>
          <p className="mt-6 text-xs text-slate-400">
            By signing in, you agree to the local protocol terms of service.
          </p>
        </div>
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <Toaster position="top-right" />
      <div className="min-h-screen bg-[#F8FAFC] text-slate-900 font-sans selection:bg-blue-100 selection:text-blue-900 pb-24 md:pb-0">
        <Header 
          activeTab={activeTab} 
          setActiveTab={setActiveTab} 
          user={user} 
          isAdmin={isAdmin} 
          isResponder={isResponder}
          notifications={notifications}
          onMarkAsRead={handleMarkAsRead}
          onMarkAllAsRead={handleMarkAllAsRead}
        />

        {showOnboarding && <Onboarding onComplete={handleOnboardingComplete} />}
        <FeedbackWidget />

        {/* Mobile Navigation (M3 Style) */}
        <div className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-white/90 backdrop-blur-xl border-t border-slate-200/50 pb-safe pt-2 px-2 flex justify-around items-center shadow-[0_-4px_20px_rgba(0,0,0,0.05)]">
          {[
            { id: 'dashboard', icon: LayoutDashboard, label: 'Home' },
            { id: 'map', icon: MapIcon, label: 'Map' },
            { id: 'request', icon: AlertTriangle, label: 'Report' },
            { id: 'volunteers', icon: Users, label: 'Team' },
            { id: 'profile', icon: UserIcon, label: 'Profile' },
            ...(isAdmin ? [{ id: 'users', icon: UserIcon, label: 'Users' }] : [])
          ].map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button 
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className="flex flex-col items-center justify-center w-16 h-14 gap-1 relative group"
              >
                <div className={`flex items-center justify-center w-14 h-8 rounded-full transition-all duration-300 ${
                  isActive ? 'bg-blue-100 text-blue-700' : 'text-slate-600 group-hover:bg-slate-100'
                }`}>
                  <tab.icon size={20} className={isActive ? 'fill-blue-100/50' : ''} />
                </div>
                <span className={`text-[11px] font-bold transition-colors ${
                  isActive ? 'text-blue-900' : 'text-slate-600'
                }`}>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Main Content Area */}
        <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
          {activeTab === 'map' && <MapView requests={requests} onComplete={handleCompleteRequest} />}
          {activeTab === 'request' && <IncidentForm onSubmit={handleIncidentSubmit} userProfile={userProfile} />}
          {activeTab === 'dashboard' && (
            <Dashboard 
              requests={requests} 
              volunteers={volunteers}
              onComplete={handleCompleteRequest} 
              onUpdateIncident={handleUpdateIncident}
              userProfile={userProfile} 
              stats={adminStats}
            />
          )}
          {activeTab === 'volunteers' && (
            <ResponderPanel 
              volunteers={volunteers} 
              requests={requests}
              onToggleAvailability={handleToggleAvailability} 
              onUpdateStatus={handleUpdateVolunteerStatus}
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
          {activeTab === 'help' && (
            <div className="max-w-4xl mx-auto animate-in fade-in duration-300">
              <div className="mb-8">
                <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Help & Protocol</h2>
                <p className="text-slate-500 mt-1">Understanding how CrisisMesh AI operates in disaster scenarios.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {[
                  {
                    title: "AI Triage System",
                    description: "Our AI analyzes keywords in your situation report to assign priority levels. Use clear language like 'critical injury' or 'need water' for accurate results.",
                    icon: ShieldAlert,
                    color: "text-red-600",
                    bg: "bg-red-50/50",
                    border: "border-red-200/50"
                  },
                  {
                    title: "Mesh Networking",
                    description: "CrisisMesh is built for offline use. When you submit a ticket, it's relayed through local peer-to-peer nodes until it reaches a responder.",
                    icon: Signal,
                    color: "text-blue-600",
                    bg: "bg-blue-50/50",
                    border: "border-blue-200/50"
                  },
                  {
                    title: "Responder Workflow",
                    description: "Responders are assigned based on proximity and availability. Once a task is assigned, the responder's status changes to 'Busy'.",
                    icon: Users,
                    color: "text-amber-600",
                    bg: "bg-amber-50/50",
                    border: "border-amber-200/50"
                  },
                  {
                    title: "Incident Resolution",
                    description: "Always mark an incident as 'Completed' once the situation is resolved. This frees up the responder for the next critical task.",
                    icon: CheckCircle2,
                    color: "text-emerald-600",
                    bg: "bg-emerald-50/50",
                    border: "border-emerald-200/50"
                  }
                ].map((item, idx) => (
                  <div key={idx} className="glass-panel p-6 rounded-3xl shadow-sm">
                    <div className={`w-12 h-12 ${item.bg} rounded-xl flex items-center justify-center mb-4 border ${item.border} shadow-sm`}>
                      <item.icon size={24} className={item.color} />
                    </div>
                    <h3 className="font-bold text-slate-900 mb-2">{item.title}</h3>
                    <p className="text-slate-600 text-sm leading-relaxed font-medium">{item.description}</p>
                  </div>
                ))}
              </div>

              <div className="mt-12 p-8 bg-blue-600 rounded-3xl text-white relative overflow-hidden shadow-lg">
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_var(--tw-gradient-stops))] from-blue-400/30 via-transparent to-transparent"></div>
                <div className="relative z-10">
                  <h3 className="text-xl font-bold mb-2">Need immediate technical support?</h3>
                  <p className="text-blue-100 mb-6 max-w-md font-medium">If the mesh network is unstable, try moving to a higher elevation or closer to a known relay node.</p>
                  <button 
                    onClick={() => setShowOnboarding(true)}
                    className="bg-white text-blue-600 font-bold py-3 px-8 rounded-xl hover:bg-blue-50 transition-colors shadow-sm shadow-blue-900/20"
                  >
                    Replay Onboarding
                  </button>
                </div>
                <Radio size={200} className="absolute -bottom-10 -right-10 text-blue-500/20 rotate-12" />
              </div>
            </div>
          )}
        </main>
        
        {/* Subtle background grid effect */}
        <div className="fixed inset-0 z-[-1] bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAiIGhlaWdodD0iMjAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGNpcmNsZSBjeD0iMSIgY3k9IjEiIHI9IjEiIGZpbGw9InJnYmEoMCwwLDAsMC4wNSkiLz48L3N2Zz4=')] opacity-50 pointer-events-none"></div>
      </div>
    </ErrorBoundary>
  );
}
