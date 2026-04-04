import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { UserProfile } from '../types';
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import { Icon, Card, Button, TextField, Select, Dialog } from './ui/M3Components';

// Fix Leaflet marker icon issue
const DefaultIcon = L.icon({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});
L.Marker.prototype.options.icon = DefaultIcon;

interface IncidentFormProps {
  onSubmit: (data: any) => Promise<void>;
  userProfile: UserProfile | null;
}

function LocationMarker({ position, setPosition }: { position: L.LatLng | null, setPosition: (pos: L.LatLng) => void }) {
  const map = useMapEvents({
    click(e) {
      setPosition(e.latlng);
      map.flyTo(e.latlng, map.getZoom());
    },
  });

  return position === null ? null : (
    <Marker position={position}></Marker>
  );
}

export const IncidentForm: React.FC<IncidentFormProps> = ({ onSubmit, userProfile }) => {
  const [formData, setFormData] = useState({ 
    name: userProfile?.displayName || '', 
    type: 'Medical Emergency', 
    description: '', 
    location: '' 
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isFetchingLocation, setIsFetchingLocation] = useState(false);
  const [showMapPicker, setShowMapPicker] = useState(false);
  const [mapPosition, setMapPosition] = useState<L.LatLng | null>(null);
  const [relayStatus, setRelayStatus] = useState<'idle' | 'relaying' | 'success' | 'error'>('idle');

  useEffect(() => {
    if (userProfile?.displayName) {
      setFormData(prev => ({ ...prev, name: userProfile.displayName || '' }));
    }
  }, [userProfile]);

  const reverseGeocode = async (lat: number, lon: number) => {
    try {
      const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}&zoom=18&addressdetails=1`);
      const data = await response.json();
      return data.display_name || `${lat.toFixed(6)}, ${lon.toFixed(6)}`;
    } catch (error) {
      return `${lat.toFixed(6)}, ${lon.toFixed(6)}`;
    }
  };

  const handleGetCurrentLocation = () => {
    if (!navigator.geolocation) {
      alert("Geolocation is not supported by your browser");
      return;
    }

    setIsFetchingLocation(true);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        const address = await reverseGeocode(latitude, longitude);
        setFormData(prev => ({ ...prev, location: address }));
        setIsFetchingLocation(false);
      },
      (error) => {
        console.error("Error fetching location:", error);
        setIsFetchingLocation(false);
        alert("Unable to retrieve your location. Please enter it manually.");
      }
    );
  };

  const handleMapConfirm = async () => {
    if (mapPosition) {
      setIsFetchingLocation(true);
      const address = await reverseGeocode(mapPosition.lat, mapPosition.lng);
      setFormData(prev => ({ ...prev, location: address }));
      setIsFetchingLocation(false);
      setShowMapPicker(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setRelayStatus('relaying');
    
    try {
      await onSubmit(formData);
      setRelayStatus('success');
      setFormData({ 
        name: userProfile?.displayName || '', 
        type: 'Medical Emergency', 
        description: '', 
        location: '' 
      });
      setTimeout(() => setRelayStatus('idle'), 3000);
    } catch (error) {
      setRelayStatus('error');
      setTimeout(() => setRelayStatus('idle'), 3000);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      className="max-w-2xl mx-auto"
    >
      <div className="mb-6">
        <h2 className="text-xl font-semibold text-[var(--color-on-surface)]">Create Incident Ticket</h2>
        <p className="text-sm text-[var(--color-on-surface-variant)] mt-1">
          Submit a new request to the network. AI will automatically triage and route this to the nearest available responder.
        </p>
      </div>

      <Card className="overflow-hidden">
        {relayStatus === 'relaying' || relayStatus === 'success' ? (
          <div className="p-12 flex flex-col items-center justify-center text-center min-h-[400px]">
            {relayStatus === 'relaying' ? (
              <>
                <div className="relative w-24 h-24 mb-6">
                  <div className="absolute inset-0 rounded-full border-2 border-[var(--color-primary)] opacity-20 animate-ping" />
                  <div className="absolute inset-4 rounded-full border-2 border-[var(--color-primary)] opacity-40 animate-ping" style={{ animationDelay: '0.3s' }} />
                  <div className="absolute inset-8 rounded-full bg-[var(--color-primary-container)] flex items-center justify-center">
                    <Icon name="sensors" size={28} className="text-[var(--color-primary)] animate-pulse" />
                  </div>
                </div>
                <h3 className="text-lg font-semibold text-[var(--color-on-surface)] mb-2">Transmitting Packet</h3>
                <p className="text-sm text-[var(--color-on-surface-variant)]">Finding optimal path through local network...</p>
              </>
            ) : (
              <motion.div 
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
              >
                <div className="w-20 h-20 bg-[var(--color-success-container)] rounded-full flex items-center justify-center mx-auto mb-6">
                  <Icon name="check_circle" size={40} className="text-[var(--color-success)]" filled />
                </div>
                <h3 className="text-lg font-semibold text-[var(--color-on-surface)] mb-2">Ticket Logged Successfully</h3>
                <p className="text-sm text-[var(--color-on-surface-variant)]">The incident has been registered and is pending assignment.</p>
              </motion.div>
            )}
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <TextField
                label="Reporter Name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Your name"
                required
                leadingIcon="person"
              />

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
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label className="block text-sm font-medium text-[var(--color-on-surface-variant)]">
                  Location
                </label>
                <div className="flex gap-2">
                  <button 
                    type="button"
                    onClick={() => setShowMapPicker(true)}
                    className="text-xs font-medium text-[var(--color-on-surface-variant)] hover:text-[var(--color-on-surface)] flex items-center gap-1 px-3 py-1.5 bg-[var(--color-surface-variant)] rounded-full transition-colors"
                  >
                    <Icon name="map" size={14} />
                    Pick on Map
                  </button>
                  <button 
                    type="button"
                    onClick={handleGetCurrentLocation}
                    disabled={isFetchingLocation}
                    className="text-xs font-medium text-[var(--color-primary)] hover:text-[var(--color-primary)] flex items-center gap-1 px-3 py-1.5 bg-[var(--color-primary-container)] rounded-full transition-colors disabled:opacity-50"
                  >
                    {isFetchingLocation ? (
                      <>
                        <svg className="animate-spin h-3.5 w-3.5" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                        </svg>
                        Locating...
                      </>
                    ) : (
                      <>
                        <Icon name="my_location" size={14} />
                        Use Current
                      </>
                    )}
                  </button>
                </div>
              </div>
              <div className="relative">
                <Icon 
                  name="location_on" 
                  size={20} 
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--color-on-surface-variant)]" 
                />
                <input 
                  required 
                  type="text" 
                  value={formData.location} 
                  onChange={(e) => setFormData({ ...formData, location: e.target.value })} 
                  placeholder="Address or landmark"
                  className="w-full pl-12 pr-4 py-3.5 rounded-xl bg-[var(--color-surface-variant)] text-[var(--color-on-surface)] placeholder:text-[var(--color-outline)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] transition-all"
                />
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex justify-between items-end">
                <label className="block text-sm font-medium text-[var(--color-on-surface-variant)]">
                  Situation Report
                </label>
                <span className="text-[10px] font-medium text-[var(--color-primary)] bg-[var(--color-primary-container)] px-2.5 py-1 rounded-full">
                  AI Priority Triage Active
                </span>
              </div>
              <textarea 
                required 
                rows={4}
                value={formData.description} 
                onChange={(e) => setFormData({ ...formData, description: e.target.value })} 
                placeholder="Describe the current situation accurately. Natural language processing will automatically assign priority."
                className="w-full px-4 py-3 rounded-xl bg-[var(--color-surface-variant)] text-[var(--color-on-surface)] placeholder:text-[var(--color-outline)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] resize-none transition-all"
              />
            </div>

            <div className="pt-2">
              <Button 
                type="submit"
                variant="filled"
                icon="send"
                loading={isSubmitting}
                className="w-full sm:w-auto"
              >
                Submit Ticket
              </Button>
            </div>
          </form>
        )}
      </Card>

      {/* Map Picker Dialog */}
      <Dialog
        open={showMapPicker}
        onClose={() => setShowMapPicker(false)}
        title="Pick Incident Location"
        actions={
          <>
            <Button variant="text" onClick={() => setShowMapPicker(false)}>Cancel</Button>
            <Button 
              variant="filled" 
              onClick={handleMapConfirm}
              disabled={!mapPosition || isFetchingLocation}
            >
              {isFetchingLocation ? 'Processing...' : 'Confirm Location'}
            </Button>
          </>
        }
      >
        <div className="h-[300px] rounded-xl overflow-hidden -mx-6 -mt-2">
          <MapContainer center={[51.505, -0.09]} zoom={13} scrollWheelZoom={true} style={{ height: '100%', width: '100%' }}>
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
            />
            <LocationMarker position={mapPosition} setPosition={setMapPosition} />
          </MapContainer>
        </div>
        <p className="text-xs text-[var(--color-on-surface-variant)] mt-3 text-center">
          Click on the map to select a location
        </p>
      </Dialog>
    </motion.div>
  );
};
