import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { MapContainer, TileLayer, Marker, useMap, Circle, ZoomControl } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { IncidentRequest } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import { Icon, Card, Chip, Button, TextField } from './ui/M3Components';

// Helper component to handle map centering
const ChangeView = ({ center, zoom }: { center: [number, number], zoom: number }) => {
  const map = useMap();
  useEffect(() => {
    map.setView(center, zoom);
  }, [center, zoom, map]);
  return null;
};

// Marker clustering helper - groups nearby markers
const clusterMarkers = (requests: IncidentRequest[], zoom: number): Map<string, IncidentRequest[]> => {
  const clusters = new Map<string, IncidentRequest[]>();
  const precision = zoom < 10 ? 1 : zoom < 14 ? 2 : 3;
  
  requests.forEach(req => {
    if (req.lat && req.lng) {
      const key = `${req.lat.toFixed(precision)},${req.lng.toFixed(precision)}`;
      if (!clusters.has(key)) {
        clusters.set(key, []);
      }
      clusters.get(key)!.push(req);
    }
  });
  
  return clusters;
};

interface MapSectionProps {
  requests: IncidentRequest[];
  onComplete: (id: string) => Promise<void>;
  onOpenSOSForm: () => void;
  onSelectIncident?: (incident: IncidentRequest) => void;
  severityFilter?: 'all' | 'critical' | 'warning' | 'normal';
}

