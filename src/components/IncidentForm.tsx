import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { User, ShieldAlert, MapPin, Info, Send, Radio, CheckCircle2, Loader2, Navigation, X, Map as MapIcon } from 'lucide-react';
import { UserProfile } from '../types';
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import L from 'leaflet';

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

const MeshRadarIllustration = () => (
  <div className="relative w-32 h-32 mx-auto mb-6 flex items-center justify-center">
    <div className="absolute inset-0 border border-blue-500/20 rounded-full animate-ping" style={{ animationDuration: '3s' }}></div>
    <div className="absolute inset-4 border border-blue-500/40 rounded-full animate-ping" style={{ animationDuration: '3s', animationDelay: '0.5s' }}></div>
    <div className="absolute inset-8 border border-blue-500/60 rounded-full animate-ping" style={{ animationDuration: '3s', animationDelay: '1s' }}></div>
    <div className="relative z-10 w-12 h-12 bg-blue-600 rounded-full flex items-center justify-center shadow-[0_0_30px_rgba(37,99,235,0.6)]">
      <Radio className="text-white animate-pulse" size={24} />
    </div>
  </div>
);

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
      setFormData(prev => ({ ...prev, name: userProfile.displayName }));
    }
  }, [userProfile]);

  const reverseGeocode = async (lat: number, lon: number) => {
    try {
      const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}&zoom=18&addressdetails=1`);
      const data = await response.json();
      return data.display_name || `${lat.toFixed(6)}, ${lon.toFixed(6)}`;
    } catch (error) {
      console.error("Reverse geocoding error:", error);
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
      // We don't call handleFirestoreError here because onSubmit already handles it
      // and throws the error up. We just want to catch it to update the UI state.
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      className="max-w-3xl mx-auto"
    >
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Create Incident Ticket</h2>
        <p className="text-slate-500 mt-1">Submit a new request to the local mesh network. AI will automatically triage and route this to the nearest available responder.</p>
      </div>

      <div className="glass-panel rounded-3xl shadow-sm overflow-hidden">
        {relayStatus === 'relaying' || relayStatus === 'success' ? (
          <div className="p-16 flex flex-col items-center justify-center text-center min-h-[400px]">
             {relayStatus === 'relaying' ? (
               <>
                 <MeshRadarIllustration />
                 <h3 className="text-xl font-bold text-slate-900 mb-2">Transmitting Packet</h3>
                 <p className="text-slate-500 max-w-sm">Finding optimal offline path through local peer-to-peer nodes...</p>
               </>
             ) : (
               <motion.div 
                 initial={{ opacity: 0, scale: 0.5 }}
                 animate={{ opacity: 1, scale: 1 }}
                 className="animate-in zoom-in duration-300"
               >
                 <div className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-6">
                   <CheckCircle2 size={40} className="text-emerald-600" />
                 </div>
                 <h3 className="text-xl font-bold text-slate-900 mb-2">Ticket Logged Successfully</h3>
                 <p className="text-slate-500">The incident has been registered and is pending assignment.</p>
               </motion.div>
             )}
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-8 space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700 flex items-center gap-2">
                  <User size={16} className="text-slate-400" /> Reporter Name
                </label>
                <input required type="text" 
                  className="w-full p-4 bg-slate-100/50 border-none focus:bg-white focus:ring-2 focus:ring-blue-500/20 rounded-2xl transition-all outline-none text-slate-900 shadow-inner"
                  value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})} placeholder="e.g. Jane Doe"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700 flex items-center gap-2">
                  <ShieldAlert size={16} className="text-slate-400" /> Incident Type
                </label>
                <select 
                  className="w-full p-4 bg-slate-100/50 border-none focus:bg-white focus:ring-2 focus:ring-blue-500/20 rounded-2xl transition-all outline-none text-slate-900 shadow-inner"
                  value={formData.type} onChange={(e) => setFormData({...formData, type: e.target.value})}
                >
                  <option value="Medical Emergency">Medical Emergency</option>
                  <option value="Supplies Needed">Supplies / Food Needed</option>
                  <option value="Search & Rescue">Search & Rescue</option>
                  <option value="Infrastructure Damage">Infrastructure Damage</option>
                </select>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <label className="text-sm font-semibold text-slate-700 flex items-center gap-2">
                  <MapPin size={16} className="text-slate-400" /> Exact Location / Address
                </label>
                <div className="flex gap-2">
                  <button 
                    type="button"
                    onClick={() => setShowMapPicker(true)}
                    className="text-[11px] font-bold text-slate-600 hover:text-slate-900 flex items-center gap-1.5 bg-slate-200/50 hover:bg-slate-200 px-4 py-2 rounded-full transition-colors"
                  >
                    <MapIcon size={12} />
                    Pick on Map
                  </button>
                  <button 
                    type="button"
                    onClick={handleGetCurrentLocation}
                    disabled={isFetchingLocation}
                    className="text-[11px] font-bold text-blue-700 hover:text-blue-800 flex items-center gap-1.5 bg-blue-100/50 hover:bg-blue-100 px-4 py-2 rounded-full transition-colors disabled:opacity-50"
                  >
                    {isFetchingLocation ? (
                      <Loader2 size={12} className="animate-spin" />
                    ) : (
                      <Navigation size={12} />
                    )}
                    {isFetchingLocation ? 'Locating...' : 'Use Current Location'}
                  </button>
                </div>
              </div>
              <input required type="text" 
                className="w-full p-4 bg-slate-100/50 border-none focus:bg-white focus:ring-2 focus:ring-blue-500/20 rounded-2xl transition-all outline-none text-slate-900 shadow-inner"
                value={formData.location} onChange={(e) => setFormData({...formData, location: e.target.value})} placeholder="Specific landmark, street, or GPS coordinates"
              />
            </div>

            <div className="space-y-2">
              <div className="flex justify-between items-end">
                <label className="text-sm font-semibold text-slate-700 flex items-center gap-2">
                  <Info size={16} className="text-slate-400" /> Situation Report
                </label>
                <span className="text-[10px] font-bold text-blue-600 bg-blue-50 px-3 py-1 rounded-full border border-blue-100/50 uppercase tracking-wider">AI Priority Triage Active</span>
              </div>
              <textarea required rows={4}
                className="w-full p-4 bg-slate-100/50 border-none focus:bg-white focus:ring-2 focus:ring-blue-500/20 rounded-2xl transition-all outline-none text-slate-900 resize-none shadow-inner"
                value={formData.description} onChange={(e) => setFormData({...formData, description: e.target.value})} placeholder="Describe the current situation accurately. Natural language processing will automatically assign priority."
              ></textarea>
            </div>

            <div className="pt-6 flex justify-end">
              <button disabled={isSubmitting} className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-3.5 px-8 rounded-full flex items-center gap-2 transition-colors shadow-md shadow-blue-600/20 disabled:opacity-50 w-full sm:w-auto justify-center">
                <Send size={18} />
                Transmit Ticket
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Map Picker Modal */}
      <AnimatePresence>
        {showMapPicker && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl overflow-hidden border border-slate-200/50"
            >
              <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                <h3 className="text-lg font-bold text-slate-900">Pick Incident Location</h3>
                <button onClick={() => setShowMapPicker(false)} className="w-8 h-8 flex items-center justify-center rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-200 transition-colors">
                  <X size={20} />
                </button>
              </div>
              <div className="h-[400px] w-full relative">
                <MapContainer center={[51.505, -0.09]} zoom={13} scrollWheelZoom={true} style={{ height: '100%', width: '100%' }}>
                  <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                    url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
                  />
                  <LocationMarker position={mapPosition} setPosition={setMapPosition} />
                </MapContainer>
              </div>
              <div className="p-5 bg-white flex gap-3 border-t border-slate-100">
                <button 
                  onClick={handleMapConfirm}
                  disabled={!mapPosition || isFetchingLocation}
                  className="flex-1 bg-slate-900 text-white font-semibold py-3 rounded-full hover:bg-slate-800 transition-colors disabled:opacity-50 shadow-sm"
                >
                  {isFetchingLocation ? 'Processing...' : 'Confirm Location'}
                </button>
                <button onClick={() => setShowMapPicker(false)} className="px-6 bg-white border border-slate-200 text-slate-700 font-semibold py-3 rounded-full hover:bg-slate-50 transition-colors">
                  Cancel
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};
