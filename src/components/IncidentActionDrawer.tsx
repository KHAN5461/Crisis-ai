import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { IncidentRequest, Volunteer, UserProfile } from '../types';
import { Icon, Button } from './ui/M3Components';
import { useIncidentActions } from '../hooks/useIncidentActions';

interface IncidentActionDrawerProps {
  incident: IncidentRequest;
  open: boolean;
  onClose: () => void;
  userProfile: UserProfile | null;
  volunteers: Volunteer[];
  onComplete: (id: string) => Promise<void>;
  onUpdateIncident: (id: string, updates: Partial<IncidentRequest>) => Promise<void>;
  onEditClick: (incident: IncidentRequest) => void;
  onViewDetails: (incident: IncidentRequest) => void;
}

export const IncidentActionDrawer: React.FC<IncidentActionDrawerProps> = ({
  incident,
  open,
  onClose,
  userProfile,
  volunteers,
  onComplete,
  onUpdateIncident,
  onEditClick,
  onViewDetails
}) => {
  const [showAssignSubmenu, setShowAssignSubmenu] = useState(false);
  
  const {
    canAssign,
    canEdit,
    canResolve,
    getActions,
    getAvailableResponders,
    assignToResponder
  } = useIncidentActions(incident, userProfile, onComplete, onUpdateIncident, volunteers);

  const actions = getActions();
  const availableResponders = getAvailableResponders();

  const handleActionClick = async (actionId: string) => {
    if (actionId === 'assign') {
      setShowAssignSubmenu(true);
    } else if (actionId === 'edit') {
      onEditClick(incident);
      onClose();
    } else if (actionId === 'resolve') {
      const action = actions.find(a => a.id === 'resolve');
      if (action?.onClick) {
        await action.onClick();
        onClose();
      }
    }
  };

  const handleAssignResponder = async (responderId: string, responderName: string) => {
    await assignToResponder(responderId, responderName);
    setShowAssignSubmenu(false);
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/40 z-40"
          />

          {/* Drawer */}
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 30, stiffness: 300 }}
            className="fixed bottom-0 left-0 right-0 z-50 bg-[var(--color-surface)] rounded-t-3xl shadow-2xl max-h-[90vh] overflow-y-auto"
          >
            {/* Handle */}
            <div className="flex justify-center pt-3 pb-2">
              <div className="w-12 h-1 bg-[var(--color-outline-variant)] rounded-full" />
            </div>

            {/* Content */}
            <div className="p-6 space-y-4">
              {!showAssignSubmenu ? (
                <>
                  {/* Header */}
                  <div className="flex items-center justify-between mb-6">
                    <div>
                      <h3 className="text-lg font-semibold text-[var(--color-on-surface)]">
                        Incident Actions
                      </h3>
                      <p className="text-sm text-[var(--color-on-surface-variant)] mt-1">
                        #{incident.id.slice(0, 8)} • {incident.type}
                      </p>
                    </div>
                    <button
                      onClick={onClose}
                      className="p-2 rounded-full hover:bg-[var(--color-surface-variant)] text-[var(--color-on-surface-variant)]"
                    >
                      <Icon name="close" size={24} />
                    </button>
                  </div>

                  {/* Actions List */}
                  <div className="space-y-2">
                    {actions.map((action) => (
                      <motion.button
                        key={action.id}
                        onClick={() => handleActionClick(action.id)}
                        whileTap={{ scale: 0.98 }}
                        className="w-full flex items-center gap-4 p-4 rounded-xl hover:bg-[var(--color-surface-variant)] transition-colors text-left"
                      >
                        <div className="w-10 h-10 rounded-lg bg-[var(--color-primary-container)] flex items-center justify-center text-[var(--color-on-primary-container)] flex-shrink-0">
                          <Icon name={action.icon} size={20} />
                        </div>
                        <div className="flex-1">
                          <p className="font-medium text-[var(--color-on-surface)]">
                            {action.label}
                          </p>
                        </div>
                        <Icon name="chevron_right" size={20} className="text-[var(--color-outline)]" />
                      </motion.button>
                    ))}
                  </div>

                  {/* Info */}
                  {!actions.length && (
                    <div className="text-center py-8">
                      <Icon name="lock" size={32} className="text-[var(--color-outline)] mx-auto mb-2" />
                      <p className="text-sm text-[var(--color-on-surface-variant)]">
                        No actions available for this incident
                      </p>
                    </div>
                  )}
                </>
              ) : (
                <>
                  {/* Assign Submenu */}
                  <div className="flex items-center justify-between mb-6">
                    <button
                      onClick={() => setShowAssignSubmenu(false)}
                      className="flex items-center gap-2 text-[var(--color-primary)] hover:text-[var(--color-primary)] transition-colors"
                    >
                      <Icon name="arrow_back" size={20} />
                      <span className="text-sm font-medium">Back</span>
                    </button>
                    <h3 className="text-lg font-semibold text-[var(--color-on-surface)]">
                      Select Responder
                    </h3>
                    <div className="w-10" /> {/* Spacer */}
                  </div>

                  {/* Responder List */}
                  {availableResponders.length > 0 ? (
                    <div className="space-y-2">
                      {availableResponders.map((responder) => (
                        <motion.button
                          key={responder.id}
                          onClick={() =>
                            handleAssignResponder(responder.id || responder.uid || '', responder.name)
                          }
                          whileTap={{ scale: 0.98 }}
                          className="w-full flex items-center gap-4 p-4 rounded-xl hover:bg-[var(--color-surface-variant)] transition-colors text-left"
                        >
                          <div className="w-10 h-10 rounded-full bg-[var(--color-success-container)] flex items-center justify-center text-[var(--color-on-success-container)] flex-shrink-0">
                            <Icon name="person" size={20} />
                          </div>
                          <div className="flex-1">
                            <p className="font-medium text-[var(--color-on-surface)]">
                              {responder.name}
                            </p>
                            <p className="text-xs text-[var(--color-on-surface-variant)]">
                              {responder.status || 'Active'}
                            </p>
                          </div>
                          <span className={`w-3 h-3 rounded-full ${
                            responder.status === 'Active'
                              ? 'bg-[var(--color-success)]'
                              : 'bg-[var(--color-warning)]'
                          }`} />
                        </motion.button>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-8">
                      <Icon name="group" size={32} className="text-[var(--color-outline)] mx-auto mb-2" />
                      <p className="text-sm text-[var(--color-on-surface-variant)]">
                        No responders available
                      </p>
                    </div>
                  )}
                </>
              )}

              {/* Footer Spacing */}
              <div className="h-4" />
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};
