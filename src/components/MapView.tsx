import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { IncidentRequest } from '../types';
import { motion } from 'motion/react';
import { Icon, FAB, Card, Chip, Button } from './ui/M3Components';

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
  onOpenSOSForm: () => void;
}

export const MapView: React.FC<MapViewProps> = ({ requests, onComplete, onOpenSOSForm }) => {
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
    const color = priority === 'HIGH' ? '#DC2626' : priority === 'MEDIUM' ? '#EAB308' : '#16A34A';
    return L.divIcon({
      className: 'custom-div-icon',
      html: `<div style="background-color: ${color}; width: 16px; height: 16px; border-radius: 50%; border: 3px solid white; box-shadow: 0 0 15px ${color}, 0 2px 8px rgba(0,0,0,0.3);"></div>`,
      iconSize: [16, 16],
      iconAnchor: [8, 8]
    });
  };

  const getUserIcon = () => {
    return L.divIcon({
      className: 'user-location-icon',
      html: `<div class="relative">
        <div style="position: absolute; inset: -8px; background-color: rgba(67, 56, 202, 0.2); border-radius: 50%; animation: ping 2s cubic-bezier(0, 0, 0.2, 1) infinite;"></div>
        <div style="background-color: #4338CA; width: 14px; height: 14px; border-radius: 50%; border: 3px solid white; box-shadow: 0 0 10px #4338CA; position: relative; z-index: 10;"></div>
      </div>`,
      iconSize: [14, 14],
      iconAnchor: [7, 7]
    });
  };

  const getPriorityColor = (priority: string): 'error' | 'warning' | 'success' => {
    switch (priority) {
      case 'HIGH': return 'error';
      case 'MEDIUM': return 'warning';
      default: return 'success';
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      className="w-full h-[calc(100vh-120px)] rounded-2xl overflow-hidden border border-[var(--color-outline-variant)] shadow-lg relative bg-[var(--color-surface)]"
    >
      <MapContainer 
        center={mapCenter} 
        zoom={zoom} 
        style={{ height: '100%', width: '100%' }}
        scrollWheelZoom={true}
        className="dark-map"
      >
        <ChangeView center={mapCenter} zoom={zoom} />
        {/* Dark tile layer */}
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
        />
        
        {userLocation && (
          <Marker position={userLocation} icon={getUserIcon()}>
            <Popup>
              <div className="p-2 text-sm font-medium text-[var(--color-on-surface)]">Your Location</div>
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
              <Popup className="m3-popup">
                <div className="p-4 min-w-[240px] bg-[var(--color-surface-container)]">
                  <div className="flex justify-between items-start mb-3">
                    <Chip label={req.priority} color={getPriorityColor(req.priority)} />
                    <span className="text-xs font-mono text-[var(--color-outline)]">#{req.id.slice(0, 6)}</span>
                  </div>
                  
                  <h3 className="font-semibold text-[var(--color-on-surface)] mb-2">{req.type}</h3>
                  <p className="text-xs text-[var(--color-on-surface-variant)] mb-4 line-clamp-2">{req.description}</p>
                  
                  <div className="space-y-2 mb-4">
                    <div className="flex items-center gap-2 text-xs text-[var(--color-on-surface-variant)]">
                      <Icon name="location_on" size={14} />
                      {req.location}
                    </div>
                    <div className="flex items-center gap-2 text-xs text-[var(--color-on-surface-variant)]">
                      <Icon name="person" size={14} />
                      {req.name}
                    </div>
                  </div>

                  <Button 
                    variant="filled"
                    icon="check_circle"
                    onClick={() => onComplete(req.id)}
                    className="w-full text-xs"
                  >
                    Resolve Mission
                  </Button>
                </div>
              </Popup>
            </Marker>
          )
        ))}
      </MapContainer>

      {/* Map Controls Container - Positioned to avoid overlap */}
      <div className="absolute inset-0 pointer-events-none">
        {/* Top-Right Controls */}
        <div className="absolute top-4 right-4 z-[1000] flex flex-col gap-2 pointer-events-auto">
          {userLocation && (
            <motion.button 
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={handleCenterOnMe}
              className="w-12 h-12 bg-[var(--color-surface-container)] rounded-xl border border-[var(--color-outline-variant)] shadow-lg flex items-center justify-center text-[var(--color-on-surface-variant)] hover:bg-[var(--color-surface-variant)] transition-colors"
              title="Center on my location"
              aria-label="Center map on my location"
            >
              <Icon name="my_location" size={22} />
            </motion.button>
          )}
        </div>

        {/* Bottom-Right Controls (SOS) */}
        <div className="absolute bottom-6 right-6 z-[1000] pointer-events-auto">
          <motion.button
            whileHover={{ scale: 1.08 }}
            whileTap={{ scale: 0.92 }}
            onClick={onOpenSOSForm}
            className="flex items-center gap-2 px-6 py-3 rounded-full bg-[var(--color-error)] text-[var(--color-on-error)] font-semibold shadow-lg hover:bg-[#B91C1C] transition-all active:shadow-md"
            aria-label="Open SOS form"
          >
            <Icon name="sos" size={20} />
            <span className="hidden sm:inline">SOS</span>
          </motion.button>
        </div>

        {/* Bottom-Left Legend Card */}
        <div className="absolute bottom-6 left-6 z-[999] pointer-events-auto">
          <Card className="p-4 bg-[var(--color-surface-container)]/95 backdrop-blur-sm border border-[var(--color-outline-variant)]">
            <h4 className="text-xs font-medium text-[var(--color-on-surface-variant)] mb-3">Priority Legend</h4>
            <div className="space-y-2">
              <div className="flex items-center gap-3">
                <div className="w-3 h-3 rounded-full bg-[var(--color-error)] shadow-[0_0_8px_var(--color-error)]" />
                <span className="text-xs font-medium text-[var(--color-on-surface)]">High Priority</span>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-3 h-3 rounded-full bg-[var(--color-warning)] shadow-[0_0_8px_var(--color-warning)]" />
                <span className="text-xs font-medium text-[var(--color-on-surface)]">Medium Priority</span>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-3 h-3 rounded-full bg-[var(--color-success)] shadow-[0_0_8px_var(--color-success)]" />
                <span className="text-xs font-medium text-[var(--color-on-surface)]">Low Priority</span>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </motion.div>
  );
};
