import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { MapContainer, TileLayer, Marker, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { IncidentRequest } from '../types';
import { Icon, Card, Chip, Button } from './ui/M3Components';

interface IncidentDetailProps {
  incident: IncidentRequest | null;
  onClose: () => void;
  onResolve?: (id: string) => Promise<void>;
}

const ChangeView = ({ center, zoom }: { center: [number, number], zoom: number }) => {
  const map = useMap();
  useEffect(() => {
    map.setView(center, zoom);
  }, [center, zoom, map]);
  return null;
};

export const IncidentDetail: React.FC<IncidentDetailProps> = ({
  incident,
  onClose,
  onResolve
}) => {
  const [isResolving, setIsResolving] = useState(false);

  if (!incident) {
    return null;
  }

  const getPriorityColor = (priority: string): 'error' | 'warning' | 'success' => {
    switch (priority) {
      case 'HIGH': return 'error';
      case 'MEDIUM': return 'warning';
      default: return 'success';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Pending': return 'bg-[var(--color-warning)]';
      case 'Assigned': return 'bg-[var(--color-primary)]';
      case 'Completed': return 'bg-[var(--color-success)]';
      default: return 'bg-[var(--color-outline)]';
    }
  };

  const getMarkerIcon = () => {
    const color = incident.priority === 'HIGH' ? '#DC2626' : incident.priority === 'MEDIUM' ? '#EAB308' : '#16A34A';
    return L.divIcon({
      className: 'custom-div-icon',
      html: `<div style="background-color: ${color}; width: 20px; height: 20px; border-radius: 50%; border: 3px solid white; box-shadow: 0 0 15px ${color}, 0 2px 8px rgba(0,0,0,0.3);"></div>`,
      iconSize: [20, 20],
      iconAnchor: [10, 10]
    });
  };

  const handleResolve = async () => {
    if (onResolve && !isResolving) {
      setIsResolving(true);
      try {
        await onResolve(incident.id);
        onClose();
      } catch (error) {
        console.error('Error resolving incident:', error);
      } finally {
        setIsResolving(false);
      }
    }
  };

  const hasLocation = incident.lat && incident.lng;
  const mapCenter: [number, number] = hasLocation ? [incident.lat!, incident.lng!] : [34.0522, -118.2437];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 20 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm md:bg-transparent md:backdrop-blur-none"
    >
      <Card className="w-full max-w-2xl max-h-[90vh] overflow-y-auto md:fixed md:bottom-8 md:right-8 md:max-w-sm md:max-h-[80vh]">
        {/* Close Button */}
        <div className="sticky top-0 p-4 border-b border-[var(--color-outline-variant)] flex items-center justify-between bg-[var(--color-surface)] z-10">
          <h2 className="font-semibold text-[var(--color-on-surface)]">Incident Details</h2>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-[var(--color-surface-container)] transition-colors"
            aria-label="Close incident details"
          >
            <Icon name="close" size={24} />
          </button>
        </div>

        {/* Content */}
        <div className="p-4 space-y-4">
          {/* Header with Priority and Status */}
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-lg font-bold text-[var(--color-on-surface)]">
                {incident.type}
              </h3>
              <p className="text-xs text-[var(--color-on-surface-variant)] mt-1">
                #{incident.id.slice(0, 8)}
              </p>
            </div>
            <div className="flex gap-2">
              <Chip label={incident.priority} color={getPriorityColor(incident.priority)} />
              <Chip label={incident.status} />
            </div>
          </div>

          {/* Description */}
          <div>
            <h4 className="text-xs font-semibold text-[var(--color-on-surface-variant)] uppercase mb-2">
              Description
            </h4>
            <p className="text-sm text-[var(--color-on-surface)]">
              {incident.description}
            </p>
          </div>

          {/* Requester Info */}
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <Icon name="person" size={20} className="text-[var(--color-primary)]" />
              <div>
                <p className="text-xs text-[var(--color-on-surface-variant)]">Requester</p>
                <p className="text-sm font-medium text-[var(--color-on-surface)]">
                  {incident.name}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <Icon name="location_on" size={20} className="text-[var(--color-primary)]" />
              <div>
                <p className="text-xs text-[var(--color-on-surface-variant)]">Location</p>
                <p className="text-sm font-medium text-[var(--color-on-surface)]">
                  {incident.location}
                </p>
              </div>
            </div>

            {incident.assignedTo && (
              <div className="flex items-center gap-3">
                <Icon name="engineering" size={20} className="text-[var(--color-primary)]" />
                <div>
                  <p className="text-xs text-[var(--color-on-surface-variant)]">Assigned to</p>
                  <p className="text-sm font-medium text-[var(--color-on-surface)]">
                    {incident.assignedTo}
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Map with Pinned Location */}
          {hasLocation && (
            <div className="space-y-2">
              <h4 className="text-xs font-semibold text-[var(--color-on-surface-variant)] uppercase">
                Location on Map
              </h4>
              <div className="rounded-lg overflow-hidden border border-[var(--color-outline-variant)] h-64 bg-[var(--color-surface-container)]">
                <MapContainer
                  center={mapCenter}
                  zoom={15}
                  style={{ height: '100%', width: '100%' }}
                  scrollWheelZoom={false}
                  dragging={true}
                  className="rounded-lg"
                >
                  <ChangeView center={mapCenter} zoom={15} />
                  <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                    url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
                  />
                  <Marker position={mapCenter} icon={getMarkerIcon()} />
                </MapContainer>
              </div>
              <p className="text-xs text-[var(--color-on-surface-variant)]">
                Latitude: {incident.lat?.toFixed(6)}, Longitude: {incident.lng?.toFixed(6)}
              </p>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex gap-2 pt-4 border-t border-[var(--color-outline-variant)]">
            <Button
              variant="outlined"
              onClick={onClose}
              className="flex-1 text-xs"
            >
              Close
            </Button>
            {incident.status !== 'Completed' && onResolve && (
              <Button
                variant="filled"
                icon="check_circle"
                onClick={handleResolve}
                disabled={isResolving}
                className="flex-1 text-xs"
              >
                {isResolving ? 'Resolving...' : 'Resolve'}
              </Button>
            )}
          </div>
        </div>
      </Card>
    </motion.div>
  );
};
