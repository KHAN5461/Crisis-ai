import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Volunteer, IncidentRequest } from '../types';
import { Icon, Card, Avatar, Switch, Button, Chip, Dialog } from './ui/M3Components';

interface ResponderPanelProps {
  volunteers: Volunteer[];
  requests: IncidentRequest[];
  onToggleAvailability: (vol: Volunteer) => Promise<void>;
  onUpdateStatus: (volId: string, status: 'Active' | 'On Break' | 'Offline', durationMinutes?: number) => Promise<void>;
}

const StatusBadge: React.FC<{ status?: string; until?: number }> = ({ status, until }) => {
  const [timeLeft, setTimeLeft] = useState<string | null>(null);

  useEffect(() => {
    if (!until) {
      setTimeLeft(null);
      return;
    }

    const updateTimer = () => {
      const now = Date.now();
      const diff = until - now;
      if (diff <= 0) {
        setTimeLeft('Expired');
        return;
      }
      const mins = Math.floor(diff / 60000);
      const secs = Math.floor((diff % 60000) / 1000);
      setTimeLeft(`${mins}m ${secs}s`);
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [until]);

  const getStatusConfig = () => {
    switch (status) {
      case 'On Break': return { color: 'warning' as const, icon: 'coffee' };
      case 'Offline': return { color: 'default' as const, icon: 'dark_mode' };
      default: return { color: 'success' as const, icon: 'play_arrow' };
    }
  };

  const config = getStatusConfig();

  return (
    <Chip 
      label={`${status || 'Active'}${timeLeft ? ` (${timeLeft})` : ''}`}
      color={config.color}
      icon={config.icon}
    />
  );
};

export const ResponderPanel: React.FC<ResponderPanelProps> = ({ 
  volunteers, 
  requests, 
  onToggleAvailability, 
  onUpdateStatus 
}) => {
  const [statusModalVol, setStatusModalVol] = useState<Volunteer | null>(null);
  const [selectedDuration, setSelectedDuration] = useState<number>(30);

  const availableCount = volunteers.filter(v => v.isAvailable).length;

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-4xl mx-auto space-y-6"
    >
      {/* Header */}
      <div>
        <h2 className="text-xl font-semibold text-[var(--color-on-surface)]">Responder Management</h2>
        <p className="text-sm text-[var(--color-on-surface-variant)] mt-1">
          Monitor and manage available response units and their current status.
        </p>
      </div>

      {/* Stats Card */}
      <Card className="p-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Icon name="engineering" size={24} className="text-[var(--color-primary)]" />
          <span className="text-sm font-medium text-[var(--color-on-surface)]">Connected Units</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-2xl font-semibold text-[var(--color-on-surface)]">{availableCount}</span>
          <span className="text-sm text-[var(--color-on-surface-variant)]">/ {volunteers.length} available</span>
        </div>
      </Card>

      {/* Responders List */}
      <Card className="overflow-hidden">
        <div className="divide-y divide-[var(--color-outline-variant)]">
          {volunteers.map(vol => {
            const assignedTask = requests.find(r => 
              r.status === 'Assigned' && 
              (r.assignedToId === vol.uid || r.assignedTo === vol.name)
            );

            return (
              <div key={vol.id} className="p-4 hover:bg-[var(--color-surface-variant)]/50 transition-colors">
                <div className="flex items-center gap-4">
                  {/* Avatar */}
                  <Avatar 
                    name={vol.name} 
                    size="large"
                    status={vol.isAvailable ? 'online' : vol.status === 'On Break' ? 'busy' : 'offline'}
                  />

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-medium text-[var(--color-on-surface)] truncate">{vol.name}</h3>
                      <StatusBadge status={vol.status} until={vol.statusUntil} />
                    </div>
                    <div className="flex items-center gap-4 text-xs text-[var(--color-on-surface-variant)]">
                      <span className="flex items-center gap-1">
                        <Icon name="badge" size={14} />
                        {vol.role}
                      </span>
                      <span className="flex items-center gap-1">
                        <Icon name="location_on" size={14} />
                        {vol.location}
                      </span>
                    </div>
                  </div>

                  {/* Mission Status */}
                  <div className="hidden sm:block w-48">
                    {assignedTask ? (
                      <Card variant="outlined" className="p-3 border-[var(--color-primary)]">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-[10px] font-medium text-[var(--color-primary)] uppercase">Active</span>
                          <Chip 
                            label={assignedTask.priority} 
                            color={assignedTask.priority === 'HIGH' ? 'error' : 'warning'}
                          />
                        </div>
                        <p className="text-xs font-medium text-[var(--color-on-surface)] truncate">{assignedTask.type}</p>
                      </Card>
                    ) : (
                      <div className="p-3 bg-[var(--color-surface-variant)] rounded-xl text-center">
                        <span className="text-xs text-[var(--color-on-surface-variant)]">Standing By</span>
                      </div>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-3">
                    <Button
                      variant="text"
                      icon="schedule"
                      onClick={() => setStatusModalVol(vol)}
                      className="hidden sm:flex"
                    >
                      Status
                    </Button>
                    <Switch
                      checked={vol.isAvailable}
                      onChange={() => onToggleAvailability(vol)}
                    />
                  </div>
                </div>

                {/* Mobile Mission Info */}
                {assignedTask && (
                  <div className="sm:hidden mt-3 pt-3 border-t border-[var(--color-outline-variant)]">
                    <Card variant="outlined" className="p-3 border-[var(--color-primary)]">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-[10px] font-medium text-[var(--color-primary)] uppercase">Active Mission</span>
                        <Chip 
                          label={assignedTask.priority} 
                          color={assignedTask.priority === 'HIGH' ? 'error' : 'warning'}
                        />
                      </div>
                      <p className="text-xs font-medium text-[var(--color-on-surface)]">{assignedTask.type}</p>
                      <p className="text-[10px] text-[var(--color-on-surface-variant)] mt-1 flex items-center gap-1">
                        <Icon name="location_on" size={12} />
                        {assignedTask.location}
                      </p>
                    </Card>
                  </div>
                )}
              </div>
            );
          })}

          {/* Empty State */}
          {volunteers.length === 0 && (
            <div className="p-12 text-center">
              <Icon name="group_off" size={48} className="text-[var(--color-outline)] mx-auto mb-4" />
              <h3 className="font-medium text-[var(--color-on-surface)] mb-1">No responders connected</h3>
              <p className="text-sm text-[var(--color-on-surface-variant)]">
                The network is currently empty.
              </p>
            </div>
          )}
        </div>
      </Card>

      {/* Status Modal */}
      <Dialog
        open={!!statusModalVol}
        onClose={() => setStatusModalVol(null)}
        title="Set Operational Status"
        actions={
          <Button variant="filled" onClick={() => setStatusModalVol(null)}>Done</Button>
        }
      >
        {statusModalVol && (
          <div className="space-y-6">
            <p className="text-sm text-[var(--color-on-surface-variant)]">
              Unit: <span className="font-medium text-[var(--color-on-surface)]">{statusModalVol.name}</span>
            </p>
            
            {/* Status Options */}
            <div className="grid grid-cols-3 gap-3">
              {[
                { id: 'Active', icon: 'play_arrow', color: 'success' },
                { id: 'On Break', icon: 'coffee', color: 'warning' },
                { id: 'Offline', icon: 'dark_mode', color: 'default' }
              ].map(status => (
                <button
                  key={status.id}
                  onClick={() => onUpdateStatus(statusModalVol.id, status.id as any, status.id === 'Active' ? undefined : selectedDuration)}
                  className={`
                    flex flex-col items-center gap-2 p-4 rounded-2xl border transition-all
                    ${statusModalVol.status === status.id 
                      ? status.color === 'success'
                        ? 'border-[var(--color-success)] bg-[var(--color-success-container)] text-[var(--color-on-success-container)]'
                        : status.color === 'warning'
                        ? 'border-[var(--color-warning)] bg-[var(--color-warning-container)] text-[var(--color-on-warning-container)]'
                        : 'border-[var(--color-outline)] bg-[var(--color-surface-variant)] text-[var(--color-on-surface)]'
                      : 'border-[var(--color-outline-variant)] text-[var(--color-on-surface-variant)] hover:bg-[var(--color-surface-variant)]'
                    }
                  `}
                >
                  <Icon name={status.icon} size={24} />
                  <span className="text-xs font-medium">{status.id}</span>
                </button>
              ))}
            </div>

            {/* Duration Selection */}
            {statusModalVol.status !== 'Active' && (
              <div className="space-y-2">
                <label className="text-sm font-medium text-[var(--color-on-surface-variant)]">Duration</label>
                <div className="grid grid-cols-4 gap-2">
                  {[15, 30, 60, 120].map(mins => (
                    <button
                      key={mins}
                      onClick={() => {
                        setSelectedDuration(mins);
                        onUpdateStatus(statusModalVol.id, statusModalVol.status as any, mins);
                      }}
                      className={`
                        py-2 rounded-lg text-sm font-medium transition-all
                        ${selectedDuration === mins 
                          ? 'bg-[var(--color-primary)] text-[var(--color-on-primary)]' 
                          : 'bg-[var(--color-surface-variant)] text-[var(--color-on-surface-variant)] hover:bg-[var(--color-surface-container-high)]'
                        }
                      `}
                    >
                      {mins}m
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </Dialog>
    </motion.div>
  );
};
