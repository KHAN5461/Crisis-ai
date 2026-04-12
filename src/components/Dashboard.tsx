import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { IncidentRequest, UserProfile, Volunteer } from '../types';
import { Icon, Card, Chip, Button, Menu, TextField, Select, Dialog } from './ui/M3Components';
import { IncidentActionDrawer } from './IncidentActionDrawer';
import { IncidentContextMenu } from './IncidentContextMenu';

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
  onSelectIncident?: (incident: IncidentRequest) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ 
  requests, 
  volunteers,
  onComplete, 
  onUpdateIncident,
  userProfile,
  stats,
  onSelectIncident
}) => {
  const [statusFilter, setStatusFilter] = useState<'All' | 'Pending' | 'Assigned' | 'Completed'>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [editingIncident, setEditingIncident] = useState<IncidentRequest | null>(null);
  const [editForm, setEditForm] = useState({ type: '', description: '', location: '' });
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerIncident, setDrawerIncident] = useState<IncidentRequest | null>(null);
  const [contextMenu, setContextMenu] = useState<{ incident: IncidentRequest; x: number; y: number } | null>(null);

  const isAdmin = userProfile?.roles?.includes('admin');
  const isResponder = userProfile?.roles?.includes('responder');
  const canManage = isAdmin || isResponder;
  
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

  const handleEditClick = (incident: IncidentRequest) => {
    setEditForm({
      type: incident.type,
      description: incident.description,
      location: incident.location
    });
    setEditingIncident(incident);
  };

  const handleSaveEdit = async () => {
    if (editingIncident) {
      await onUpdateIncident(editingIncident.id, editForm);
      setEditingIncident(null);
    }
  };

  const openDrawer = (incident: IncidentRequest) => {
    setDrawerIncident(incident);
    setDrawerOpen(true);
  };

  const closeDrawer = () => {
    setDrawerOpen(false);
    setDrawerIncident(null);
  };

  const handleCardRightClick = (e: React.MouseEvent, incident: IncidentRequest) => {
    e.preventDefault();
    setContextMenu({
      incident,
      x: e.clientX,
      y: e.clientY
    });
  };

  const closeContextMenu = () => {
    setContextMenu(null);
  };

  const handleViewDetails = (incident: IncidentRequest) => {
    // Can implement full incident detail view here
    console.log('View details for:', incident.id);
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="space-y-6"
    >
      {/* Admin/Responder Hero */}
      {canManage && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <Card variant="filled" className="bg-gradient-to-br from-[var(--color-primary)] via-[var(--color-primary-container)] to-[var(--color-primary)]/80 text-[var(--color-on-primary)] p-6 relative overflow-hidden">
            <div className="absolute inset-0 opacity-10">
              <div className="absolute -top-20 -right-20 w-40 h-40 bg-white rounded-full blur-2xl"></div>
              <div className="absolute -bottom-20 -left-20 w-40 h-40 bg-white rounded-full blur-2xl"></div>
            </div>
            <div className="relative z-10 flex items-start gap-4">
              <motion.div 
                whileHover={{ rotate: 10 }}
                className="w-16 h-16 rounded-2xl bg-white/20 flex items-center justify-center flex-shrink-0"
              >
                <Icon name={isAdmin ? 'shield' : 'engineering'} size={32} className="text-white" />
              </motion.div>
              <div>
                <h2 className="text-2xl font-bold">
                  {isAdmin ? 'Command Center' : 'Responder Hub'}
                </h2>
                <p className="text-sm text-white/90 mt-2">
                  {isAdmin 
                    ? 'Oversee the network, manage incidents, and coordinate response teams across all regions.'
                    : 'Track your active assignments and coordinate field response efforts with precision.'}
                </p>
              </div>
            </div>
            <div className="absolute -bottom-16 -right-16 opacity-5">
              <Icon name={isAdmin ? 'radar' : 'location_on'} size={240} />
            </div>
          </Card>
        </motion.div>
      )}

      {/* My Active Missions (Responders) */}
      {isResponder && myAssignedRequests.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-sm font-medium text-[var(--color-on-surface-variant)] flex items-center gap-2">
            <Icon name="assignment_ind" size={18} />
            My Active Missions ({myAssignedRequests.length})
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {myAssignedRequests.map(req => (
              <Card key={req.id} variant="outlined" className="border-2 border-l-8 border-l-[var(--color-primary)] border-[var(--color-primary)] p-5 hover:shadow-lg transition-shadow duration-300">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <Chip label="Active Mission" color="default" />
                    <h4 className="text-lg font-semibold text-[var(--color-on-surface)] mt-2 flex items-center gap-2">
                      <Icon name="local_fire_department" size={20} className="text-[var(--color-error)]" />
                      {req.type}
                    </h4>
                  </div>
                  <Chip label={req.priority} color={getPriorityColor(req.priority)} />
                </div>
                
                <div className="space-y-3 mb-4 text-sm">
                  <div className="flex items-center gap-2 text-[var(--color-on-surface-variant)]">
                    <Icon name="location_on" size={16} className="text-[var(--color-primary)]" />
                    {req.location}
                  </div>
                  <p className="text-sm text-[var(--color-on-surface-variant)] bg-[var(--color-surface-variant)] p-3 rounded-lg">{req.description}</p>
                </div>

                <div className="flex gap-2">
                  <Button 
                    variant="filled"
                    icon="check_circle"
                    onClick={() => onComplete(req.id)}
                    className="flex-1"
                  >
                    Mark Resolved
                  </Button>
                  <Button variant="outlined" icon="directions" className="shrink-0">
                    Navigate
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Stats Row */}
      {isAdmin && stats && (
        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, staggerChildren: 0.1 }}
          className="grid grid-cols-1 sm:grid-cols-3 gap-4"
        >
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <Card className="p-6 bg-gradient-to-br from-[var(--color-primary-container)] to-[var(--color-primary-container)]/50 hover:shadow-lg transition-shadow duration-300">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs text-[var(--color-on-surface-variant)] font-medium uppercase tracking-wide">Total Users</p>
                  <p className="text-3xl font-bold text-[var(--color-on-surface)] mt-2">{stats.totalUsers}</p>
                  <p className="text-xs text-[var(--color-on-surface-variant)] mt-2">Active across network</p>
                </div>
                <div className="w-14 h-14 rounded-xl bg-[var(--color-primary)] flex items-center justify-center text-white">
                  <Icon name="group" size={24} />
                </div>
              </div>
            </Card>
          </motion.div>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <Card className="p-6 bg-gradient-to-br from-[var(--color-success-container)] to-[var(--color-success-container)]/50 hover:shadow-lg transition-shadow duration-300">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs text-[var(--color-on-surface-variant)] font-medium uppercase tracking-wide">Active Responders</p>
                  <p className="text-3xl font-bold text-[var(--color-on-surface)] mt-2">{stats.activeResponders}</p>
                  <p className="text-xs text-[var(--color-on-surface-variant)] mt-2">Ready to respond</p>
                </div>
                <div className="w-14 h-14 rounded-xl bg-[var(--color-success)] flex items-center justify-center text-white">
                  <Icon name="engineering" size={24} />
                </div>
              </div>
            </Card>
          </motion.div>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <Card className="p-6 bg-gradient-to-br from-[var(--color-warning-container)] to-[var(--color-warning-container)]/50 hover:shadow-lg transition-shadow duration-300">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs text-[var(--color-on-surface-variant)] font-medium uppercase tracking-wide">Pending Requests</p>
                  <p className="text-3xl font-bold text-[var(--color-on-surface)] mt-2">{stats.pendingRequests}</p>
                  <p className="text-xs text-[var(--color-on-surface-variant)] mt-2">Awaiting assignment</p>
                </div>
                <div className="w-14 h-14 rounded-xl bg-[var(--color-warning)] flex items-center justify-center text-white">
                  <Icon name="pending_actions" size={24} />
                </div>
              </div>
            </Card>
          </motion.div>
        </motion.div>
      )}

      {/* Header + Stats */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-[var(--color-on-surface)]">
            {canManage ? 'Incident Feed' : 'Active Incidents'}
          </h2>
          <p className="text-sm text-[var(--color-on-surface-variant)] mt-1">
            Real-time situational awareness across the network.
          </p>
        </div>
        
        <div className="flex gap-3">
          <Card className="px-4 py-2 flex items-center gap-3">
            <span className={`w-2 h-2 rounded-full bg-[var(--color-primary)]`} />
            <div>
              <p className="text-[10px] text-[var(--color-on-surface-variant)] uppercase tracking-wide">Active</p>
              <p className="text-lg font-semibold text-[var(--color-on-surface)] leading-none">{activeCount}</p>
            </div>
          </Card>
          <Card className="px-4 py-2 flex items-center gap-3">
            <span className={`w-2 h-2 rounded-full bg-[var(--color-error)] animate-pulse`} />
            <div>
              <p className="text-[10px] text-[var(--color-error)] uppercase tracking-wide">Critical</p>
              <p className="text-lg font-semibold text-[var(--color-on-surface)] leading-none">{criticalCount}</p>
            </div>
          </Card>
        </div>
      </div>

      {/* Search + Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Icon name="search" size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--color-on-surface-variant)]" />
          <input 
            type="text"
            placeholder="Search incidents, locations..."
            className="w-full pl-12 pr-4 py-3 bg-[var(--color-surface-variant)] rounded-xl text-sm text-[var(--color-on-surface)] placeholder:text-[var(--color-outline)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        <div className="flex items-center gap-1 bg-[var(--color-surface-container)] p-1 rounded-xl">
          {(['All', 'Pending', 'Assigned', 'Completed'] as const).map((status) => (
            <button
              key={status}
              onClick={() => setStatusFilter(status)}
              className={`px-4 py-2 text-xs font-medium rounded-lg transition-all ${
                statusFilter === status 
                  ? 'bg-[var(--color-primary)] text-[var(--color-on-primary)]' 
                  : 'text-[var(--color-on-surface-variant)] hover:bg-[var(--color-surface-variant)]'
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {/* Incidents Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        <AnimatePresence mode="popLayout">
          {filteredRequests.map((req) => (
            <motion.div 
              key={req.id}
              layout
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
            >
              <Card className="overflow-hidden flex flex-col h-full hover:shadow-lg transition-shadow duration-300">
                {/* Priority Indicator with gradient */}
                <div className={`h-1 w-full bg-gradient-to-r ${
                  req.priority === 'HIGH' ? 'from-[var(--color-error)] to-[#991B1B]' :
                  req.priority === 'MEDIUM' ? 'from-[var(--color-warning)] to-[#92400E]' : 'from-[var(--color-success)] to-[#166534]'
                }`} />
                
                <div className="p-5 flex flex-col flex-1">
                  {/* Header */}
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-2">
                      {/* Incident Type Icon */}
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-white font-bold text-sm ${
                        req.priority === 'HIGH' ? 'bg-[var(--color-error)]' :
                        req.priority === 'MEDIUM' ? 'bg-[var(--color-warning)]' : 'bg-[var(--color-success)]'
                      }`}>
                        {req.type.charAt(0)}
                      </div>
                      <span className="text-xs font-mono text-[var(--color-outline)] bg-[var(--color-surface-variant)] px-2 py-0.5 rounded">
                        #{req.id.slice(0, 8)}
                      </span>
                      <Chip label={req.priority} color={getPriorityColor(req.priority)} />
                    </div>
                    {/* 3-dot menu button - triggers drawer on mobile, context menu on desktop */}
                    <button
                      onClick={() => openDrawer(req)}
                      onContextMenu={(e) => handleCardRightClick(e, req)}
                      className="p-1 rounded-lg hover:bg-[var(--color-surface-variant)] text-[var(--color-on-surface-variant)] transition-colors hidden sm:block"
                      title="Right-click for options or tap for mobile menu"
                    >
                      <Icon name="more_vert" size={20} />
                    </button>
                    {/* Mobile 3-dot button */}
                    <button
                      onClick={() => openDrawer(req)}
                      className="p-1 rounded-lg hover:bg-[var(--color-surface-variant)] text-[var(--color-on-surface-variant)] transition-colors sm:hidden"
                    >
                      <Icon name="more_vert" size={20} />
                    </button>
                  </div>

                  {/* Content */}
                  <h3 className="font-semibold text-lg text-[var(--color-on-surface)] mb-2">{req.type}</h3>
                  <p className="text-sm text-[var(--color-on-surface-variant)] mb-4 line-clamp-2 flex-1">{req.description}</p>
                  
                  {/* Meta with enhanced icons */}
                  <div className="space-y-2 mb-4 text-sm">
                    <div className="flex items-center gap-2 text-[var(--color-on-surface-variant)]">
                      <Icon name="location_on" size={16} className="text-[var(--color-primary)]" />
                      <span className="truncate font-medium">{req.location}</span>
                    </div>
                    <div className="flex items-center gap-2 text-[var(--color-on-surface-variant)]">
                      <Icon name="person" size={16} className="text-[var(--color-primary)]" />
                      <span>{req.name}</span>
                    </div>
                    <div className="flex items-center gap-2 text-[var(--color-outline)]">
                      <Icon name="schedule" size={16} className="text-[var(--color-tertiary)]" />
                      <span>{new Date(req.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                    </div>
                  </div>

                  {/* Footer */}
                  <div className="pt-3 border-t border-[var(--color-outline-variant)]">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <span className={`w-2.5 h-2.5 rounded-full ${getStatusColor(req.status)} ${req.status === 'Pending' ? 'animate-pulse' : ''}`} />
                        <span className="text-xs font-medium text-[var(--color-on-surface)]">{req.status}</span>
                      </div>
                      {req.assignedTo && req.status !== 'Completed' && (
                        <span className="text-xs text-[var(--color-on-surface-variant)] bg-[var(--color-surface-variant)] px-2 py-0.5 rounded-full">
                          {req.assignedTo.split(' ')[0]}
                        </span>
                      )}
                    </div>

                    {req.status === 'Assigned' && (req.assignedToId === userProfile?.uid || isAdmin) && (
                      <Button 
                        variant="tonal"
                        icon="check"
                        onClick={() => onComplete(req.id)}
                        className="w-full mt-3 text-xs"
                      >
                        Resolve Mission
                      </Button>
                    )}
                  </div>
                </div>
              </Card>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Empty State */}
      {filteredRequests.length === 0 && (
        <Card className="p-12 text-center">
          <Icon name="inbox" size={48} className="text-[var(--color-outline)] mx-auto mb-4" />
          <h3 className="font-semibold text-[var(--color-on-surface)] mb-1">No incidents found</h3>
          <p className="text-sm text-[var(--color-on-surface-variant)]">
            {searchQuery ? 'Try adjusting your search or filters.' : 'No incidents have been reported yet.'}
          </p>
        </Card>
      )}

      {/* Edit Dialog */}
      <Dialog
        open={!!editingIncident}
        onClose={() => setEditingIncident(null)}
        title="Edit Incident"
        actions={
          <>
            <Button variant="text" onClick={() => setEditingIncident(null)}>Cancel</Button>
            <Button variant="filled" onClick={handleSaveEdit}>Save Changes</Button>
          </>
        }
      >
        <div className="space-y-4">
          <Select
            label="Incident Type"
            value={editForm.type}
            onChange={(e) => setEditForm({ ...editForm, type: e.target.value })}
            options={[
              { value: 'Medical Emergency', label: 'Medical Emergency' },
              { value: 'Supplies Needed', label: 'Supplies / Food Needed' },
              { value: 'Search & Rescue', label: 'Search & Rescue' },
              { value: 'Infrastructure Damage', label: 'Infrastructure Damage' },
            ]}
          />
          <TextField
            label="Location"
            value={editForm.location}
            onChange={(e) => setEditForm({ ...editForm, location: e.target.value })}
            leadingIcon="location_on"
          />
          <div className="space-y-1">
            <label className="block text-sm font-medium text-[var(--color-on-surface-variant)]">Description</label>
            <textarea
              value={editForm.description}
              onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
              rows={4}
              className="w-full px-4 py-3 rounded-xl bg-[var(--color-surface-variant)] text-[var(--color-on-surface)] placeholder:text-[var(--color-outline)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] resize-none"
            />
          </div>
        </div>
      </Dialog>

      {/* Action Drawer (Mobile) */}
      {drawerIncident && (
        <IncidentActionDrawer
          incident={drawerIncident}
          open={drawerOpen}
          onClose={closeDrawer}
          userProfile={userProfile}
          volunteers={volunteers}
          onComplete={onComplete}
          onUpdateIncident={onUpdateIncident}
          onEditClick={handleEditClick}
          onViewDetails={handleViewDetails}
        />
      )}

      {/* Context Menu (Desktop) */}
      {contextMenu && (
        <IncidentContextMenu
          incident={contextMenu.incident}
          open={!!contextMenu}
          position={{ x: contextMenu.x, y: contextMenu.y }}
          onClose={closeContextMenu}
          userProfile={userProfile}
          volunteers={volunteers}
          onComplete={onComplete}
          onUpdateIncident={onUpdateIncident}
          onEditClick={handleEditClick}
          onViewDetails={handleViewDetails}
        />
      )}
    </motion.div>
  );
};
