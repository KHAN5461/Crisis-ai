import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Clock, MapPin, User, Radio, Activity, CheckCircle2, Check, Search, Zap, AlertCircle, Navigation, Edit3, X, ShieldAlert, CheckSquare, Square, Users, Trash2 } from 'lucide-react';
import { IncidentRequest, UserProfile, Volunteer } from '../types';

interface DashboardProps {
  requests: IncidentRequest[];
  volunteers: Volunteer[];
  onComplete: (id: string) => Promise<void>;
  onUpdateIncident: (id: string, updates: Partial<IncidentRequest>) => Promise<void>;
  userProfile: UserProfile | null;
  stats?: {
    totalUsers: number;
    activeResponders: number;
    pendingRequests: number;
  };
}

export const Dashboard: React.FC<DashboardProps> = ({ 
  requests, 
  volunteers,
  onComplete, 
  onUpdateIncident,
  userProfile,
  stats 
}) => {
  const [statusFilter, setStatusFilter] = useState<'All' | 'Pending' | 'Assigned' | 'Completed'>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [editingIncident, setEditingIncident] = useState<IncidentRequest | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isBulkAssigning, setIsBulkAssigning] = useState(false);

  const isAdmin = userProfile?.roles?.includes('admin');
  const isResponder = userProfile?.roles?.includes('responder');
  const canManage = isAdmin || isResponder;
  
  // For responders, focus on their assigned tasks
  const myAssignedRequests = requests.filter(r => 
    r.status === 'Assigned' && 
    (r.assignedToId === userProfile?.uid || r.assignedTo === userProfile?.displayName || r.assignedTo === userProfile?.email)
  );

  const filteredRequests = requests.filter(req => {
    const matchesStatus = statusFilter === 'All' || req.status === statusFilter;
    const matchesSearch = req.description.toLowerCase().includes(searchQuery.toLowerCase()) || 
                         req.location.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         req.id.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesStatus && matchesSearch;
  });

  const criticalCount = requests.filter(r => r.priority === 'HIGH' && r.status !== 'Completed').length;
  const activeCount = requests.filter(r => r.status !== 'Completed').length;

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => 
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const handleBulkComplete = async () => {
    if (window.confirm(`Mark ${selectedIds.length} incidents as resolved?`)) {
      await Promise.all(selectedIds.map(id => onComplete(id)));
      setSelectedIds([]);
    }
  };

  const handleBulkAssign = async (responderId: string) => {
    const selectedVol = volunteers.find(v => v.uid === responderId);
    if (!selectedVol) return;

    if (window.confirm(`Assign ${selectedIds.length} incidents to ${selectedVol.name}?`)) {
      await Promise.all(selectedIds.map(id => 
        onUpdateIncident(id, {
          assignedToId: responderId,
          assignedTo: selectedVol.name,
          status: 'Assigned'
        })
      ));
      setSelectedIds([]);
      setIsBulkAssigning(false);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="space-y-8"
    >
      {/* Responder/Admin Header */}
      {canManage && (
        <div className="bg-slate-900 rounded-3xl p-8 text-white relative overflow-hidden shadow-xl shadow-slate-900/10 border border-slate-800">
          <div className="relative z-10">
            <div className="flex items-center gap-4 mb-6">
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${isAdmin ? 'bg-gradient-to-br from-blue-500 to-indigo-600' : 'bg-gradient-to-br from-emerald-500 to-teal-600'} shadow-inner`}>
                {isAdmin ? <ShieldAlert size={24} className="text-white" /> : <Zap size={24} className="text-white" />}
              </div>
              <div>
                <h2 className="text-2xl font-bold tracking-tight">
                  {isAdmin ? 'Command Center' : 'Responder Hub'}
                </h2>
                <p className="text-slate-400 font-bold uppercase tracking-widest text-[10px] mt-1">
                  Mesh Protocol Active • Node {userProfile?.uid?.slice(0, 8)}
                </p>
              </div>
            </div>
            <p className="text-slate-300 max-w-md font-medium leading-relaxed">
              {isAdmin 
                ? "Oversee the entire network, approve responders, and manage global incident triage."
                : "Manage assignments, track active missions, and coordinate field response efforts."}
            </p>
          </div>
          <Activity size={240} className="absolute -bottom-24 -right-24 text-white/5 rotate-12" />
        </div>
      )}

      {/* My Active Assignments (Sticky for Responders) */}
      {isResponder && myAssignedRequests.length > 0 && (
        <div className="space-y-4">
          <h3 className="text-xs font-black text-slate-400 uppercase tracking-[0.2em] flex items-center gap-2">
            <AlertCircle size={16} className="text-red-500" />
            My Active Missions ({myAssignedRequests.length})
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {myAssignedRequests.map(req => (
              <motion.div 
                key={req.id}
                layoutId={`active-${req.id}`}
                className="bg-white rounded-[2rem] border-2 border-blue-500 p-8 shadow-xl shadow-blue-500/10 relative overflow-hidden"
              >
                <div className="absolute top-0 right-0 px-5 py-1.5 bg-blue-500 text-white text-[10px] font-black uppercase tracking-widest rounded-bl-2xl">
                  Active Mission
                </div>
                
                <div className="flex justify-between items-start mb-6">
                  <div>
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Incident Type</span>
                    <h4 className="text-2xl font-black text-slate-900 leading-none mt-1">{req.type}</h4>
                  </div>
                  <div className={`px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-widest ${
                    req.priority === 'HIGH' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'
                  }`}>
                    {req.priority}
                  </div>
                </div>

                <div className="space-y-4 mb-8">
                  <div className="flex items-start gap-3">
                    <MapPin size={18} className="text-blue-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Location</p>
                      <p className="font-bold text-slate-900">{req.location}</p>
                    </div>
                  </div>
                  <div className="bg-slate-50 p-5 rounded-2xl border border-slate-100">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Situation Report</p>
                    <p className="text-sm text-slate-700 font-medium leading-relaxed">{req.description}</p>
                  </div>
                </div>

                <div className="flex gap-3">
                  <button 
                    onClick={() => onComplete(req.id)}
                    className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-black py-4 rounded-2xl transition-all flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/20"
                  >
                    <CheckCircle2 size={20} />
                    Mark Resolved
                  </button>
                  <button className="w-14 h-14 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-2xl flex items-center justify-center transition-all">
                    <Navigation size={24} />
                  </button>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      )}

      {/* Admin Summary Stats */}
      {isAdmin && stats && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          <div className="glass-panel p-6 rounded-2xl flex items-center gap-5">
            <div className="w-12 h-12 bg-blue-50/50 rounded-xl flex items-center justify-center text-blue-600 border border-blue-100">
              <User size={24} />
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Users</p>
              <p className="text-2xl font-bold text-slate-900">{stats.totalUsers}</p>
            </div>
          </div>
          <div className="glass-panel p-6 rounded-2xl flex items-center gap-5">
            <div className="w-12 h-12 bg-emerald-50/50 rounded-xl flex items-center justify-center text-emerald-600 border border-emerald-100">
              <Zap size={24} />
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Active Responders</p>
              <p className="text-2xl font-bold text-slate-900">{stats.activeResponders}</p>
            </div>
          </div>
          <div className="glass-panel p-6 rounded-2xl flex items-center gap-5">
            <div className="w-12 h-12 bg-amber-50/50 rounded-xl flex items-center justify-center text-amber-600 border border-amber-100">
              <AlertCircle size={24} />
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Pending Requests</p>
              <p className="text-2xl font-bold text-slate-900">{stats.pendingRequests}</p>
            </div>
          </div>
        </div>
      )}

      {/* Dashboard Header & Stats */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">
            {canManage ? 'Global Incident Feed' : 'Active Incidents'}
          </h2>
          <p className="text-slate-500 mt-1 text-sm">Real-time situational awareness across the local mesh network.</p>
        </div>
        
        <div className="flex gap-3">
          <div className="glass-panel rounded-xl px-5 py-2.5 flex items-center gap-3">
            <div className="w-2 h-2 rounded-full bg-blue-500"></div>
            <div>
              <div className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">Active</div>
              <div className="font-bold text-slate-900 text-lg leading-none mt-0.5">{activeCount}</div>
            </div>
          </div>
          <div className="glass-panel rounded-xl px-5 py-2.5 flex items-center gap-3 border-red-100/50">
            <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse"></div>
            <div>
              <div className="text-[10px] font-semibold text-red-500 uppercase tracking-wider">Critical</div>
              <div className="font-bold text-slate-900 text-lg leading-none mt-0.5">{criticalCount}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-grow">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input 
            type="text"
            placeholder="Search incidents, locations, or IDs..."
            className="w-full pl-11 pr-4 py-3 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all text-sm text-slate-900 shadow-sm"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        <div className="flex items-center gap-2 bg-white border border-slate-100 p-1.5 rounded-2xl shrink-0 shadow-sm">
          {canManage && (
            <button
              onClick={() => {
                if (selectedIds.length === filteredRequests.length) {
                  setSelectedIds([]);
                } else {
                  setSelectedIds(filteredRequests.map(r => r.id));
                }
              }}
              className="px-4 py-2.5 text-xs font-black rounded-xl transition-all uppercase tracking-widest text-slate-400 hover:bg-slate-50 hover:text-slate-600 flex items-center gap-2"
            >
              {selectedIds.length === filteredRequests.length ? <CheckSquare size={16} /> : <Square size={16} />}
              {selectedIds.length === filteredRequests.length ? 'Deselect All' : 'Select All'}
            </button>
          )}
          {(['All', 'Pending', 'Assigned', 'Completed'] as const).map((status) => (
            <button
              key={status}
              onClick={() => setStatusFilter(status)}
              className={`px-6 py-2.5 text-xs font-black rounded-xl transition-all uppercase tracking-widest ${
                statusFilter === status 
                  ? 'bg-slate-900 text-white shadow-lg shadow-slate-900/20' 
                  : 'text-slate-400 hover:bg-slate-50 hover:text-slate-600'
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {/* Tickets Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        <AnimatePresence mode="popLayout">
          {filteredRequests.map((req) => (
            <motion.div 
              key={req.id}
              layout
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className={`glass-panel rounded-2xl overflow-hidden flex flex-col card-hover relative ${
                selectedIds.includes(req.id) ? 'ring-2 ring-blue-500 border-blue-500/50' : ''
              }`}
            >
              {/* Selection Overlay/Checkbox */}
              {canManage && (
                <button 
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleSelect(req.id);
                  }}
                  className={`absolute top-5 left-5 z-20 w-6 h-6 rounded-md flex items-center justify-center transition-all border ${
                    selectedIds.includes(req.id) 
                      ? 'bg-blue-600 border-blue-600 text-white' 
                      : 'bg-white/80 backdrop-blur-sm border-slate-300 text-slate-300 hover:border-blue-400 opacity-0 group-hover:opacity-100'
                  }`}
                >
                  {selectedIds.includes(req.id) && <Check size={14} strokeWidth={3} />}
                </button>
              )}

              {/* Top Urgency Border Indicator */}
              <div className={`h-1.5 w-full ${
                req.priority === 'HIGH' ? 'bg-red-500' :
                req.priority === 'MEDIUM' ? 'bg-amber-400' : 'bg-emerald-500'
              }`}></div>
              
              <div className="p-6 flex flex-col flex-grow">
                {/* Header Row */}
                <div className="flex justify-between items-start mb-4">
                  <div className="flex items-center gap-2 pl-8">
                    <span className="font-mono text-[10px] font-semibold text-slate-500 bg-slate-100/50 px-2 py-0.5 rounded border border-slate-200/50">
                      #{req.id.slice(0, 6)}
                    </span>
                    <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded ${
                      req.priority === 'HIGH' ? 'bg-red-50 text-red-700 border border-red-100' :
                      req.priority === 'MEDIUM' ? 'bg-amber-50 text-amber-700 border border-amber-100' :
                      'bg-emerald-50 text-emerald-700 border border-emerald-100'
                    }`}>
                      {req.priority}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    {canManage && (
                      <button 
                        onClick={() => setEditingIncident(req)}
                        className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                        title="Edit Incident"
                      >
                        <Edit3 size={14} />
                      </button>
                    )}
                    <div className="text-[10px] font-semibold text-slate-500 flex items-center gap-1 uppercase tracking-wider">
                      <Clock size={12} />
                      {new Date(req.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </div>
                </div>

                {/* Content */}
                <h3 className="font-bold text-lg text-slate-900 leading-snug mb-2 group-hover:text-blue-600 transition-colors">{req.type}</h3>
                <p className="text-slate-600 text-sm mb-5 line-clamp-3 flex-grow leading-relaxed">{req.description}</p>
                
                {/* Meta Attributes */}
                <div className="space-y-2.5 mb-6">
                  <div className="flex items-start gap-2.5 text-sm">
                    <div className="w-6 h-6 bg-slate-100 rounded-md flex items-center justify-center text-slate-500 shrink-0">
                      <MapPin size={14} />
                    </div>
                    <span className="font-medium text-slate-700 mt-0.5">{req.location}</span>
                  </div>
                  <div className="flex items-center gap-2.5 text-sm">
                    <div className="w-6 h-6 bg-slate-100 rounded-md flex items-center justify-center text-slate-500 shrink-0">
                      <User size={14} />
                    </div>
                    <span className="font-medium text-slate-700">{req.name}</span>
                  </div>
                </div>

                {/* Status Footer */}
                <div className="pt-4 border-t border-slate-200/60 mt-auto">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <div className={`w-2 h-2 rounded-full ${
                        req.status === 'Pending' ? 'bg-amber-500 animate-pulse' : 
                        req.status === 'Assigned' ? 'bg-blue-500' : 'bg-emerald-500'
                      }`} />
                      <span className="text-[11px] font-bold text-slate-700 uppercase tracking-wider">{req.status}</span>
                    </div>
                    {req.assignedTo && req.status !== 'Completed' && (
                      <div className="text-[10px] font-semibold text-slate-500 bg-slate-100/50 px-2 py-1 rounded-md border border-slate-200/50 uppercase tracking-wider">
                        Unit: <span className="text-slate-800 font-bold">{req.assignedTo.split(' ')[0]}</span>
                      </div>
                    )}
                  </div>

                  {/* Action Button */}
                  {req.status === 'Assigned' && (req.assignedToId === userProfile?.uid || isAdmin) && (
                    <button 
                      onClick={() => onComplete(req.id)}
                      className="w-full bg-white hover:bg-emerald-50 hover:text-emerald-700 text-slate-700 font-bold py-2.5 rounded-full text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2 border border-slate-200 hover:border-emerald-200 shadow-sm"
                    >
                      <Check size={14} />
                      Resolve Mission
                    </button>
                  )}
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
        
        {requests.length === 0 && (
          <div className="col-span-full py-24 flex flex-col items-center justify-center text-center glass-panel border-dashed rounded-3xl">
            <div className="w-48 h-48 mb-8 relative">
              <svg viewBox="0 0 200 200" className="w-full h-full text-blue-50/50" fill="currentColor">
                <circle cx="100" cy="100" r="80" />
                <circle cx="100" cy="100" r="60" className="text-blue-100/50" />
                <circle cx="100" cy="100" r="40" className="text-blue-200/50" />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="w-20 h-20 bg-white rounded-full shadow-lg flex items-center justify-center text-blue-600 border border-blue-50">
                  <CheckCircle2 size={40} />
                </div>
              </div>
            </div>
            <h3 className="text-2xl font-bold text-slate-900 mb-3">Network Clear</h3>
            <p className="text-slate-500 text-base max-w-sm font-medium">There are no active incidents currently registered on the local mesh network.</p>
          </div>
        )}
      </div>
      {/* Bulk Action Bar */}
      <AnimatePresence>
        {selectedIds.length > 0 && (
          <motion.div 
            initial={{ y: 100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 100, opacity: 0 }}
            className="fixed bottom-8 left-1/2 -translate-x-1/2 z-[90] w-full max-w-2xl px-4"
          >
            <div className="bg-slate-900 text-white rounded-[2.5rem] p-4 shadow-2xl shadow-slate-900/40 flex items-center justify-between gap-4 border border-white/10 backdrop-blur-xl">
              <div className="flex items-center gap-4 pl-4">
                <div className="w-10 h-10 bg-blue-500 rounded-full flex items-center justify-center font-black">
                  {selectedIds.length}
                </div>
                <div>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Selected</p>
                  <p className="text-sm font-bold">Incidents</p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <div className="relative">
                  <button 
                    onClick={() => setIsBulkAssigning(!isBulkAssigning)}
                    className="h-14 px-6 bg-white/10 hover:bg-white/20 rounded-full font-black text-xs uppercase tracking-widest transition-all flex items-center gap-2"
                  >
                    <Users size={18} />
                    Assign to Group
                  </button>
                  
                  <AnimatePresence>
                    {isBulkAssigning && (
                      <motion.div 
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 10 }}
                        className="absolute bottom-full mb-4 right-0 w-64 bg-white rounded-3xl shadow-2xl overflow-hidden p-2 border border-slate-100"
                      >
                        <div className="p-4 border-b border-slate-50">
                          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Select Responder</p>
                        </div>
                        <div className="max-h-60 overflow-y-auto">
                          {volunteers.map(v => (
                            <button
                              key={v.id}
                              onClick={() => handleBulkAssign(v.uid || '')}
                              className="w-full text-left px-4 py-3 hover:bg-slate-50 rounded-2xl transition-all flex items-center justify-between group"
                            >
                              <span className="font-bold text-slate-900 text-sm">{v.name}</span>
                              <span className={`text-[8px] font-black uppercase px-2 py-0.5 rounded ${v.isAvailable ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                                {v.isAvailable ? 'Avail' : 'Busy'}
                              </span>
                            </button>
                          ))}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                <button 
                  onClick={handleBulkComplete}
                  className="h-14 px-6 bg-emerald-500 hover:bg-emerald-600 text-white rounded-full font-black text-xs uppercase tracking-widest transition-all flex items-center gap-2 shadow-lg shadow-emerald-500/20"
                >
                  <CheckCircle2 size={18} />
                  Resolve All
                </button>

                <button 
                  onClick={() => setSelectedIds([])}
                  className="w-14 h-14 bg-white/5 hover:bg-red-500/20 text-white hover:text-red-200 rounded-full flex items-center justify-center transition-all"
                >
                  <X size={20} />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Edit Incident Modal */}
      <AnimatePresence>
        {editingIncident && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden"
            >
              <div className="p-6 border-b border-slate-100 flex items-center justify-between">
                <h3 className="text-xl font-black text-slate-900">Edit Incident Details</h3>
                <button onClick={() => setEditingIncident(null)} className="text-slate-400 hover:text-slate-600">
                  <X size={24} />
                </button>
              </div>
              <form 
                onSubmit={async (e) => {
                  e.preventDefault();
                  const formData = new FormData(e.currentTarget);
                  const assignedToId = formData.get('assignedToId') as string;
                  const selectedVol = volunteers.find(v => v.uid === assignedToId);
                  
                  const updates: Partial<IncidentRequest> = {
                    type: formData.get('type') as string,
                    description: formData.get('description') as string,
                    location: formData.get('location') as string,
                    priority: formData.get('priority') as 'HIGH' | 'MEDIUM' | 'LOW',
                  };

                  if (assignedToId) {
                    updates.assignedToId = assignedToId;
                    updates.assignedTo = selectedVol?.name || 'Unknown';
                    updates.status = 'Assigned';
                  } else if (editingIncident.status === 'Assigned') {
                    // If it was assigned and we cleared it, set back to Pending
                    updates.assignedToId = null;
                    updates.assignedTo = null;
                    updates.status = 'Pending';
                  }

                  await onUpdateIncident(editingIncident.id, updates);
                  setEditingIncident(null);
                }}
                className="p-6 space-y-4"
              >
                <div>
                  <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-2">Incident Type</label>
                  <input name="type" defaultValue={editingIncident.type} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 font-bold" required />
                </div>
                <div>
                  <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-2">Location</label>
                  <input name="location" defaultValue={editingIncident.location} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 font-bold" required />
                </div>
                <div>
                  <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-2">Priority</label>
                  <select name="priority" defaultValue={editingIncident.priority} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 font-bold">
                    <option value="HIGH">HIGH</option>
                    <option value="MEDIUM">MEDIUM</option>
                    <option value="LOW">LOW</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-2">Assign Responder (Manual Override)</label>
                  <select name="assignedToId" defaultValue={editingIncident.assignedToId || ''} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 font-bold">
                    <option value="">No Assignment (AI Managed)</option>
                    {volunteers.map(v => (
                      <option key={v.id} value={v.uid || ''}>
                        {v.name} ({v.isAvailable ? 'Available' : 'Busy'})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-2">Description</label>
                  <textarea name="description" defaultValue={editingIncident.description} rows={4} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 font-bold resize-none" required />
                </div>
                <div className="flex gap-3 pt-4">
                  <button type="submit" className="flex-1 bg-slate-900 text-white font-black py-4 rounded-2xl hover:bg-slate-800 transition-all">
                    Update Incident
                  </button>
                  <button type="button" onClick={() => setEditingIncident(null)} className="px-8 bg-slate-100 text-slate-600 font-black py-4 rounded-2xl hover:bg-slate-200 transition-all">
                    Cancel
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};
