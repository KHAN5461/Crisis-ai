import React from 'react';
import { motion } from 'motion/react';
import { UserProfile } from '../types';
import { Icon, Card, Button, Chip, Avatar } from './ui/M3Components';

interface UserManagementProps {
  users: UserProfile[];
  onUpdateRole: (uid: string, newRole: 'admin' | 'user' | 'responder') => Promise<void>;
  onApproveResponder: (uid: string, approve: boolean) => Promise<void>;
  isAdmin: boolean;
}

export const UserManagement: React.FC<UserManagementProps> = ({ users, onUpdateRole, onApproveResponder, isAdmin }) => {
  const pendingResponders = users.filter(u => u.responderStatus === 'pending');
  const otherUsers = users.filter(u => u.responderStatus !== 'pending');

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-4xl mx-auto space-y-6"
    >
      <div>
        <h2 className="text-xl font-semibold text-[var(--color-on-surface)]">User Management</h2>
        <p className="text-sm text-[var(--color-on-surface-variant)] mt-1">
          Manage user roles and permissions for the CrisisMesh network.
        </p>
      </div>

      {/* Pending Responder Applications */}
      {pendingResponders.length > 0 && (
        <Card className="overflow-hidden border border-[var(--color-warning)]">
          <div className="px-5 py-4 border-b border-[var(--color-outline-variant)] bg-[var(--color-warning-container)] flex items-center justify-between">
            <div className="font-medium text-[var(--color-on-warning-container)] flex items-center gap-2">
              <Icon name="pending_actions" size={20} /> 
              Responder Applications
            </div>
            <Chip label={`${pendingResponders.length} Pending`} color="warning" />
          </div>
          <div className="divide-y divide-[var(--color-outline-variant)]">
            {pendingResponders.map(user => (
              <div key={user.uid} className="p-5">
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-5">
                  <div className="flex items-start gap-4">
                    <Avatar 
                      src={user.photoURL || undefined}
                      name={user.displayName || user.email || 'User'}
                      size="large"
                    />
                    <div className="space-y-3">
                      <div>
                        <p className="font-medium text-[var(--color-on-surface)]">
                          {user.displayName || user.email}
                        </p>
                        <p className="text-xs text-[var(--color-on-surface-variant)] mt-0.5">
                          {user.email}
                        </p>
                      </div>
                      
                      {user.responderDetails && (
                        <Card variant="filled" className="p-4 space-y-3 bg-[var(--color-surface-variant)]">
                          <div className="grid grid-cols-2 gap-4 text-xs">
                            <div>
                              <p className="text-[var(--color-on-surface-variant)] mb-1">Skills</p>
                              <p className="font-medium text-[var(--color-on-surface)]">
                                {user.responderDetails.skills.join(', ')}
                              </p>
                            </div>
                            <div>
                              <p className="text-[var(--color-on-surface-variant)] mb-1">Location</p>
                              <p className="font-medium text-[var(--color-on-surface)]">
                                {user.responderDetails.location}
                              </p>
                            </div>
                          </div>
                          <div>
                            <p className="text-[var(--color-on-surface-variant)] mb-1">Experience</p>
                            <p className="text-sm text-[var(--color-on-surface)] italic">
                              "{user.responderDetails.experience}"
                            </p>
                          </div>
                        </Card>
                      )}
                    </div>
                  </div>
                  
                  {isAdmin && (
                    <div className="flex flex-row md:flex-col gap-2 shrink-0">
                      <Button 
                        variant="filled"
                        icon="check"
                        onClick={() => onApproveResponder(user.uid, true)}
                        className="flex-1 bg-[var(--color-success)] hover:bg-[var(--color-success)]"
                      >
                        Approve
                      </Button>
                      <Button 
                        variant="outlined"
                        icon="close"
                        onClick={() => onApproveResponder(user.uid, false)}
                        className="flex-1"
                      >
                        Reject
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* General User List */}
      <Card className="overflow-hidden">
        <div className="px-5 py-4 border-b border-[var(--color-outline-variant)] bg-[var(--color-surface-container-high)] flex items-center justify-between">
          <div className="font-medium text-[var(--color-on-surface)] flex items-center gap-2">
            <Icon name="group" size={20} /> 
            Registered Users
          </div>
          <span className="text-sm text-[var(--color-on-surface-variant)]">
            {otherUsers.length} Users
          </span>
        </div>
        
        <div className="divide-y divide-[var(--color-outline-variant)]">
          {otherUsers.map(user => (
            <div key={user.uid} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[var(--color-surface-variant)]/50 transition-colors">
              <div className="flex items-center gap-4">
                <Avatar 
                  src={user.photoURL || undefined}
                  name={user.displayName || user.email || 'User'}
                  size="medium"
                />
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-[var(--color-on-surface)]">
                      {user.displayName || user.email || 'Anonymous User'}
                    </span>
                    <div className="flex gap-1">
                      {user.roles?.map(role => (
                        <Chip 
                          key={role}
                          label={role}
                          color={role === 'admin' ? 'error' : role === 'responder' ? 'success' : 'default'}
                        />
                      ))}
                    </div>
                  </div>
                  <div className="text-xs text-[var(--color-on-surface-variant)] mt-0.5 flex items-center gap-1">
                    <Icon name="mail" size={14} />
                    {user.email}
                  </div>
                </div>
              </div>
              
              {isAdmin && (
                <div className="flex items-center gap-2">
                  {user.roles?.includes('admin') ? (
                    <Button
                      variant="text"
                      icon="person_remove"
                      onClick={() => onUpdateRole(user.uid, 'user')}
                      className="text-[var(--color-error)]"
                    >
                      Demote
                    </Button>
                  ) : (
                    <>
                      <Button
                        variant="tonal"
                        icon="shield"
                        onClick={() => onUpdateRole(user.uid, 'admin')}
                      >
                        Make Admin
                      </Button>
                      {!user.roles?.includes('responder') && (
                        <Button
                          variant="text"
                          icon="engineering"
                          onClick={() => onUpdateRole(user.uid, 'responder')}
                        >
                          Make Responder
                        </Button>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>
          ))}
          
          {otherUsers.length === 0 && (
            <div className="p-12 text-center">
              <Icon name="group_off" size={48} className="text-[var(--color-outline)] mx-auto mb-4" />
              <p className="font-medium text-[var(--color-on-surface)] mb-1">No other users found</p>
              <p className="text-sm text-[var(--color-on-surface-variant)]">The network is currently quiet.</p>
            </div>
          )}
        </div>
      </Card>
    </motion.div>
  );
};
