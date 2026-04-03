import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Server, User, MapPin, Coffee, Moon, Play, Clock, X } from 'lucide-react';
import { Volunteer, IncidentRequest } from '../types';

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

  const getStatusColor = () => {
    switch (status) {
      case 'On Break': return 'bg-amber-100 text-amber-700 border-amber-200';
      case 'Offline': return 'bg-slate-100 text-slate-600 border-slate-200';
      default: return 'bg-emerald-100 text-emerald-700 border-emerald-200';
    }
  };

  const getIcon = () => {
    switch (status) {
      case 'On Break': return <Coffee size={12} />;
      case 'Offline': return <Moon size={12} />;
      default: return <Play size={12} />;
    }
  };

  return (
    <div className={`px-3 py-1 rounded-full border text-[10px] font-black uppercase tracking-widest flex items-center gap-2 ${getStatusColor()}`}>
      {getIcon()}
      {status || 'Active'}
      {timeLeft && <span className="opacity-60 tabular-nums">({timeLeft})</span>}
    </div>
  );
};

export const ResponderPanel: React.FC<ResponderPanelProps> = ({ volunteers, requests, onToggleAvailability, onUpdateStatus }) => {
  const [statusModalVol, setStatusModalVol] = useState<Volunteer | null>(null);
  const [selectedDuration, setSelectedDuration] = useState<number>(30);

  return (
    <motion.div 
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      className="max-w-5xl mx-auto"
    >
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Responder Management</h2>
        <p className="text-slate-500 mt-1">Monitor and manage available response units and their current mission status.</p>
      </div>

      <div className="glass-panel rounded-3xl shadow-sm overflow-hidden">
        <div className="px-8 py-5 border-b border-slate-100/50 bg-slate-50/30 flex items-center justify-between">
          <div className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-2">
            <Server size={16} /> Connected Nodes
          </div>
          <div className="px-4 py-1.5 bg-blue-50 text-blue-700 border border-blue-100/50 rounded-full text-[10px] font-bold uppercase tracking-wider">
            {volunteers.filter(v => v.isAvailable).length} Available Units
          </div>
        </div>
        
        <div className="divide-y divide-slate-100/50">
          {volunteers.map(vol => {
            const assignedTask = requests.find(r => 
              r.status === 'Assigned' && 
              (r.assignedToId === vol.uid || r.assignedTo === vol.name)
            );

            return (
              <div key={vol.id} className="p-8 hover:bg-slate-50/50 transition-colors">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-8">
                  <div className="flex items-center gap-6">
                    <div className="relative">
                      <div className="w-14 h-14 bg-slate-50 border border-slate-200/50 rounded-2xl flex items-center justify-center text-slate-400 shadow-sm">
                        <User size={24} />
                      </div>
                      {vol.isAvailable && (
                        <span className="absolute -top-1 -right-1 w-4 h-4 bg-emerald-500 border-2 border-white rounded-full shadow-sm"></span>
                      )}
                    </div>
                    <div>
                      <div className="flex items-center gap-3">
                        <h3 className="font-bold text-lg text-slate-900">{vol.name}</h3>
                        <StatusBadge status={vol.status} until={vol.statusUntil} />
                      </div>
                      <div className="flex items-center gap-3 mt-1">
                        <div className="flex items-center gap-1 text-xs font-medium text-slate-500">
                          <MapPin size={12} />
                          {vol.location}
                        </div>
                        <div className="w-1 h-1 bg-slate-300 rounded-full"></div>
                        <div className="text-xs font-medium text-slate-400 uppercase tracking-wider">
                          ID: {vol.id.slice(0, 8)}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6 lg:gap-12">
                    {/* Mission Status */}
                    <div className="min-w-[240px]">
                      {assignedTask ? (
                        <div className="bg-blue-50/50 border border-blue-100/50 p-4 rounded-2xl">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-[10px] font-bold text-blue-600 uppercase tracking-wider">Active Mission</span>
                            <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider ${
                              assignedTask.priority === 'HIGH' ? 'bg-red-50 text-red-600 border border-red-100' : 'bg-amber-50 text-amber-600 border border-amber-100'
                            }`}>
                              {assignedTask.priority}
                            </span>
                          </div>
                          <p className="font-semibold text-slate-900 text-sm line-clamp-1">{assignedTask.type}</p>
                          <p className="text-[11px] text-slate-500 font-medium mt-1 flex items-center gap-1">
                            <MapPin size={12} /> {assignedTask.location}
                          </p>
                        </div>
                      ) : (
                        <div className="bg-slate-50/50 border border-slate-100/50 p-4 rounded-2xl flex items-center justify-center">
                          <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Standing By</p>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-4">
                      <button
                        onClick={() => setStatusModalVol(vol)}
                        className="px-5 py-2.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-600 rounded-full text-[11px] font-bold uppercase tracking-wider transition-colors flex items-center gap-2 shadow-sm"
                      >
                        <Clock size={14} />
                        Set Status
                      </button>
                      <button
                        onClick={() => onToggleAvailability(vol)}
                        className={`relative inline-flex h-8 w-14 items-center rounded-full transition-colors shadow-inner ${
                          vol.isAvailable ? 'bg-emerald-500' : 'bg-slate-200'
                        }`}
                      >
                        <span className={`inline-block h-6 w-6 transform rounded-full bg-white shadow-sm transition-transform ${
                          vol.isAvailable ? 'translate-x-7' : 'translate-x-1'
                        }`} />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
          {volunteers.length === 0 && (
            <div className="p-24 text-center flex flex-col items-center">
              <div className="w-40 h-40 mb-6 relative">
                <svg viewBox="0 0 200 200" className="w-full h-full text-slate-100" fill="currentColor">
                  <circle cx="100" cy="100" r="80" />
                  <circle cx="100" cy="100" r="60" className="text-slate-200/50" />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-16 h-16 bg-white rounded-full shadow-md flex items-center justify-center text-slate-400 border border-slate-100">
                    <Server size={32} />
                  </div>
                </div>
              </div>
              <p className="font-bold text-slate-900 text-xl mb-2">No nodes detected</p>
              <p className="text-base text-slate-500 font-medium">The mesh network is currently empty.</p>
            </div>
          )}
        </div>
      </div>

      <AnimatePresence>
        {statusModalVol && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden border border-slate-200/50"
            >
              <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">Set Operational Status</h3>
                  <p className="text-slate-500 text-[11px] font-bold mt-1 uppercase tracking-wider">Unit: {statusModalVol.name}</p>
                </div>
                <button onClick={() => setStatusModalVol(null)} className="w-8 h-8 flex items-center justify-center rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-200 transition-colors">
                  <X size={20} />
                </button>
              </div>
              
              <div className="p-6 space-y-8">
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { id: 'Active', icon: <Play size={18} />, color: 'emerald' },
                    { id: 'On Break', icon: <Coffee size={18} />, color: 'amber' },
                    { id: 'Offline', icon: <Moon size={18} />, color: 'slate' }
                  ].map(status => (
                    <button
                      key={status.id}
                      onClick={() => onUpdateStatus(statusModalVol.id, status.id as any, status.id === 'Active' ? undefined : selectedDuration)}
                      className={`flex flex-col items-center gap-3 p-4 rounded-3xl border transition-colors ${
                        statusModalVol.status === status.id 
                          ? `border-${status.color}-500 bg-${status.color}-50 text-${status.color}-700 shadow-sm` 
                          : 'border-slate-200 hover:border-slate-300 text-slate-500 bg-slate-50/50'
                      }`}
                    >
                      {status.icon}
                      <span className="text-[10px] font-bold uppercase tracking-wider">{status.id}</span>
                    </button>
                  ))}
                </div>

                {statusModalVol.status !== 'Active' && (
                  <div className="space-y-3">
                    <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider">Duration (Minutes)</label>
                    <div className="grid grid-cols-4 gap-2">
                      {[15, 30, 60, 120].map(mins => (
                        <button
                          key={mins}
                          onClick={() => {
                            setSelectedDuration(mins);
                            onUpdateStatus(statusModalVol.id, statusModalVol.status as any, mins);
                          }}
                          className={`py-2 rounded-full text-xs font-bold transition-colors border ${
                            selectedDuration === mins 
                              ? 'bg-slate-900 text-white border-slate-900 shadow-sm' 
                              : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          {mins}m
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <button 
                  onClick={() => setStatusModalVol(null)}
                  className="w-full bg-slate-900 text-white font-semibold py-3.5 rounded-xl hover:bg-slate-800 transition-colors shadow-sm"
                >
                  Done
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};
