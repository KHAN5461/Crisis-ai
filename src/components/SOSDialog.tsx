import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Icon, Button, TextField, Select, Chip } from './ui/M3Components';
import { UserProfile } from '../types';

interface SOSDialogProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (data: any) => Promise<void>;
  userProfile: UserProfile | null;
}

// Fast geolocation options
const GEOLOCATION_OPTIONS: PositionOptions = {
  enableHighAccuracy: false,
  timeout: 5000,
  maximumAge: 60000,
};

export const SOSDialog: React.FC<SOSDialogProps> = ({ open, onClose, onSubmit, userProfile }) => {
  const [formData, setFormData] = useState({ 
    name: '', 
    type: 'Medical Emergency', 
    description: '', 
    location: '',
    severity: 'HIGH'
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isFetchingLocation, setIsFetchingLocation] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [cachedCoords, setCachedCoords] = useState<{ lat: number; lng: number } | null>(null);

  // Pre-cache and auto-fill location when dialog opens
  useEffect(() => {
    if (open && navigator.geolocation && !formData.location) {
      setIsFetchingLocation(true);
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const { latitude, longitude } = position.coords;
          setCachedCoords({ lat: latitude, lng: longitude });
          const address = await reverseGeocode(latitude, longitude);
          setFormData(prev => ({ ...prev, location: address }));
          setIsFetchingLocation(false);
        },
        () => {
          setIsFetchingLocation(false);
        },
        GEOLOCATION_OPTIONS
      );
    }
  }, [open]);

  useEffect(() => {
    if (userProfile?.displayName) {
      setFormData(prev => ({ ...prev, name: userProfile.displayName || '' }));
    }
  }, [userProfile]);

  useEffect(() => {
    if (open) {
      setSubmitStatus('idle');
    }
  }, [open]);

  const reverseGeocode = async (lat: number, lon: number) => {
    try {
      const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}&zoom=18&addressdetails=1`);
      const data = await response.json();
      return data.display_name || `${lat.toFixed(6)}, ${lon.toFixed(6)}`;
    } catch (error) {
      return `${lat.toFixed(6)}, ${lon.toFixed(6)}`;
    }
  };

  const handleGetCurrentLocation = async () => {
    if (!navigator.geolocation) {
      alert("Geolocation is not supported by your browser");
      return;
    }

    setIsFetchingLocation(true);

    // Use cached coords for instant response
    if (cachedCoords) {
      const address = await reverseGeocode(cachedCoords.lat, cachedCoords.lng);
      setFormData(prev => ({ ...prev, location: address }));
      setIsFetchingLocation(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        setCachedCoords({ lat: latitude, lng: longitude });
        const address = await reverseGeocode(latitude, longitude);
        setFormData(prev => ({ ...prev, location: address }));
        setIsFetchingLocation(false);
      },
      (error) => {
        console.error("Error fetching location:", error);
        setIsFetchingLocation(false);
        alert("Unable to retrieve your location. Please enter it manually.");
      },
      GEOLOCATION_OPTIONS
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    try {
      await onSubmit(formData);
      setSubmitStatus('success');
      setTimeout(() => {
        setFormData({ 
          name: userProfile?.displayName || '', 
          type: 'Medical Emergency', 
          description: '', 
          location: '',
          severity: 'HIGH'
        });
        setSubmitStatus('idle');
        onClose();
      }, 2000);
    } catch (error) {
      setSubmitStatus('error');
      setTimeout(() => setSubmitStatus('idle'), 3000);
    } finally {
      setIsSubmitting(false);
    }
  };

  const severityOptions = [
    { value: 'HIGH', label: 'Critical - Life threatening', color: 'error' as const },
    { value: 'MEDIUM', label: 'Urgent - Needs attention', color: 'warning' as const },
    { value: 'LOW', label: 'Low - Non-urgent', color: 'success' as const },
  ];

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={onClose}
          />
          
          {/* Dialog */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="relative bg-[var(--color-surface-container)] rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden"
          >
            {/* Success State */}
            {submitStatus === 'success' ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="p-12 text-center"
              >
                <div className="w-20 h-20 bg-[var(--color-success-container)] rounded-full flex items-center justify-center mx-auto mb-6">
                  <Icon name="check_circle" size={48} className="text-[var(--color-success)]" filled />
                </div>
                <h3 className="text-xl font-semibold text-[var(--color-on-surface)] mb-2">SOS Sent Successfully</h3>
                <p className="text-sm text-[var(--color-on-surface-variant)]">
                  Help is on the way. Stay calm and await assistance.
                </p>
              </motion.div>
            ) : (
              <>
                {/* Header */}
                <div className="p-6 pb-0 flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-[var(--color-error-container)] flex items-center justify-center">
                      <Icon name="sos" size={24} className="text-[var(--color-error)]" />
                    </div>
                    <div>
                      <h2 className="text-xl font-semibold text-[var(--color-on-surface)]">Emergency Report</h2>
                      <p className="text-sm text-[var(--color-on-surface-variant)]">Request immediate assistance</p>
                    </div>
                  </div>
                  <button
                    onClick={onClose}
                    className="p-2 rounded-full hover:bg-[var(--color-surface-variant)] text-[var(--color-on-surface-variant)] transition-colors"
                  >
                    <Icon name="close" size={24} />
                  </button>
                </div>

                {/* Form */}
                <form onSubmit={handleSubmit} className="p-6 space-y-5">
                  {/* Title */}
                  <TextField
                    label="Title / Summary"
                    placeholder="Brief description of emergency"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                    leadingIcon="title"
                  />

                  {/* Type */}
                  <Select
                    label="Incident Type"
                    value={formData.type}
                    onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                    options={[
                      { value: 'Medical Emergency', label: 'Medical Emergency' },
                      { value: 'Supplies Needed', label: 'Supplies / Food Needed' },
                      { value: 'Search & Rescue', label: 'Search & Rescue' },
                      { value: 'Infrastructure Damage', label: 'Infrastructure Damage' },
                    ]}
                  />

                  {/* Location */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <label className="block text-sm font-medium text-[var(--color-on-surface-variant)]">
                        Location
                      </label>
                      <button
                        type="button"
                        onClick={handleGetCurrentLocation}
                        disabled={isFetchingLocation}
                        className="text-xs font-medium text-[var(--color-primary)] hover:underline flex items-center gap-1 disabled:opacity-50"
                      >
                        {isFetchingLocation ? (
                          <>
                            <svg className="animate-spin h-3 w-3" viewBox="0 0 24 24">
                              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                            </svg>
                            Locating...
                          </>
                        ) : (
                          <>
                            <Icon name="my_location" size={14} />
                            Use current location
                          </>
                        )}
                      </button>
                    </div>
                    <div className="relative">
                      <Icon 
                        name="location_on" 
                        size={20} 
                        className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--color-on-surface-variant)]" 
                      />
                      <input
                        type="text"
                        value={formData.location}
                        onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                        placeholder="Address or landmark"
                        required
                        className="w-full pl-12 pr-4 py-3.5 rounded-xl bg-[var(--color-surface-variant)] text-[var(--color-on-surface)] placeholder:text-[var(--color-outline)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] transition-all"
                      />
                    </div>
                  </div>

                  {/* Severity */}
                  <div className="space-y-2">
                    <label className="block text-sm font-medium text-[var(--color-on-surface-variant)]">
                      Severity Level
                    </label>
                    <div className="flex gap-2">
                      {severityOptions.map((option) => (
                        <button
                          key={option.value}
                          type="button"
                          onClick={() => setFormData({ ...formData, severity: option.value })}
                          className={`
                            flex-1 py-3 px-3 rounded-xl text-xs font-medium transition-all
                            ${formData.severity === option.value 
                              ? option.value === 'HIGH' 
                                ? 'bg-[var(--color-error-container)] text-[var(--color-on-error-container)] ring-2 ring-[var(--color-error)]'
                                : option.value === 'MEDIUM'
                                ? 'bg-[var(--color-warning-container)] text-[var(--color-on-warning-container)] ring-2 ring-[var(--color-warning)]'
                                : 'bg-[var(--color-success-container)] text-[var(--color-on-success-container)] ring-2 ring-[var(--color-success)]'
                              : 'bg-[var(--color-surface-variant)] text-[var(--color-on-surface-variant)] hover:bg-[var(--color-surface-container-high)]'
                            }
                          `}
                        >
                          <Icon 
                            name={option.value === 'HIGH' ? 'priority_high' : option.value === 'MEDIUM' ? 'warning' : 'info'} 
                            size={16} 
                            className="mx-auto mb-1"
                          />
                          {option.value === 'HIGH' ? 'Critical' : option.value === 'MEDIUM' ? 'Urgent' : 'Low'}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Description */}
                  <div className="space-y-1">
                    <label className="block text-sm font-medium text-[var(--color-on-surface-variant)]">
                      Description
                    </label>
                    <textarea
                      value={formData.description}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      rows={3}
                      required
                      placeholder="Describe the situation in detail..."
                      className="w-full px-4 py-3 rounded-xl bg-[var(--color-surface-variant)] text-[var(--color-on-surface)] placeholder:text-[var(--color-outline)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] resize-none transition-all"
                    />
                    <p className="text-xs text-[var(--color-on-surface-variant)]">
                      AI will analyze your description to prioritize the response.
                    </p>
                  </div>

                  {/* Actions */}
                  <div className="flex gap-3 pt-2">
                    <Button 
                      type="button"
                      variant="outlined" 
                      onClick={onClose}
                      className="flex-1"
                    >
                      Cancel
                    </Button>
                    <Button 
                      type="submit"
                      variant="filled"
                      loading={isSubmitting}
                      icon="send"
                      className="flex-1 bg-[var(--color-error)] hover:bg-[#B91C1C]"
                    >
                      Send SOS
                    </Button>
                  </div>
                </form>
              </>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
