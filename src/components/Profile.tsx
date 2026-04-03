import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  User, 
  Mail, 
  Shield, 
  Award, 
  Clock, 
  CheckCircle2, 
  Edit3, 
  Save, 
  X, 
  Briefcase, 
  MapPin, 
  Zap,
  ChevronRight,
  AlertCircle,
  LogOut,
  Settings,
  Camera,
  Activity,
  Loader2,
  Bell,
  BellRing,
  ShieldCheck,
  Info,
  Navigation
} from 'lucide-react';
import { doc, updateDoc, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase';
import { UserProfile } from '../types';

interface ProfileProps {
  user: UserProfile;
  onLogout: () => Promise<void>;
}

export const Profile: React.FC<ProfileProps> = ({ user: initialUser, onLogout }) => {
  const [user, setUser] = useState<UserProfile>(initialUser);
  const [isEditing, setIsEditing] = useState(false);
  const [showResponderForm, setShowResponderForm] = useState(false);
  const [formData, setFormData] = useState({
    bio: user.bio || '',
    displayName: user.displayName || '',
    photoURL: user.photoURL || '',
  });
  const [responderData, setResponderData] = useState({
    skills: user.responderDetails?.skills.join(', ') || '',
    experience: user.responderDetails?.experience || '',
    availability: user.responderDetails?.availability || '',
    location: user.responderDetails?.location || '',
  });
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  useEffect(() => {
    const unsubscribe = onSnapshot(doc(db, 'users', initialUser.uid), (doc) => {
      if (doc.exists()) {
        const userData = doc.data() as UserProfile;
        setUser(userData);
        setFormData(prev => ({
          ...prev,
          bio: userData.bio || '',
          displayName: userData.displayName || '',
          photoURL: userData.photoURL || '',
        }));
      }
    });
    return () => unsubscribe();
  }, [initialUser.uid]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 1024 * 1024) { // 1MB limit for base64 in Firestore
        setMessage({ type: 'error', text: 'Image size must be less than 1MB' });
        setTimeout(() => setMessage(null), 3000);
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData(prev => ({ ...prev, photoURL: reader.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleUpdateLocation = () => {
    if (!navigator.geolocation) {
      setMessage({ type: 'error', text: 'Geolocation not supported' });
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          await updateDoc(doc(db, 'users', user.uid), {
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          });
          setMessage({ type: 'success', text: 'Location updated!' });
        } catch (error) {
          import('../lib/errorHandler').then(({ handleFirestoreError, OperationType }) => {
            handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}`);
          });
        }
      },
      (error) => {
        setMessage({ type: 'error', text: 'Failed to get location' });
      }
    );
  };

  const handleSaveProfile = async () => {
    setIsSaving(true);
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        bio: formData.bio,
        displayName: formData.displayName,
        photoURL: formData.photoURL,
      });
      setIsEditing(false);
      setMessage({ type: 'success', text: 'Profile updated successfully!' });
    } catch (error) {
      import('../lib/errorHandler').then(({ handleFirestoreError, OperationType }) => {
        handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}`);
      });
      setMessage({ type: 'error', text: 'Failed to update profile.' });
    } finally {
      setIsSaving(false);
      setTimeout(() => setMessage(null), 3000);
    }
  };

  const handleApplyResponder = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        responderStatus: 'pending',
        responderDetails: {
          skills: responderData.skills.split(',').map(s => s.trim()).filter(s => s),
          experience: responderData.experience,
          availability: responderData.availability,
          location: responderData.location,
        }
      });
      setShowResponderForm(false);
      setMessage({ type: 'success', text: 'Application submitted successfully!' });
    } catch (error) {
      import('../lib/errorHandler').then(({ handleFirestoreError, OperationType }) => {
        handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}`);
      });
      setMessage({ type: 'error', text: 'Failed to submit application.' });
    } finally {
      setIsSaving(false);
      setTimeout(() => setMessage(null), 3000);
    }
  };

  const handleToggleNotification = async (key: keyof NonNullable<UserProfile['notificationSettings']>) => {
    const currentSettings = user.notificationSettings || {
      newIncidents: true,
      responderUpdates: true,
      systemAlerts: true,
    };
    
    const newSettings = {
      ...currentSettings,
      [key]: !currentSettings[key],
    };

    try {
      await updateDoc(doc(db, 'users', user.uid), {
        notificationSettings: newSettings,
      });
    } catch (error) {
      import('../lib/errorHandler').then(({ handleFirestoreError, OperationType }) => {
        handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}`);
      });
      setMessage({ type: 'error', text: 'Failed to update notification settings.' });
      setTimeout(() => setMessage(null), 3000);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-5xl mx-auto px-4 py-8"
    >
      {/* Hero Section */}
      <div className="relative mb-12">
        <div className="h-48 md:h-64 bg-slate-900 rounded-3xl overflow-hidden relative shadow-lg">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_var(--tw-gradient-stops))] from-blue-500/20 via-transparent to-transparent"></div>
          <div className="absolute inset-0 opacity-10 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')]"></div>
          
          {/* Action Buttons Top Right */}
          <div className="absolute top-6 right-6 flex gap-3">
            <button 
              onClick={() => setIsEditing(!isEditing)}
              className="p-3 bg-white/10 backdrop-blur-md border border-white/20 rounded-full text-white hover:bg-white/20 transition-colors shadow-sm"
              title="Edit Profile"
            >
              {isEditing ? <X size={20} /> : <Settings size={20} />}
            </button>
            <button 
              onClick={onLogout}
              className="p-3 bg-red-500/10 backdrop-blur-md border border-red-500/20 rounded-full text-red-400 hover:bg-red-500/20 transition-colors shadow-sm"
              title="Logout"
            >
              <LogOut size={20} />
            </button>
          </div>
        </div>

        <div className="px-8 -mt-16 relative z-10 flex flex-col md:flex-row items-end gap-6">
          <div className="relative group">
            <div className="w-32 h-32 md:w-40 md:h-40 bg-white p-1.5 rounded-full shadow-xl shadow-slate-900/10">
              <div className="w-full h-full bg-slate-50 rounded-full overflow-hidden flex items-center justify-center relative">
                {user.photoURL ? (
                  <img src={user.photoURL} alt={user.displayName || 'User'} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                ) : (
                  <User size={64} className="text-slate-300" />
                )}
                {isEditing && (
                  <label className="absolute inset-0 bg-slate-900/60 flex flex-col items-center justify-center text-white cursor-pointer opacity-0 group-hover:opacity-100 transition-opacity">
                    <Camera size={24} className="mb-1" />
                    <span className="text-[10px] font-bold uppercase tracking-wider">Change</span>
                    <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
                  </label>
                )}
              </div>
            </div>
            <div className={`absolute bottom-2 right-2 w-6 h-6 rounded-full border-4 border-white ${
              user.roles?.includes('admin') ? 'bg-red-500' : 
              user.roles?.includes('responder') ? 'bg-blue-500' : 
              'bg-emerald-500'
            }`}></div>
          </div>

          <div className="flex-1 pb-4">
            <div className="flex items-center gap-3 mb-2 flex-wrap">
              <h1 className="text-4xl font-black text-slate-900 tracking-tight">
                {user.displayName || 'Anonymous User'}
              </h1>
              <div className="flex gap-2">
                {user.roles?.map(role => (
                  <div key={role} className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-[0.2em] ${
                    role === 'admin' ? 'bg-red-100 text-red-700' : 
                    role === 'responder' ? 'bg-blue-100 text-blue-700' : 
                    'bg-emerald-100 text-emerald-700'
                  }`}>
                    {role}
                  </div>
                ))}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-4 text-slate-500 font-bold text-sm">
              <div className="flex items-center gap-2">
                <Mail size={16} className="text-slate-400" />
                {user.email}
              </div>
              <div className="flex items-center gap-2">
                <Shield size={16} className="text-slate-400" />
                ID: {user.uid.substring(0, 8)}
              </div>
              {(user.lat !== undefined || user.lng !== undefined) && (
                <div className="flex items-center gap-2">
                  <MapPin size={16} className="text-slate-400" />
                  {user.lat?.toFixed(4)}, {user.lng?.toFixed(4)}
                </div>
              )}
              <button 
                onClick={handleUpdateLocation}
                className="flex items-center gap-2 text-blue-600 hover:text-blue-700 font-bold text-xs transition-colors"
              >
                <Navigation size={14} />
                Update Location
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column - Stats & Info */}
        <div className="lg:col-span-4 space-y-8">
          {/* Stats Grid */}
          <div className="glass-panel p-8 rounded-3xl shadow-sm">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-8 flex items-center gap-2">
              <Activity size={16} className="text-blue-500" />
              Network Performance
            </h3>
            
            <div className="grid grid-cols-1 gap-6">
              <div className="flex items-center gap-4 p-4 bg-slate-50/50 rounded-2xl border border-slate-100 shadow-sm">
                <div className="w-12 h-12 bg-emerald-100/50 rounded-xl flex items-center justify-center text-emerald-600 border border-emerald-200/50">
                  <CheckCircle2 size={24} />
                </div>
                <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Resolved</p>
                  <p className="text-2xl font-bold text-slate-900">{user.stats?.incidentsResolved || 0}</p>
                </div>
              </div>

              <div className="flex items-center gap-4 p-4 bg-slate-50/50 rounded-2xl border border-slate-100 shadow-sm">
                <div className="w-12 h-12 bg-blue-100/50 rounded-xl flex items-center justify-center text-blue-600 border border-blue-200/50">
                  <Clock size={24} />
                </div>
                <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Volunteered</p>
                  <p className="text-2xl font-bold text-slate-900">{user.stats?.hoursVolunteered || 0}h</p>
                </div>
              </div>

              <div className="flex items-center gap-4 p-4 bg-slate-50/50 rounded-2xl border border-slate-100 shadow-sm">
                <div className="w-12 h-12 bg-amber-100/50 rounded-xl flex items-center justify-center text-amber-600 border border-amber-200/50">
                  <Zap size={24} />
                </div>
                <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Rating</p>
                  <p className="text-2xl font-bold text-slate-900">{user.stats?.rating || '5.0'}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Responder Status */}
          <div className="bg-slate-900 p-8 rounded-3xl text-white overflow-hidden relative shadow-lg">
            <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/10 rounded-full -mr-16 -mt-16 blur-3xl"></div>
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-6 flex items-center gap-2">
              <Briefcase size={16} className="text-blue-400" />
              Field Status
            </h3>

            {user.roles?.includes('responder') ? (
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-emerald-500/20 border border-emerald-500/30 rounded-xl flex items-center justify-center text-emerald-400">
                    <CheckCircle2 size={20} />
                  </div>
                  <p className="font-black text-lg">Verified Responder</p>
                </div>
                <p className="text-sm text-slate-400 leading-relaxed font-medium">
                  Operational clearance granted. You have full access to field triage tools.
                </p>
              </div>
            ) : user.responderStatus === 'pending' ? (
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-amber-500/20 border border-amber-500/30 rounded-xl flex items-center justify-center text-amber-400">
                    <Clock size={20} />
                  </div>
                  <p className="font-black text-lg">Review in Progress</p>
                </div>
                <p className="text-sm text-slate-400 leading-relaxed font-medium">
                  Your responder application is currently being vetted by network security.
                </p>
              </div>
            ) : (
              <div className="space-y-6">
                <p className="text-sm text-slate-400 leading-relaxed font-medium">
                  Join the frontline. Apply to become a verified emergency responder.
                </p>
                <button 
                  onClick={() => setShowResponderForm(true)}
                  className="w-full py-4 bg-blue-600 hover:bg-blue-500 text-white font-black rounded-2xl text-sm transition-all flex items-center justify-center gap-2 shadow-xl shadow-blue-600/20"
                >
                  Apply Now
                  <ChevronRight size={18} />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Right Column - Content */}
        <div className="lg:col-span-8 space-y-8">
          <AnimatePresence mode="wait">
            {isEditing ? (
              <motion.div 
                key="edit-form"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="glass-panel p-10 rounded-3xl shadow-sm"
              >
                <div className="flex items-center justify-between mb-10">
                  <h2 className="text-2xl font-bold text-slate-900">Account Settings</h2>
                  <button onClick={() => setIsEditing(false)} className="text-slate-400 hover:text-slate-600 transition-colors">
                    <X size={24} />
                  </button>
                </div>

                <div className="space-y-8">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Display Name</label>
                      <input 
                        type="text"
                        value={formData.displayName}
                        onChange={(e) => setFormData({...formData, displayName: e.target.value})}
                        className="w-full bg-slate-50/50 border border-slate-200/50 rounded-2xl px-5 py-4 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all font-semibold text-slate-900 shadow-sm"
                        placeholder="Your full name"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Email Address</label>
                      <input 
                        type="text"
                        disabled
                        value={user.email || ''}
                        className="w-full bg-slate-100/50 border border-slate-200/50 rounded-2xl px-5 py-4 text-slate-400 font-semibold cursor-not-allowed shadow-sm"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Biography</label>
                    <textarea 
                      value={formData.bio}
                      onChange={(e) => setFormData({...formData, bio: e.target.value})}
                      rows={5}
                      className="w-full bg-slate-50/50 border border-slate-200/50 rounded-2xl px-5 py-4 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all font-semibold text-slate-900 resize-none shadow-sm"
                      placeholder="Share your background or mission..."
                    />
                  </div>

                  <div className="flex gap-4 pt-6">
                    <button 
                      onClick={handleSaveProfile}
                      disabled={isSaving}
                      className="flex-1 bg-slate-900 text-white font-bold py-4 rounded-full hover:bg-slate-800 transition-colors flex items-center justify-center gap-3 disabled:opacity-50 shadow-md shadow-slate-900/10"
                    >
                      {isSaving ? <Loader2 size={20} className="animate-spin" /> : <Save size={20} />}
                      {isSaving ? 'Synchronizing...' : 'Save Changes'}
                    </button>
                  </div>
                </div>
              </motion.div>
            ) : showResponderForm ? (
              <motion.div 
                key="responder-form"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="glass-panel p-10 rounded-3xl shadow-sm"
              >
                <div className="flex items-center justify-between mb-10">
                  <div>
                    <h2 className="text-2xl font-bold text-slate-900">Responder Application</h2>
                    <p className="text-slate-500 font-semibold text-sm mt-1">Help us understand your field capabilities.</p>
                  </div>
                  <button onClick={() => setShowResponderForm(false)} className="text-slate-400 hover:text-slate-600 transition-colors">
                    <X size={24} />
                  </button>
                </div>
                
                <form onSubmit={handleApplyResponder} className="space-y-8">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Specialized Skills</label>
                      <input 
                        required
                        type="text"
                        value={responderData.skills}
                        onChange={(e) => setResponderData({...responderData, skills: e.target.value})}
                        className="w-full bg-slate-50/50 border border-slate-200/50 rounded-2xl px-5 py-4 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all font-semibold text-slate-900 shadow-sm"
                        placeholder="e.g. First Aid, Search & Rescue"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Operational Base</label>
                      <div className="relative">
                        <MapPin size={20} className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input 
                          required
                          type="text"
                          value={responderData.location}
                          onChange={(e) => setResponderData({...responderData, location: e.target.value})}
                          className="w-full bg-slate-50/50 border border-slate-200/50 rounded-2xl pl-14 pr-5 py-4 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all font-semibold text-slate-900 shadow-sm"
                          placeholder="City, Sector"
                        />
                      </div>
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Field Availability</label>
                    <input 
                      required
                      type="text"
                      value={responderData.availability}
                      onChange={(e) => setResponderData({...responderData, availability: e.target.value})}
                      className="w-full bg-slate-50/50 border border-slate-200/50 rounded-2xl px-5 py-4 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all font-semibold text-slate-900 shadow-sm"
                      placeholder="e.g. On-call 24/7, Weekends"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Experience Summary</label>
                    <textarea 
                      required
                      value={responderData.experience}
                      onChange={(e) => setResponderData({...responderData, experience: e.target.value})}
                      rows={4}
                      className="w-full bg-slate-50/50 border border-slate-200/50 rounded-2xl px-5 py-4 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all font-semibold text-slate-900 resize-none shadow-sm"
                      placeholder="Describe your background in emergency response..."
                    />
                  </div>

                  <div className="bg-blue-50/50 p-6 rounded-2xl border border-blue-100/50 flex gap-4 shadow-sm">
                    <AlertCircle size={24} className="text-blue-600 shrink-0" />
                    <p className="text-xs text-blue-700 leading-relaxed font-semibold">
                      Your application will be reviewed by the CrisisMesh Control Center. You may be contacted for further verification of your credentials.
                    </p>
                  </div>

                  <button 
                    type="submit"
                    disabled={isSaving}
                    className="w-full bg-blue-600 text-white font-bold py-4 rounded-full hover:bg-blue-700 transition-colors flex items-center justify-center gap-3 disabled:opacity-50 shadow-md shadow-blue-600/10"
                  >
                    {isSaving ? <Loader2 size={20} className="animate-spin" /> : <Zap size={20} />}
                    {isSaving ? 'Transmitting Application...' : 'Submit Credentials'}
                  </button>
                </form>
              </motion.div>
            ) : (
              <motion.div 
                key="profile-view"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-8"
              >
                {/* About Section */}
                <div className="glass-panel p-10 rounded-3xl shadow-sm">
                  <h2 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-6">Biography</h2>
                  <p className="text-slate-700 leading-relaxed font-semibold text-lg">
                    {user.bio || "No biography provided yet. Update your profile to share your mission with the network."}
                  </p>
                </div>

                {/* Notification Settings Section */}
                <div className="glass-panel p-10 rounded-3xl shadow-sm">
                  <div className="flex items-center justify-between mb-8">
                    <h2 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Notification Settings</h2>
                    <BellRing size={20} className="text-blue-500" />
                  </div>
                  
                  <div className="space-y-6">
                    <div className="flex items-center justify-between p-4 bg-slate-50/50 rounded-2xl border border-slate-100 shadow-sm">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-blue-100/50 rounded-xl flex items-center justify-center text-blue-600 border border-blue-200/50">
                          <AlertCircle size={24} />
                        </div>
                        <div>
                          <p className="font-bold text-slate-900">New Incident Alerts</p>
                          <p className="text-xs text-slate-500 font-semibold">Get notified when a new emergency is reported in your sector.</p>
                        </div>
                      </div>
                      <button 
                        onClick={() => handleToggleNotification('newIncidents')}
                        className={`w-14 h-8 rounded-full transition-colors relative shadow-inner ${
                          user.notificationSettings?.newIncidents !== false ? 'bg-blue-600' : 'bg-slate-300'
                        }`}
                      >
                        <div className={`absolute top-1 w-6 h-6 bg-white rounded-full transition-all shadow-sm ${
                          user.notificationSettings?.newIncidents !== false ? 'left-7' : 'left-1'
                        }`} />
                      </button>
                    </div>

                    <div className="flex items-center justify-between p-4 bg-slate-50/50 rounded-2xl border border-slate-100 shadow-sm">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-emerald-100/50 rounded-xl flex items-center justify-center text-emerald-600 border border-emerald-200/50">
                          <ShieldCheck size={24} />
                        </div>
                        <div>
                          <p className="font-bold text-slate-900">Responder Updates</p>
                          <p className="text-xs text-slate-500 font-semibold">Receive updates on your responder status and mission assignments.</p>
                        </div>
                      </div>
                      <button 
                        onClick={() => handleToggleNotification('responderUpdates')}
                        className={`w-14 h-8 rounded-full transition-colors relative shadow-inner ${
                          user.notificationSettings?.responderUpdates !== false ? 'bg-blue-600' : 'bg-slate-300'
                        }`}
                      >
                        <div className={`absolute top-1 w-6 h-6 bg-white rounded-full transition-all shadow-sm ${
                          user.notificationSettings?.responderUpdates !== false ? 'left-7' : 'left-1'
                        }`} />
                      </button>
                    </div>

                    <div className="flex items-center justify-between p-4 bg-slate-50/50 rounded-2xl border border-slate-100 shadow-sm">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-amber-100/50 rounded-xl flex items-center justify-center text-amber-600 border border-amber-200/50">
                          <Info size={24} />
                        </div>
                        <div>
                          <p className="font-bold text-slate-900">System Notifications</p>
                          <p className="text-xs text-slate-500 font-semibold">Important updates about network status and protocol changes.</p>
                        </div>
                      </div>
                      <button 
                        onClick={() => handleToggleNotification('systemAlerts')}
                        className={`w-14 h-8 rounded-full transition-colors relative shadow-inner ${
                          user.notificationSettings?.systemAlerts !== false ? 'bg-blue-600' : 'bg-slate-300'
                        }`}
                      >
                        <div className={`absolute top-1 w-6 h-6 bg-white rounded-full transition-all shadow-sm ${
                          user.notificationSettings?.systemAlerts !== false ? 'left-7' : 'left-1'
                        }`} />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Responder Details */}
                {(user.roles?.includes('responder') || user.responderStatus === 'pending') && user.responderDetails && (
                  <div className="glass-panel p-10 rounded-3xl shadow-sm">
                    <div className="flex items-center justify-between mb-10">
                      <h2 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Responder Credentials</h2>
                      <div className={`px-3 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider ${
                        user.responderStatus === 'approved' ? 'bg-emerald-100/50 text-emerald-700 border border-emerald-200/50' : 'bg-amber-100/50 text-amber-700 border border-amber-200/50'
                      }`}>
                        {user.responderStatus}
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                      <div className="space-y-3">
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Core Competencies</p>
                        <div className="flex flex-wrap gap-2">
                          {user.responderDetails.skills.map((skill, i) => (
                            <span key={i} className="px-4 py-2 bg-slate-50/50 text-slate-700 rounded-xl text-xs font-bold border border-slate-200/50 shadow-sm">
                              {skill}
                            </span>
                          ))}
                        </div>
                      </div>
                      <div className="space-y-3">
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Operational Hub</p>
                        <div className="text-slate-900 font-bold text-lg flex items-center gap-2">
                          <div className="w-8 h-8 bg-slate-50/50 rounded-lg flex items-center justify-center text-slate-400 border border-slate-200/50 shadow-sm">
                            <MapPin size={16} />
                          </div>
                          {user.responderDetails.location}
                        </div>
                      </div>
                      <div className="md:col-span-2 space-y-3">
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Experience Record</p>
                        <p className="text-slate-600 text-base leading-relaxed font-semibold italic">
                          "{user.responderDetails.experience}"
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Toast Notification */}
      <AnimatePresence>
        {message && (
          <motion.div 
            initial={{ opacity: 0, y: 50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 50, scale: 0.9 }}
            className={`fixed bottom-10 left-1/2 -translate-x-1/2 px-8 py-4 rounded-2xl shadow-xl flex items-center gap-4 z-[200] border backdrop-blur-md ${
              message.type === 'success' 
              ? 'bg-emerald-600/90 border-emerald-500 text-white' 
              : 'bg-red-600/90 border-red-500 text-white'
            }`}
          >
            {message.type === 'success' ? <CheckCircle2 size={24} /> : <AlertCircle size={24} />}
            <p className="font-bold text-sm tracking-wide">{message.text}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};
