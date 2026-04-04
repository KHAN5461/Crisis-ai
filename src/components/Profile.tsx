import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { doc, updateDoc, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase';
import { UserProfile } from '../types';
import { Icon, Card, Button, Chip, Avatar, TextField, Switch, Dialog } from './ui/M3Components';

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
        setFormData({
          bio: userData.bio || '',
          displayName: userData.displayName || '',
        });
      }
    });
    return () => unsubscribe();
  }, [initialUser.uid]);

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
          setMessage({ type: 'error', text: 'Failed to update location' });
        }
        setTimeout(() => setMessage(null), 3000);
      },
      () => {
        setMessage({ type: 'error', text: 'Failed to get location' });
        setTimeout(() => setMessage(null), 3000);
      }
    );
  };

  const handleSaveProfile = async () => {
    setIsSaving(true);
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        bio: formData.bio,
        displayName: formData.displayName,
      });
      setIsEditing(false);
      setMessage({ type: 'success', text: 'Profile updated successfully!' });
    } catch (error) {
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
      setMessage({ type: 'error', text: 'Failed to update notification settings.' });
      setTimeout(() => setMessage(null), 3000);
    }
  };

  const notificationSettings = user.notificationSettings || {
    newIncidents: true,
    responderUpdates: true,
    systemAlerts: true,
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-4xl mx-auto space-y-6"
    >
      {/* Toast Message */}
      <AnimatePresence>
        {message && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className={`fixed top-20 right-4 z-50 px-4 py-3 rounded-xl shadow-lg flex items-center gap-3 ${
              message.type === 'success' 
                ? 'bg-[var(--color-success-container)] text-[var(--color-on-success-container)]' 
                : 'bg-[var(--color-error-container)] text-[var(--color-on-error-container)]'
            }`}
          >
            <Icon name={message.type === 'success' ? 'check_circle' : 'error'} size={20} filled />
            <span className="text-sm font-medium">{message.text}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Hero Card */}
      <Card className="overflow-hidden">
        <div className="h-32 bg-[var(--color-primary)] relative">
          <Icon name="hexagon" size={200} className="absolute -bottom-16 -right-16 text-white/10" />
          <div className="absolute top-4 right-4 flex gap-2">
            <Button
              variant="text"
              icon={isEditing ? 'close' : 'settings'}
              onClick={() => setIsEditing(!isEditing)}
              className="text-white/90 hover:bg-white/20"
            />
            <Button
              variant="text"
              icon="logout"
              onClick={onLogout}
              className="text-white/90 hover:bg-white/20"
            />
          </div>
        </div>
        
        <div className="px-6 pb-6 -mt-12 relative">
          <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-end">
            <div className="w-24 h-24 rounded-full bg-[var(--color-surface-container)] p-1 shadow-lg">
              <Avatar 
                src={user.photoURL || undefined}
                name={user.displayName || 'User'}
                size="large"
                status="online"
              />
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                <h1 className="text-2xl font-semibold text-[var(--color-on-surface)]">
                  {user.displayName || 'Anonymous User'}
                </h1>
                <div className="flex gap-1">
                  {user.roles?.map(role => (
                    <Chip 
                      key={role} 
                      label={role}
                      color={role === 'admin' ? 'error' : role === 'responder' ? 'success' : 'default'}
                    />
                  ))}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-4 text-sm text-[var(--color-on-surface-variant)]">
                <span className="flex items-center gap-1">
                  <Icon name="mail" size={16} />
                  {user.email}
                </span>
                <span className="flex items-center gap-1">
                  <Icon name="fingerprint" size={16} />
                  {user.uid.slice(0, 8)}
                </span>
                {user.lat && (
                  <span className="flex items-center gap-1">
                    <Icon name="location_on" size={16} />
                    {user.lat.toFixed(4)}, {user.lng?.toFixed(4)}
                  </span>
                )}
              </div>
            </div>
            <Button 
              variant="tonal"
              icon="my_location"
              onClick={handleUpdateLocation}
            >
              Update Location
            </Button>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Stats Column */}
        <div className="space-y-6">
          {/* Stats Card */}
          <Card className="p-5 space-y-4">
            <h3 className="text-sm font-medium text-[var(--color-on-surface-variant)] flex items-center gap-2">
              <Icon name="analytics" size={18} />
              Performance
            </h3>
            
            <div className="space-y-3">
              <div className="flex items-center gap-3 p-3 bg-[var(--color-surface-variant)] rounded-xl">
                <div className="w-10 h-10 rounded-lg bg-[var(--color-success-container)] flex items-center justify-center text-[var(--color-on-success-container)]">
                  <Icon name="check_circle" size={20} />
                </div>
                <div>
                  <p className="text-xs text-[var(--color-on-surface-variant)]">Resolved</p>
                  <p className="text-lg font-semibold text-[var(--color-on-surface)]">{user.stats?.incidentsResolved || 0}</p>
                </div>
              </div>

              <div className="flex items-center gap-3 p-3 bg-[var(--color-surface-variant)] rounded-xl">
                <div className="w-10 h-10 rounded-lg bg-[var(--color-primary-container)] flex items-center justify-center text-[var(--color-on-primary-container)]">
                  <Icon name="schedule" size={20} />
                </div>
                <div>
                  <p className="text-xs text-[var(--color-on-surface-variant)]">Hours</p>
                  <p className="text-lg font-semibold text-[var(--color-on-surface)]">{user.stats?.hoursVolunteered || 0}h</p>
                </div>
              </div>

              <div className="flex items-center gap-3 p-3 bg-[var(--color-surface-variant)] rounded-xl">
                <div className="w-10 h-10 rounded-lg bg-[var(--color-warning-container)] flex items-center justify-center text-[var(--color-on-warning-container)]">
                  <Icon name="star" size={20} />
                </div>
                <div>
                  <p className="text-xs text-[var(--color-on-surface-variant)]">Rating</p>
                  <p className="text-lg font-semibold text-[var(--color-on-surface)]">{user.stats?.rating || '5.0'}</p>
                </div>
              </div>
            </div>
          </Card>

          {/* Responder Status Card */}
          <Card className="p-5 bg-[var(--color-primary)] text-[var(--color-on-primary)]">
            <h3 className="text-sm font-medium text-white/70 flex items-center gap-2 mb-4">
              <Icon name="badge" size={18} />
              Responder Status
            </h3>

            {user.roles?.includes('responder') ? (
              <div className="flex items-center gap-3">
                <Icon name="verified" size={24} className="text-white" filled />
                <div>
                  <p className="font-medium">Verified Responder</p>
                  <p className="text-xs text-white/70">Full access granted</p>
                </div>
              </div>
            ) : user.responderStatus === 'pending' ? (
              <div className="flex items-center gap-3">
                <Icon name="pending" size={24} className="text-white" />
                <div>
                  <p className="font-medium">Review in Progress</p>
                  <p className="text-xs text-white/70">Application being reviewed</p>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-sm text-white/80">
                  Join the frontline. Apply to become a verified responder.
                </p>
                <Button 
                  variant="tonal"
                  icon="person_add"
                  onClick={() => setShowResponderForm(true)}
                  className="w-full bg-white/20 text-white hover:bg-white/30"
                >
                  Apply Now
                </Button>
              </div>
            )}
          </Card>
        </div>

        {/* Main Column */}
        <div className="lg:col-span-2 space-y-6">
          {/* Edit Form or Bio */}
          <AnimatePresence mode="wait">
            {isEditing ? (
              <motion.div
                key="edit"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
              >
                <Card className="p-6 space-y-5">
                  <h3 className="text-lg font-medium text-[var(--color-on-surface)]">Edit Profile</h3>
                  
                  <TextField
                    label="Display Name"
                    value={formData.displayName}
                    onChange={(e) => setFormData({ ...formData, displayName: e.target.value })}
                    leadingIcon="person"
                  />

                  <div className="space-y-1">
                    <label className="block text-sm font-medium text-[var(--color-on-surface-variant)]">Bio</label>
                    <textarea
                      value={formData.bio}
                      onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                      rows={4}
                      placeholder="Tell us about yourself..."
                      className="w-full px-4 py-3 rounded-xl bg-[var(--color-surface-variant)] text-[var(--color-on-surface)] placeholder:text-[var(--color-outline)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] resize-none"
                    />
                  </div>

                  <div className="flex gap-3">
                    <Button variant="outlined" onClick={() => setIsEditing(false)} className="flex-1">
                      Cancel
                    </Button>
                    <Button variant="filled" icon="save" onClick={handleSaveProfile} loading={isSaving} className="flex-1">
                      Save Changes
                    </Button>
                  </div>
                </Card>
              </motion.div>
            ) : (
              <motion.div
                key="view"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
              >
                <Card className="p-6">
                  <h3 className="text-lg font-medium text-[var(--color-on-surface)] mb-3">About</h3>
                  <p className="text-sm text-[var(--color-on-surface-variant)] leading-relaxed">
                    {user.bio || 'No bio provided. Click settings to add one.'}
                  </p>
                </Card>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Notification Settings */}
          <Card className="p-6 space-y-4">
            <h3 className="text-lg font-medium text-[var(--color-on-surface)] flex items-center gap-2">
              <Icon name="notifications" size={20} />
              Notification Settings
            </h3>
            
            <div className="space-y-1">
              {[
                { key: 'newIncidents' as const, label: 'New Incidents', description: 'Get notified when new incidents are reported' },
                { key: 'responderUpdates' as const, label: 'Responder Updates', description: 'Updates about your assigned missions' },
                { key: 'systemAlerts' as const, label: 'System Alerts', description: 'Important system notifications' },
              ].map(item => (
                <div key={item.key} className="flex items-center justify-between p-3 rounded-xl hover:bg-[var(--color-surface-variant)] transition-colors">
                  <div>
                    <p className="text-sm font-medium text-[var(--color-on-surface)]">{item.label}</p>
                    <p className="text-xs text-[var(--color-on-surface-variant)]">{item.description}</p>
                  </div>
                  <Switch
                    checked={notificationSettings[item.key]}
                    onChange={() => handleToggleNotification(item.key)}
                  />
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>

      {/* Responder Application Dialog */}
      <Dialog
        open={showResponderForm}
        onClose={() => setShowResponderForm(false)}
        title="Responder Application"
        actions={
          <>
            <Button variant="text" onClick={() => setShowResponderForm(false)}>Cancel</Button>
            <Button variant="filled" onClick={handleApplyResponder} loading={isSaving}>Submit</Button>
          </>
        }
      >
        <form onSubmit={handleApplyResponder} className="space-y-4">
          <TextField
            label="Skills"
            placeholder="First aid, CPR, Search & Rescue..."
            value={responderData.skills}
            onChange={(e) => setResponderData({ ...responderData, skills: e.target.value })}
            supportingText="Separate skills with commas"
          />
          <TextField
            label="Experience"
            placeholder="Previous emergency response experience..."
            value={responderData.experience}
            onChange={(e) => setResponderData({ ...responderData, experience: e.target.value })}
          />
          <TextField
            label="Availability"
            placeholder="Weekends, evenings, 24/7..."
            value={responderData.availability}
            onChange={(e) => setResponderData({ ...responderData, availability: e.target.value })}
          />
          <TextField
            label="Location"
            placeholder="City or region..."
            value={responderData.location}
            onChange={(e) => setResponderData({ ...responderData, location: e.target.value })}
            leadingIcon="location_on"
          />
        </form>
      </Dialog>
    </motion.div>
  );
};
