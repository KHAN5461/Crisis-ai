import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { IncidentRequest, Volunteer, UserProfile } from '../types';
import { Icon } from './ui/M3Components';
import { useIncidentActions } from '../hooks/useIncidentActions';

interface IncidentContextMenuProps {
  incident: IncidentRequest;
  open: boolean;
  position: { x: number; y: number };
  onClose: () => void;
  userProfile: UserProfile | null;
  volunteers: Volunteer[];
  onComplete: (id: string) => Promise<void>;
  onUpdateIncident: (id: string, updates: Partial<IncidentRequest>) => Promise<void>;
  onEditClick: (incident: IncidentRequest) => void;
  onViewDetails: (incident: IncidentRequest) => void;
}

export const IncidentContextMenu: React.FC<IncidentContextMenuProps> = ({
  incident,
  open,
  position,
  onClose,
  userProfile,
  volunteers,
  onComplete,
  onUpdateIncident,
  onEditClick,
  onViewDetails
}) => {
  const [showSubmenu, setShowSubmenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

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

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        onClose();
      }
    };

    if (open) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [open, onClose]);

  const handleActionClick = async (actionId: string) => {
    if (actionId === 'assign') {
      setShowSubmenu(true);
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
    onClose();
  };

  // Calculate menu position to keep it in viewport
  const getMenuPosition = () => {
    const menuWidth = showSubmenu ? 400 : 220;
    const menuHeight = showSubmenu ? 300 : actions.length * 44 + 16;

    let x = position.x;
    let y = position.y;

    if (x + menuWidth > window.innerWidth) {
      x = window.innerWidth - menuWidth - 16;
    }

    if (y + menuHeight > window.innerHeight) {
      y = window.innerHeight - menuHeight - 16;
    }

    return { x, y };
  };

  const menuPosition = getMenuPosition();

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
            className="fixed inset-0 z-40"
          />

          {/* Menu */}
          <motion.div
            ref={menuRef}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ type: 'spring', damping: 20, stiffness: 300 }}
            style={{
              position: 'fixed',
              top: menuPosition.y,
              left: menuPosition.x,
              zIndex: 50
            }}
            className="bg-[var(--color-surface)] rounded-2xl shadow-2xl border border-[var(--color-outline-variant)] overflow-hidden"
          >
            {!showSubmenu ? (
              <>
                {/* Header */}
                <div className="px-4 py-3 border-b border-[var(--color-outline-variant)] bg-[var(--color-surface-variant)]">
                  <p className="text-xs font-semibold text-[var(--color-on-surface-variant)] uppercase tracking-wide">
                    Incident Actions
                  </p>
                  <p className="text-xs text-[var(--color-outline)] mt-1">
                    #{incident.id.slice(0, 8)}
                  </p>
                </div>

                {/* Actions */}
                <div className="py-2">
                  {actions.length > 0 ? (
                    actions.map((action, index) => (
                      <motion.button
                        key={action.id}
                        onClick={() => handleActionClick(action.id)}
                        whileHover={{ backgroundColor: 'var(--color-surface-variant)' }}
                        whileTap={{ scale: 0.98 }}
                        className="w-full flex items-center gap-3 px-4 py-3 text-sm font-medium text-[var(--color-on-surface)] transition-colors hover:bg-[var(--color-surface-variant)]"
                      >
                        <Icon name={action.icon} size={18} />
                        <span>{action.label}</span>
                        {action.id === 'assign' && canAssign && (
                          <Icon name="chevron_right" size={16} className="ml-auto text-[var(--color-outline)]" />
                        )}
                      </motion.button>
                    ))
                  ) : (
                    <div className="px-4 py-6 text-center">
                      <Icon name="lock" size={20} className="text-[var(--color-outline)] mx-auto mb-2" />
                      <p className="text-xs text-[var(--color-on-surface-variant)]">
                        No actions available
                      </p>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <>
                {/* Assign Submenu Header */}
                <div className="px-4 py-3 border-b border-[var(--color-outline-variant)] bg-[var(--color-surface-variant)] flex items-center gap-2">
                  <button
                    onClick={() => setShowSubmenu(false)}
                    className="p-1 rounded hover:bg-[var(--color-surface)] transition-colors"
                  >
                    <Icon name="arrow_back" size={18} className="text-[var(--color-primary)]" />
                  </button>
                  <p className="text-xs font-semibold text-[var(--color-on-surface-variant)] uppercase tracking-wide">
                    Assign To
                  </p>
                </div>

                {/* Responders List */}
                <div className="py-2 max-h-80 overflow-y-auto">
                  {availableResponders.length > 0 ? (
                    availableResponders.map((responder) => (
                      <motion.button
                        key={responder.id}
                        onClick={() =>
                          handleAssignResponder(responder.id || responder.uid || '', responder.name)
                        }
                        whileHover={{ backgroundColor: 'var(--color-surface-variant)' }}
                        whileTap={{ scale: 0.98 }}
                        className="w-full flex items-center gap-3 px-4 py-3 text-sm text-[var(--color-on-surface)] transition-colors hover:bg-[var(--color-surface-variant)]"
                      >
                        <div className="w-6 h-6 rounded-full bg-[var(--color-success-container)] flex items-center justify-center text-[var(--color-on-success-container)] flex-shrink-0">
                          <Icon name="person" size={14} />
                        </div>
                        <div className="flex-1 text-left">
                          <p className="text-xs font-medium">{responder.name}</p>
                          <p className="text-[10px] text-[var(--color-on-surface-variant)]">
                            {responder.status || 'Active'}
                          </p>
                        </div>
                        <span className={`w-2 h-2 rounded-full ${
                          responder.status === 'Active'
                            ? 'bg-[var(--color-success)]'
                            : 'bg-[var(--color-warning)]'
                        }`} />
                      </motion.button>
                    ))
                  ) : (
                    <div className="px-4 py-6 text-center">
                      <Icon name="group" size={20} className="text-[var(--color-outline)] mx-auto mb-2" />
                      <p className="text-xs text-[var(--color-on-surface-variant)]">
                        No responders available
                      </p>
                    </div>
                  )}
                </div>
              </>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};
