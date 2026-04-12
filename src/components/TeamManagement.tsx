import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '../firebase';
import { UserProfile, Volunteer } from '../types';
import { Icon, Card, Button, Chip, TextField } from './ui/M3Components';
import { toast } from 'sonner';

interface TeamMemberCardProps {
  member: UserProfile | Volunteer;
  onSendMessage: (memberId: string, memberName: string) => void;
}

const TeamMemberCard: React.FC<TeamMemberCardProps> = ({ member, onSendMessage }) => {
  const getStatusColor = (status?: string) => {
    switch (status) {
      case 'Active':
        return { bg: 'bg-[var(--color-success)]', text: 'Online' };
      case 'On Break':
        return { bg: 'bg-[var(--color-warning)]', text: 'On Break' };
      default:
        return { bg: 'bg-[var(--color-outline)]', text: 'Offline' };
    }
  };

  const statusInfo = 'status' in member ? getStatusColor(member.status) : getStatusColor();
  const name = 'name' in member ? member.name : member.displayName || 'Team Member';
  const role = 'role' in member ? member.role : 'User';
  const location = 'location' in member ? member.location : 'Location unknown';
  const memberId = 'id' in member ? member.id : member.uid || '';

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="h-full"
    >
      <Card className="h-full flex flex-col p-4 hover:shadow-lg transition-shadow duration-300">
        {/* Header with Status */}
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center gap-3 flex-1">
            <div className="w-12 h-12 rounded-full bg-[var(--color-primary)]/20 flex items-center justify-center flex-shrink-0">
              <Icon name="person" size={24} className="text-[var(--color-primary)]" />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="font-semibold text-[var(--color-on-surface)] truncate text-sm">
                {name}
              </h3>
              <p className="text-xs text-[var(--color-on-surface-variant)] truncate">
                {role}
              </p>
            </div>
          </div>
          <div className={`w-3 h-3 rounded-full ${statusInfo.bg} flex-shrink-0`} aria-label={`Status: ${statusInfo.text}`} />
        </div>

        {/* Location */}
        <div className="flex items-center gap-2 mb-3 min-w-0">
          <Icon name="location_on" size={16} className="text-[var(--color-on-surface-variant)] flex-shrink-0" />
          <p className="text-xs text-[var(--color-on-surface-variant)] truncate">
            {location}
          </p>
        </div>

        {/* Status Chip */}
        <div className="mb-4">
          <Chip label={statusInfo.text} color={statusInfo.bg === 'bg-[var(--color-success)]' ? 'success' : statusInfo.bg === 'bg-[var(--color-warning)]' ? 'warning' : 'error'} />
        </div>

        {/* Send Message Button */}
        <Button
          variant="outlined"
          icon="message"
          onClick={() => onSendMessage(memberId, name)}
          className="w-full text-xs mt-auto"
        >
          Send Message
        </Button>
      </Card>
    </motion.div>
  );
};

interface TeamManagementProps {
  volunteers: (UserProfile | Volunteer)[];
  onSendMessage?: (memberId: string, memberName: string) => void;
}

export const TeamManagement: React.FC<TeamManagementProps> = ({ volunteers, onSendMessage }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Active' | 'On Break' | 'Offline'>('All');
  const [filteredTeam, setFilteredTeam] = useState<(UserProfile | Volunteer)[]>([]);

  useEffect(() => {
    let filtered = [...volunteers];

    // Filter by search query
    if (searchQuery) {
      filtered = filtered.filter(member => {
        const name = 'name' in member ? member.name : member.displayName || '';
        const location = 'location' in member ? member.location : '';
        const query = searchQuery.toLowerCase();
        return name.toLowerCase().includes(query) || location.toLowerCase().includes(query);
      });
    }

    // Filter by status
    if (statusFilter !== 'All') {
      filtered = filtered.filter(member => {
        const status = 'status' in member ? member.status : undefined;
        return status === statusFilter;
      });
    }

    setFilteredTeam(filtered);
  }, [searchQuery, statusFilter, volunteers]);

  const handleSendMessage = (memberId: string, memberName: string) => {
    if (onSendMessage) {
      onSendMessage(memberId, memberName);
    } else {
      toast.info(`Message feature will open a chat with ${memberName}`);
    }
  };

  const activeCount = volunteers.filter(m => ('status' in m ? m.status === 'Active' : false)).length;
  const onBreakCount = volunteers.filter(m => ('status' in m ? m.status === 'On Break' : false)).length;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="space-y-6"
    >
      {/* Hero Card */}
      <Card variant="filled" className="bg-[var(--color-primary)] text-[var(--color-on-primary)] p-6 relative overflow-hidden">
        <div className="relative z-10 flex items-start gap-4">
          <div className="w-12 h-12 rounded-xl bg-white/20 flex items-center justify-center">
            <Icon name="group" size={24} />
          </div>
          <div>
            <h2 className="text-xl font-semibold">Team Members</h2>
            <p className="text-sm text-white/80 mt-1">
              Manage and communicate with your team members
            </p>
          </div>
        </div>
        <Icon name="people_outline" size={180} className="absolute -bottom-12 -right-12 text-white/10" />
      </Card>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        <Card className="p-4 text-center">
          <div className="text-2xl font-bold text-[var(--color-primary)]">
            {volunteers.length}
          </div>
          <p className="text-xs text-[var(--color-on-surface-variant)] mt-1">Total Members</p>
        </Card>
        <Card className="p-4 text-center">
          <div className="text-2xl font-bold text-[var(--color-success)]">
            {activeCount}
          </div>
          <p className="text-xs text-[var(--color-on-surface-variant)] mt-1">Online</p>
        </Card>
        <Card className="p-4 text-center">
          <div className="text-2xl font-bold text-[var(--color-warning)]">
            {onBreakCount}
          </div>
          <p className="text-xs text-[var(--color-on-surface-variant)] mt-1">On Break</p>
        </Card>
      </div>

      {/* Search and Filters */}
      <div className="space-y-4">
        <TextField
          label="Search team members"
          icon="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Name or location..."
        />

        {/* Status Filter Chips */}
        <div className="flex gap-2 flex-wrap">
          {(['All', 'Active', 'On Break', 'Offline'] as const).map((status) => (
            <button
              key={status}
              onClick={() => setStatusFilter(status)}
              className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
                statusFilter === status
                  ? 'bg-[var(--color-primary)] text-[var(--color-on-primary)]'
                  : 'bg-[var(--color-surface-container)] text-[var(--color-on-surface)] hover:bg-[var(--color-surface-container-high)]'
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {/* Team Grid */}
      {filteredTeam.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <AnimatePresence mode="popLayout">
            {filteredTeam.map((member) => (
              <TeamMemberCard
                key={'id' in member ? member.id : member.uid}
                member={member}
                onSendMessage={handleSendMessage}
              />
            ))}
          </AnimatePresence>
        </div>
      ) : (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-center py-12"
        >
          <Icon name="people_outline" size={48} className="text-[var(--color-on-surface-variant)] mx-auto mb-3 opacity-50" />
          <p className="text-[var(--color-on-surface-variant)]">
            {volunteers.length === 0 ? 'No team members yet' : 'No team members match your filters'}
          </p>
        </motion.div>
      )}
    </motion.div>
  );
};