export const MapSection: React.FC<MapSectionProps> = ({ 
  requests, 
  onComplete, 
  onOpenSOSForm, 
  onSelectIncident,
  severityFilter = 'all'
}) => {
  const [userLocation, setUserLocation] = useState<[number, number] | null>(null);
  const [mapCenter, setMapCenter] = useState<[number, number]>([20.5937, 78.9629]);
  const [zoom, setZoom] = useState(5);
  const [mapStyle, setMapStyle] = useState<'dark' | 'light' | 'satellite'>('dark');
  const [showFilters, setShowFilters] = useState(false);
  const [priorityFilter, setPriorityFilter] = useState<string[]>(['HIGH', 'MEDIUM', 'LOW']);
  const [showClusters, setShowClusters] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMarker, setSelectedMarker] = useState<IncidentRequest | null>(null);
  const [isLocating, setIsLocating] = useState(false);

  // Apply severity filter from FAB
  const severityFilteredRequests = useMemo(() => {
    if (severityFilter === 'all') return requests;
    if (severityFilter === 'critical') return requests.filter(r => r.priority === 'HIGH' && r.status !== 'Completed');
    if (severityFilter === 'warning') return requests.filter(r => r.priority === 'MEDIUM' && r.status !== 'Completed');
    if (severityFilter === 'normal') return requests.filter(r => r.status === 'Completed');
    return requests;
  }, [requests, severityFilter]);

  const activeRequests = useMemo(() => 
    severityFilteredRequests.filter(r => 
      (severityFilter === 'normal' || r.status !== 'Completed') && 
      priorityFilter.includes(r.priority)
    ),
    [severityFilteredRequests, priorityFilter, severityFilter]
  );

  const filteredRequests = useMemo(() => {
    if (!searchQuery.trim()) return activeRequests;
    const query = searchQuery.toLowerCase();
    return activeRequests.filter(r => 
      r.location?.toLowerCase().includes(query) ||
      r.type?.toLowerCase().includes(query) ||
      r.description?.toLowerCase().includes(query)
    );
  }, [activeRequests, searchQuery]);

  const clusters = useMemo(() => 
    showClusters ? clusterMarkers(filteredRequests, zoom) : null,
    [filteredRequests, zoom, showClusters]
  );

  // Geolocation with real-time updates
  useEffect(() => {
    if (navigator.geolocation) {
      setIsLocating(true);
      const watchId = navigator.geolocation.watchPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          setUserLocation([latitude, longitude]);
          if (!userLocation) {
            setMapCenter([latitude, longitude]);
            setZoom(14);
          }
          setIsLocating(false);
        },
        (error) => {
          console.error("Error getting location:", error);
          setIsLocating(false);
        },
        { enableHighAccuracy: true, maximumAge: 30000, timeout: 27000 }
      );

      return () => navigator.geolocation.clearWatch(watchId);
    }
  }, []);

  const handleCenterOnMe = useCallback(() => {
    if (userLocation) {
      setMapCenter(userLocation);
      setZoom(15);
    }
  }, [userLocation]);

  const handleMarkerClick = useCallback((incident: IncidentRequest) => {
    setSelectedMarker(incident);
    if (onSelectIncident) {
      onSelectIncident(incident);
    }
  }, [onSelectIncident]);

  const togglePriorityFilter = useCallback((priority: string) => {
    setPriorityFilter(prev => 
      prev.includes(priority) 
        ? prev.filter(p => p !== priority)
        : [...prev, priority]
    );
  }, []);

  const getMarkerIcon = useCallback((priority: string, count?: number) => {
    const color = priority === 'HIGH' ? '#DC2626' : priority === 'MEDIUM' ? '#EAB308' : '#16A34A';
    const size = count && count > 1 ? 28 : 18;
    
    if (count && count > 1) {
      return L.divIcon({
        className: 'cluster-marker',
        html: `<div style="
          background: linear-gradient(135deg, ${color}, ${color}dd);
          width: ${size}px;
          height: ${size}px;
          border-radius: 50%;
          border: 3px solid white;
          box-shadow: 0 0 20px ${color}, 0 4px 12px rgba(0,0,0,0.4);
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 11px;
          font-weight: bold;
          color: white;
        ">${count}</div>`,
        iconSize: [size, size],
        iconAnchor: [size / 2, size / 2]
      });
    }
    
    return L.divIcon({
      className: 'custom-div-icon',
      html: `<div style="
        background: linear-gradient(135deg, ${color}, ${color}cc);
        width: ${size}px;
        height: ${size}px;
        border-radius: 50%;
        border: 3px solid white;
        box-shadow: 0 0 15px ${color}, 0 2px 8px rgba(0,0,0,0.3);
        animation: pulse 2s ease-in-out infinite;
      "></div>`,
      iconSize: [size, size],
      iconAnchor: [size / 2, size / 2]
    });
  }, []);

  const getUserIcon = useCallback(() => {
    return L.divIcon({
      className: 'user-location-icon',
      html: `<div style="position: relative;">
        <div style="position: absolute; inset: -12px; background: rgba(67, 56, 202, 0.15); border-radius: 50%; animation: ping 2s cubic-bezier(0, 0, 0.2, 1) infinite;"></div>
        <div style="position: absolute; inset: -6px; background: rgba(67, 56, 202, 0.25); border-radius: 50%;"></div>
        <div style="background: linear-gradient(135deg, #4338CA, #6366F1); width: 16px; height: 16px; border-radius: 50%; border: 3px solid white; box-shadow: 0 0 15px #4338CA, 0 2px 8px rgba(0,0,0,0.3); position: relative; z-index: 10;"></div>
      </div>`,
      iconSize: [16, 16],
      iconAnchor: [8, 8]
    });
  }, []);

  const mapTileUrls = {
    dark: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
    light: 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png',
    satellite: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'
  };

  return (
    <div className="w-full h-full flex flex-col bg-[var(--color-background)]">
      {/* Header Controls */}
      <div className="flex items-center justify-between px-4 py-3 bg-[var(--color-surface-container)] border-b border-[var(--color-outline-variant)]">
        <div className="flex items-center gap-3">
          <Icon name="map" size={24} className="text-[var(--color-primary)]" />
          <h2 className="text-lg font-semibold text-[var(--color-on-surface)]">Live Incident Map</h2>
          <Chip 
            label={`${filteredRequests.length} Active`} 
            color={filteredRequests.length > 0 ? 'warning' : 'success'} 
          />
        </div>
        
        <div className="flex items-center gap-2">
          {/* Search */}
          <div className="hidden sm:block w-64">
            <TextField
              placeholder="Search incidents..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              leadingIcon="search"
              className="text-sm"
            />
          </div>
          
          {/* Filter Toggle */}
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => setShowFilters(!showFilters)}
            className={`p-2 rounded-lg transition-colors ${
              showFilters 
                ? 'bg-[var(--color-primary)] text-[var(--color-on-primary)]' 
                : 'bg-[var(--color-surface-variant)] text-[var(--color-on-surface-variant)] hover:bg-[var(--color-surface-variant)]/80'
            }`}
            aria-label="Toggle filters"
          >
            <Icon name="filter_list" size={20} />
          </motion.button>

          {/* Map Style Selector */}
          <div className="hidden md:flex items-center gap-1 bg-[var(--color-surface-variant)] rounded-lg p-1">
            {(['dark', 'light', 'satellite'] as const).map((style) => (
              <button
                key={style}
                onClick={() => setMapStyle(style)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                  mapStyle === style 
                    ? 'bg-[var(--color-primary)] text-[var(--color-on-primary)]' 
                    : 'text-[var(--color-on-surface-variant)] hover:bg-[var(--color-surface)]/50'
                }`}
              >
                {style.charAt(0).toUpperCase() + style.slice(1)}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Filter Panel */}
      <AnimatePresence>
        {showFilters && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="bg-[var(--color-surface-container)] border-b border-[var(--color-outline-variant)] overflow-hidden"
          >
            <div className="px-4 py-3 flex flex-wrap items-center gap-4">
              {/* Mobile Search */}
              <div className="sm:hidden w-full">
                <TextField
                  placeholder="Search incidents..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  leadingIcon="search"
                />
              </div>
              
              {/* Priority Filters */}
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-[var(--color-on-surface-variant)]">Priority:</span>
                {['HIGH', 'MEDIUM', 'LOW'].map((priority) => (
                  <button
                    key={priority}
                    onClick={() => togglePriorityFilter(priority)}
                    className={`px-3 py-1 text-xs font-medium rounded-full transition-all ${
                      priorityFilter.includes(priority)
                        ? priority === 'HIGH' 
                          ? 'bg-[var(--color-error)] text-white'
                          : priority === 'MEDIUM'
                            ? 'bg-[var(--color-warning)] text-black'
                            : 'bg-[var(--color-success)] text-white'
                        : 'bg-[var(--color-surface-variant)] text-[var(--color-on-surface-variant)]'
                    }`}
                  >
                    {priority}
                  </button>
                ))}
              </div>

              {/* Cluster Toggle */}
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showClusters}
                  onChange={(e) => setShowClusters(e.target.checked)}
                  className="w-4 h-4 rounded border-[var(--color-outline)] text-[var(--color-primary)] focus:ring-[var(--color-primary)]"
                />
                <span className="text-xs font-medium text-[var(--color-on-surface-variant)]">Cluster markers</span>
              </label>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Map Container */}
      <div className="flex-1 relative">
        <MapContainer 
          center={mapCenter} 
          zoom={zoom} 
          style={{ height: '100%', width: '100%' }}
          scrollWheelZoom={true}
          zoomControl={false}
          className={`map-${mapStyle}`}
        >
          <ChangeView center={mapCenter} zoom={zoom} />
          <ZoomControl position="topright" />
          
          <TileLayer
            attribution='&copy; OpenStreetMap contributors'
            url={mapTileUrls[mapStyle]}
          />
          
          {/* User location with accuracy circle */}
          {userLocation && (
            <>
              <Circle 
                center={userLocation} 
                radius={100} 
                pathOptions={{ 
                  color: '#4338CA', 
                  fillColor: '#4338CA', 
                  fillOpacity: 0.1,
                  weight: 1
                }} 
              />
              <Marker position={userLocation} icon={getUserIcon()} />
            </>
          )}

          {/* Incident markers */}
          {showClusters && clusters ? (
            Array.from(clusters.entries()).map(([key, incidents]) => {
              const firstIncident = incidents[0];
              const highestPriority = incidents.reduce((acc, inc) => {
                if (inc.priority === 'HIGH') return 'HIGH';
                if (inc.priority === 'MEDIUM' && acc !== 'HIGH') return 'MEDIUM';
                return acc;
              }, 'LOW');
              
              return (
                <Marker
                  key={key}
                  position={[firstIncident.lat!, firstIncident.lng!]}
                  icon={getMarkerIcon(highestPriority, incidents.length)}
                  eventHandlers={{
                    click: () => handleMarkerClick(firstIncident)
                  }}
                />
              );
            })
          ) : (
            filteredRequests.map((req) => (
              req.lat && req.lng && (
                <Marker 
                  key={req.id} 
                  position={[req.lat, req.lng]}
                  icon={getMarkerIcon(req.priority)}
                  eventHandlers={{
                    click: () => handleMarkerClick(req)
                  }}
                />
              )
            ))
          )}
        </MapContainer>

        {/* Map Overlay Controls */}
        <div className="absolute inset-0 pointer-events-none z-[1000]">
          {/* Top-Left Stats */}
          <div className="absolute top-4 left-4 pointer-events-auto">
            <Card className="p-3 bg-[var(--color-surface-container)]/95 backdrop-blur-sm">
              <div className="flex items-center gap-4 text-xs">
                <div className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-[var(--color-error)]"></span>
                  <span className="text-[var(--color-on-surface)]">{activeRequests.filter(r => r.priority === 'HIGH').length}</span>
                </div>
                <div className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-[var(--color-warning)]"></span>
                  <span className="text-[var(--color-on-surface)]">{activeRequests.filter(r => r.priority === 'MEDIUM').length}</span>
                </div>
                <div className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-[var(--color-success)]"></span>
                  <span className="text-[var(--color-on-surface)]">{activeRequests.filter(r => r.priority === 'LOW').length}</span>
                </div>
              </div>
            </Card>
          </div>

          {/* Center on Me Button */}
          <div className="absolute top-20 right-4 pointer-events-auto flex flex-col gap-2">
            <motion.button 
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={handleCenterOnMe}
              disabled={!userLocation || isLocating}
              className="w-10 h-10 bg-[var(--color-surface-container)] rounded-lg border border-[var(--color-outline-variant)] shadow-lg flex items-center justify-center text-[var(--color-on-surface-variant)] hover:bg-[var(--color-surface-variant)] transition-colors disabled:opacity-50"
              title="Center on my location"
              aria-label="Center map on my location"
            >
              <Icon name={isLocating ? 'sync' : 'my_location'} size={20} className={isLocating ? 'animate-spin' : ''} />
            </motion.button>
          </div>

          {/* SOS Button */}
          <div className="absolute bottom-6 right-6 pointer-events-auto">
            <motion.button
              whileHover={{ scale: 1.08 }}
              whileTap={{ scale: 0.92 }}
              onClick={onOpenSOSForm}
              className="flex items-center gap-2 px-6 py-3 rounded-full bg-[var(--color-error)] text-[var(--color-on-error)] font-semibold shadow-xl hover:bg-[#B91C1C] transition-all"
              aria-label="Open SOS form"
            >
              <Icon name="sos" size={20} />
              <span>Emergency SOS</span>
            </motion.button>
          </div>

          {/* Legend */}
          <div className="absolute bottom-6 left-6 pointer-events-auto hidden sm:block">
            <Card className="p-4 bg-[var(--color-surface-container)]/95 backdrop-blur-sm">
              <h4 className="text-xs font-medium text-[var(--color-on-surface-variant)] mb-3">Priority Legend</h4>
              <div className="space-y-2">
                <div className="flex items-center gap-3">
                  <div className="w-3 h-3 rounded-full bg-[var(--color-error)] shadow-[0_0_8px_var(--color-error)]" />
                  <span className="text-xs text-[var(--color-on-surface)]">High Priority</span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-3 h-3 rounded-full bg-[var(--color-warning)] shadow-[0_0_8px_var(--color-warning)]" />
                  <span className="text-xs text-[var(--color-on-surface)]">Medium Priority</span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-3 h-3 rounded-full bg-[var(--color-success)] shadow-[0_0_8px_var(--color-success)]" />
                  <span className="text-xs text-[var(--color-on-surface)]">Low Priority</span>
                </div>
              </div>
            </Card>
          </div>
        </div>

        {/* Selected Incident Preview */}
        <AnimatePresence>
          {selectedMarker && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
              className="absolute bottom-24 left-1/2 -translate-x-1/2 w-80 max-w-[calc(100%-2rem)] z-[1001] pointer-events-auto"
            >
              <Card className="p-4 bg-[var(--color-surface-container)]/98 backdrop-blur-md shadow-2xl">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <Chip 
                      label={selectedMarker.priority} 
                      color={selectedMarker.priority === 'HIGH' ? 'error' : selectedMarker.priority === 'MEDIUM' ? 'warning' : 'success'} 
                    />
                    <span className="text-xs text-[var(--color-outline)] font-mono">
                      #{selectedMarker.id.slice(0, 8)}
                    </span>
                  </div>
                  <button 
                    onClick={() => setSelectedMarker(null)}
                    className="p-1 rounded-full hover:bg-[var(--color-surface-variant)]"
                  >
                    <Icon name="close" size={16} />
                  </button>
                </div>
                <h3 className="font-semibold text-[var(--color-on-surface)] mb-1">{selectedMarker.type}</h3>
                <p className="text-sm text-[var(--color-on-surface-variant)] line-clamp-2 mb-3">{selectedMarker.description}</p>
                <div className="flex items-center gap-2 text-xs text-[var(--color-on-surface-variant)] mb-3">
                  <Icon name="location_on" size={14} />
                  <span className="truncate">{selectedMarker.location}</span>
                </div>
                <Button 
                  variant="filled" 
                  icon="visibility"
                  onClick={() => {
                    if (onSelectIncident) onSelectIncident(selectedMarker);
                    setSelectedMarker(null);
                  }}
                  className="w-full text-sm"
                >
                  View Details
                </Button>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};
