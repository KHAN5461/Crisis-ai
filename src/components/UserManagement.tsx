import React from 'react';
import { motion } from 'motion/react';
import { User, Shield, ShieldAlert, Mail, UserCheck, UserMinus, Zap, Check, X, Info, Users } from 'lucide-react';
import { UserProfile } from '../types';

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
      className="max-w-4xl mx-auto space-y-8"
    >
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-slate-900 tracking-tight">User Management</h2>
        <p className="text-slate-500 mt-1">Manage user roles and permissions for the CrisisMesh network.</p>
      </div>

      {/* Pending Responder Applications */}
      {pendingResponders.length > 0 && (
        <div className="bg-amber-50/50 rounded-3xl border border-amber-200/60 overflow-hidden shadow-sm">
          <div className="px-6 py-4 border-b border-amber-200/60 bg-amber-100/30 flex items-center justify-between">
            <div className="font-bold text-amber-900 flex items-center gap-2">
              <Zap size={18} className="text-amber-600" /> Responder Applications
            </div>
            <span className="bg-amber-500 text-white text-[10px] font-bold px-2.5 py-1 rounded-md uppercase tracking-wider">
              {pendingResponders.length} Pending
            </span>
          </div>
          <div className="divide-y divide-amber-100/50">
            {pendingResponders.map(user => (
              <div key={user.uid} className="p-6">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 bg-white border border-amber-200/60 rounded-xl flex items-center justify-center text-amber-600 shrink-0 shadow-sm">
                      <User size={24} />
                    </div>
                    <div className="space-y-3">
                      <div>
                        <p className="font-bold text-slate-900 text-lg leading-none">{user.displayName || user.email}</p>
                        <p className="text-xs font-semibold text-amber-700 mt-1 uppercase tracking-wider">{user.email}</p>
                      </div>
                      
                      {user.responderDetails && (
                        <div className="bg-white/80 p-4 rounded-xl border border-amber-100 space-y-3 shadow-sm">
                          <div className="grid grid-cols-2 gap-4 text-xs">
                            <div>
                              <p className="font-bold text-slate-400 uppercase tracking-wider mb-1">Skills</p>
                              <p className="font-semibold text-slate-700">{user.responderDetails.skills.join(', ')}</p>
                            </div>
                            <div>
                              <p className="font-bold text-slate-400 uppercase tracking-wider mb-1">Location</p>
                              <p className="font-semibold text-slate-700">{user.responderDetails.location}</p>
                            </div>
                          </div>
                          <div>
                            <p className="font-bold text-slate-400 uppercase tracking-wider mb-1">Experience</p>
                            <p className="text-slate-600 font-medium leading-relaxed italic">"{user.responderDetails.experience}"</p>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                  
                  {isAdmin && (
                    <div className="flex flex-row md:flex-col gap-2 shrink-0">
                      <button 
                        onClick={() => onApproveResponder(user.uid, true)}
                        className="flex-1 md:w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 px-6 rounded-xl text-sm transition-colors flex items-center justify-center gap-2 shadow-sm shadow-emerald-600/20"
                      >
                        <Check size={18} /> Approve
                      </button>
                      <button 
                        onClick={() => onApproveResponder(user.uid, false)}
                        className="flex-1 md:w-full bg-white border border-amber-200 hover:bg-amber-50 text-amber-700 font-bold py-2.5 px-6 rounded-xl text-sm transition-colors flex items-center justify-center gap-2 shadow-sm"
                      >
                        <X size={18} /> Reject
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* General User List */}
      <div className="glass-panel rounded-3xl shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
          <div className="font-bold text-slate-700 flex items-center gap-2">
            <User size={16} /> Registered Users
          </div>
          <div className="text-sm text-slate-500">
            {otherUsers.length} Users
          </div>
        </div>
        
        <div className="divide-y divide-slate-100/50">
          {otherUsers.map(user => (
            <div key={user.uid} className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/50 transition-colors">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-slate-50 border border-slate-200/50 rounded-full flex items-center justify-center text-slate-400 overflow-hidden shadow-sm">
                  {user.photoURL ? (
                    <img src={user.photoURL} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                  ) : user.roles?.includes('admin') ? (
                    <ShieldAlert size={20} className="text-blue-600" />
                  ) : (
                    <User size={20} />
                  )}
                </div>
                <div>
                  <div className="font-bold text-slate-900 flex items-center gap-2">
                    {user.displayName || user.email || 'Anonymous User'}
                    <div className="flex gap-1">
                      {user.roles?.map(role => (
                        <span key={role} className={`text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md border ${
                          role === 'admin' ? 'bg-blue-50 text-blue-700 border-blue-100/50' :
                          role === 'responder' ? 'bg-emerald-50 text-emerald-700 border-emerald-100/50' :
                          'bg-slate-50 text-slate-700 border-slate-100/50'
                        }`}>
                          {role}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="text-xs font-semibold text-slate-400 mt-0.5 flex items-center gap-1">
                    <Mail size={12} /> {user.email}
                  </div>
                </div>
              </div>
              
              {isAdmin && (
                <div className="flex items-center gap-2">
                  {user.roles?.includes('admin') ? (
                    <button
                      onClick={() => onUpdateRole(user.uid, 'user')}
                      className="flex items-center gap-2 px-5 py-2 text-xs font-bold text-red-600 bg-red-50 hover:bg-red-100 rounded-full transition-colors border border-red-100/50 shadow-sm"
                    >
                      <UserMinus size={14} />
                      Demote
                    </button>
                  ) : (
                    <>
                      <button
                        onClick={() => onUpdateRole(user.uid, 'admin')}
                        className="flex items-center gap-2 px-5 py-2 text-xs font-bold text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-full transition-colors border border-blue-100/50 shadow-sm"
                      >
                        <Shield size={14} />
                        Make Admin
                      </button>
                      {!user.roles?.includes('responder') && (
                        <button
                          onClick={() => onUpdateRole(user.uid, 'responder')}
                          className="flex items-center gap-2 px-5 py-2 text-xs font-bold text-emerald-600 bg-emerald-50 hover:bg-emerald-100 rounded-full transition-colors border border-emerald-100/50 shadow-sm"
                        >
                          <Zap size={14} />
                          Make Responder
                        </button>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>
          ))}
          {otherUsers.length === 0 && (
            <div className="p-24 text-center flex flex-col items-center">
              <div className="w-40 h-40 mb-6 relative">
                <svg viewBox="0 0 200 200" className="w-full h-full text-slate-100" fill="currentColor">
                  <circle cx="100" cy="100" r="80" />
                  <circle cx="100" cy="100" r="60" className="text-slate-200/50" />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-16 h-16 bg-white rounded-full shadow-md flex items-center justify-center text-slate-400 border border-slate-100">
                    <Users size={32} />
                  </div>
                </div>
              </div>
              <p className="font-bold text-slate-900 text-xl mb-2">No other users found</p>
              <p className="text-base text-slate-500 font-medium">The network is currently quiet.</p>
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
};
