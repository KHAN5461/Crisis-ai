import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { IncidentRequest } from '../types';
import { motion } from 'motion/react';
import { MapPin, AlertTriangle, User, CheckCircle2, Crosshair } from 'lucide-react';

// Helper component to handle map centering
const ChangeView = ({ center, zoom }: { center: [number, number], zoom: number }) => {
  const map = useMap();
  useEffect(() => {
    map.setView(center, zoom);
  }, [center, zoom, map]);
  return null;
};

interface MapViewProps {
  requests: IncidentRequest[];
  onComplete: (id: string) => Promise<void>;
}

export const MapView: React.FC<MapViewProps> = ({ requests, onComplete }) => {
  const [userLocation, setUserLocation] = useState<[number, number] | null>(null);
  const [mapCenter, setMapCenter] = useState<[number, number]>([34.0522, -118.2437]);
  const [zoom, setZoom] = useState(12);

  const activeRequests = requests.filter(r => r.status !== 'Completed');

  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          setUserLocation([latitude, longitude]);
          setMapCenter([latitude, longitude]);
          setZoom(14);
        },
        (error) => {
          console.error("Error getting location:", error);
        }
      );
    }
  }, []);

  const handleCenterOnMe = () => {
    if (userLocation) {
      setMapCenter(userLocation);
      setZoom(15);
    }
  };

  const getMarkerIcon = (priority: string) => {
    const color = priority === 'HIGH' ? '#ef4444' : priority === 'MEDIUM' ? '#fbbf24' : '#10b981';
    return L.divIcon({
      className: 'custom-div-icon',
      html: `<div style="background-color: ${color}; width: 16px; height: 16px; border-radius: 50%; border: 3px solid white; box-shadow: 0 0 15px ${color};"></div>`,
      iconSize: [16, 16],
      iconAnchor: [8, 8]
    });
  };

  const getUserIcon = () => {
    return L.divIcon({
      className: 'user-location-icon',
      html: `<div class="relative">
        <div class="absolute -inset-2 bg-blue-500/30 rounded-full animate-ping"></div>
        <div style="background-color: #3b82f6; width: 14px; height: 14px; border-radius: 50%; border: 2px solid white; box-shadow: 0 0 10px #3b82f6; position: relative; z-index: 10;"></div>
      </div>`,
      iconSize: [14, 14],
      iconAnchor: [7, 7]
    });
  };

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      className="h-[calc(100vh-12rem)] rounded-3xl overflow-hidden border border-slate-200/80 shadow-lg relative"
    >
      <MapContainer 
        center={mapCenter} 
        zoom={zoom} 
        style={{ height: '100%', width: '100%' }}
        scrollWheelZoom={true}
      >
        <ChangeView center={mapCenter} zoom={zoom} />
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
        />
        
        {userLocation && (
          <Marker position={userLocation} icon={getUserIcon()}>
            <Popup>
              <div className="p-1 text-[10px] font-bold text-slate-900">Your Current Location</div>
            </Popup>
          </Marker>
        )}

        {activeRequests.map((req) => (
          req.lat && req.lng && (
            <Marker 
              key={req.id} 
              position={[req.lat, req.lng]}
              icon={getMarkerIcon(req.priority)}
            >
              <Popup className="custom-popup">
                <div className="p-3 min-w-[220px]">
                  <div className="flex justify-between items-start mb-3">
                    <span className={`text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded ${
                      req.priority === 'HIGH' ? 'bg-red-50 text-red-700 border border-red-100' :
                      req.priority === 'MEDIUM' ? 'bg-amber-50 text-amber-700 border border-amber-100' :
                      'bg-emerald-50 text-emerald-700 border border-emerald-100'
                    }`}>
                      {req.priority}
                    </span>
                    <span className="text-[9px] font-semibold text-slate-400 uppercase tracking-wider">#{req.id.slice(0, 6)}</span>
                  </div>
                  
                  <h3 className="font-bold text-slate-900 mb-1.5">{req.type}</h3>
                  <p className="text-xs text-slate-600 font-medium mb-4 leading-relaxed line-clamp-2">{req.description}</p>
                  
                  <div className="space-y-2 mb-4">
                    <div className="flex items-center gap-2 text-xs font-medium text-slate-600">
                      <MapPin size={14} className="text-slate-400" />
                      {req.location}
                    </div>
                    <div className="flex items-center gap-2 text-xs font-medium text-slate-600">
                      <User size={14} className="text-slate-400" />
                      {req.name}
                    </div>
                  </div>

                  <button 
                    onClick={() => onComplete(req.id)}
                    className="w-full bg-slate-900 text-white text-[11px] font-semibold py-2.5 rounded-lg hover:bg-slate-800 transition-all flex items-center justify-center gap-2 shadow-sm"
                  >
                    <CheckCircle2 size={14} />
                    Resolve Mission
                  </button>
                </div>
              </Popup>
            </Marker>
          )
        ))}
      </MapContainer>

      {/* Center on Me Button */}
      {userLocation && (
        <button 
          onClick={handleCenterOnMe}
          className="absolute top-6 right-6 z-[1000] bg-white p-3 rounded-2xl border border-slate-200 shadow-xl text-slate-600 hover:text-blue-600 transition-all active:scale-95"
          title="Center on my location"
        >
          <Crosshair size={20} />
        </button>
      )}

      {/* Legend Overlay */}
      <div className="absolute bottom-6 left-6 z-[1000] bg-white/90 backdrop-blur-md p-4 rounded-2xl border border-slate-200 shadow-xl">
        <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Priority Legend</h4>
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <div className="w-3 h-3 rounded-full bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.5)]"></div>
            <span className="text-[10px] font-bold text-slate-700">High Priority</span>
          </div>
          <div className="flex items-center gap-3">
            <div className="w-3 h-3 rounded-full bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.5)]"></div>
            <span className="text-[10px] font-bold text-slate-700">Medium Priority</span>
          </div>
          <div className="flex items-center gap-3">
            <div className="w-3 h-3 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]"></div>
            <span className="text-[10px] font-bold text-slate-700">Low Priority</span>
          </div>
        </div>
      </div>
    </motion.div>
  );
};
