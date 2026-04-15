import React, { useState, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Icon } from './ui/M3Components';

// Types
type SeverityFilter = 'all' | 'critical' | 'warning' | 'normal';
type UserRole = 'user' | 'responder' | 'admin';
type ScreenContext = 'home' | 'map' | 'incident' | 'messages' | 'team' | 'profile' | 'default';

interface DynamicFABProps {
  screenContext: ScreenContext;
  userRole: UserRole;
  onSOSClick: () => void;
  onAIAssistClick?: () => void;
  onNewIncidentClick?: () => void;
  onSeverityFilterChange?: (filter: SeverityFilter) => void;
  onAssignClick?: () => void;
  onResolveClick?: () => void;
  currentSeverityFilter?: SeverityFilter;
  incidentId?: string;
  disabled?: boolean;
}

// Severity filter configuration
const SEVERITY_CONFIG: Record<SeverityFilter, { color: string; label: string; icon: string; bgClass: string }> = {
  all: { 
    color: 'var(--color-primary)', 
    label: 'All Incidents', 
    icon: 'layers',
    bgClass: 'bg-[var(--color-primary)]'
  },
  critical: { 
    color: 'var(--color-error)', 
    label: 'Critical', 
    icon: 'warning',
    bgClass: 'bg-[var(--color-error)]'
  },
  warning: { 
    color: 'var(--color-warning)', 
    label: 'Warning', 
    icon: 'error_outline',
    bgClass: 'bg-[var(--color-warning)]'
  },
  normal: { 
    color: 'var(--color-success)', 
    label: 'Resolved', 
    icon: 'check_circle',
    bgClass: 'bg-[var(--color-success)]'
  },
};

const SEVERITY_CYCLE: SeverityFilter[] = ['all', 'critical', 'warning', 'normal'];

// Bottom Sheet Component
const BottomSheet: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  onSOSClick: () => void;
  onAIAssistClick?: () => void;
  onNewIncidentClick?: () => void;
}> = ({ isOpen, onClose, onSOSClick, onAIAssistClick, onNewIncidentClick }) => {
  const actions = [
    { 
      id: 'sos', 
      label: 'Emergency SOS', 
      icon: 'sos', 
      color: 'bg-[var(--color-error)]', 
      textColor: 'text-white',
      onClick: onSOSClick,
      primary: true
    },
    { 
      id: 'ai', 
      label: 'AI Assistant', 
      icon: 'smart_toy', 
      color: 'bg-[var(--color-tertiary)]', 
      textColor: 'text-white',
      onClick: onAIAssistClick
    },
    { 
      id: 'incident', 
      label: 'Report Incident', 
      icon: 'add_alert', 
      color: 'bg-[var(--color-secondary)]', 
      textColor: 'text-white',
      onClick: onNewIncidentClick
    },
  ];

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40"
          />
          
          {/* Sheet */}
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="fixed bottom-0 left-0 right-0 z-50 bg-[var(--color-surface-container)] rounded-t-3xl shadow-2xl max-h-[70vh] overflow-hidden"
          >
            {/* Handle */}
            <div className="flex justify-center pt-3 pb-2">
              <div className="w-12 h-1.5 bg-[var(--color-outline-variant)] rounded-full" />
            </div>

            {/* Header */}
            <div className="px-6 pb-4 border-b border-[var(--color-outline-variant)]">
              <h2 className="text-xl font-semibold text-[var(--color-on-surface)]">Quick Actions</h2>
              <p className="text-sm text-[var(--color-on-surface-variant)] mt-1">
                Select an action to proceed
              </p>
            </div>

            {/* Actions Grid */}
            <div className="p-6 grid grid-cols-3 gap-4">
              {actions.map((action, index) => (
                <motion.button
                  key={action.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => {
                    action.onClick?.();
                    onClose();
                  }}
                  className={`
                    flex flex-col items-center justify-center p-4 rounded-2xl
                    ${action.color} ${action.textColor}
                    ${action.primary ? 'ring-2 ring-[var(--color-error)]/30' : ''}
                    shadow-lg transition-shadow hover:shadow-xl
                  `}
                >
                  <Icon name={action.icon} size={32} />
                  <span className="text-xs font-medium mt-2 text-center leading-tight">
                    {action.label}
                  </span>
                </motion.button>
              ))}
            </div>

            {/* Cancel Button */}
            <div className="px-6 pb-8">
              <button
                onClick={onClose}
                className="w-full py-3 rounded-xl bg-[var(--color-surface-variant)] text-[var(--color-on-surface-variant)] font-medium hover:bg-[var(--color-surface-variant)]/80 transition-colors"
              >
                Cancel
              </button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

// Map Severity FAB
const MapSeverityFAB: React.FC<{
  currentFilter: SeverityFilter;
  onFilterChange: (filter: SeverityFilter) => void;
}> = ({ currentFilter, onFilterChange }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const config = SEVERITY_CONFIG[currentFilter];

  const cycleFilter = useCallback(() => {
    const currentIndex = SEVERITY_CYCLE.indexOf(currentFilter);
    const nextIndex = (currentIndex + 1) % SEVERITY_CYCLE.length;
    onFilterChange(SEVERITY_CYCLE[nextIndex]);
  }, [currentFilter, onFilterChange]);

  return (
    <div className="relative">
      {/* Expanded Options */}
      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.8, y: 20 }}
            className="absolute bottom-20 right-0 bg-[var(--color-surface-container)] rounded-2xl shadow-xl p-2 min-w-[160px]"
          >
            {SEVERITY_CYCLE.map((severity, index) => {
              const severityConfig = SEVERITY_CONFIG[severity];
              return (
                <motion.button
                  key={severity}
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.05 }}
                  onClick={() => {
                    onFilterChange(severity);
                    setIsExpanded(false);
                  }}
                  className={`
                    w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-colors
                    ${currentFilter === severity 
                      ? 'bg-[var(--color-surface-variant)]' 
                      : 'hover:bg-[var(--color-surface-variant)]/50'
                    }
                  `}
                >
                  <div 
                    className={`w-8 h-8 rounded-lg flex items-center justify-center ${severityConfig.bgClass}`}
                    style={{ color: 'white' }}
                  >
                    <Icon name={severityConfig.icon} size={18} />
                  </div>
                  <span className="text-sm font-medium text-[var(--color-on-surface)]">
                    {severityConfig.label}
                  </span>
                  {currentFilter === severity && (
                    <Icon name="check" size={18} className="ml-auto text-[var(--color-primary)]" />
                  )}
                </motion.button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main FAB */}
      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => setIsExpanded(!isExpanded)}
        onDoubleClick={cycleFilter}
        className={`
          relative w-14 h-14 rounded-full shadow-lg flex items-center justify-center
          ${config.bgClass} text-white
          transition-all duration-300
        `}
        style={{ boxShadow: `0 4px 20px ${config.color}40` }}
      >
        <motion.div
          key={currentFilter}
          initial={{ rotate: -180, opacity: 0 }}
          animate={{ rotate: 0, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 300 }}
        >
          <Icon name={config.icon} size={24} />
        </motion.div>

        {/* Pulse Animation for Critical */}
        {currentFilter === 'critical' && (
          <motion.div
            animate={{ scale: [1, 1.4], opacity: [0.6, 0] }}
            transition={{ duration: 1.5, repeat: Infinity }}
            className="absolute inset-0 rounded-full bg-[var(--color-error)]"
          />
        )}
      </motion.button>

      {/* Label */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="absolute -bottom-6 left-1/2 -translate-x-1/2 whitespace-nowrap"
      >
        <span className="text-xs font-medium text-[var(--color-on-surface-variant)] bg-[var(--color-surface-container)] px-2 py-1 rounded-full shadow">
          {config.label}
        </span>
      </motion.div>
    </div>
  );
};

// Incident Actions FAB
const IncidentActionsFAB: React.FC<{
  userRole: UserRole;
  onAssign?: () => void;
  onResolve?: () => void;
}> = ({ userRole, onAssign, onResolve }) => {
  const [isExpanded, setIsExpanded] = useState(false);

  const actions = useMemo(() => {
    const baseActions = [];
    
    if (userRole === 'admin') {
      baseActions.push({
        id: 'assign',
        label: 'Assign',
        icon: 'person_add',
        color: 'bg-[var(--color-primary)]',
        onClick: onAssign
      });
    }
    
    if (userRole === 'admin' || userRole === 'responder') {
      baseActions.push({
        id: 'resolve',
        label: 'Resolve',
        icon: 'check_circle',
        color: 'bg-[var(--color-success)]',
        onClick: onResolve
      });
    }

    return baseActions;
  }, [userRole, onAssign, onResolve]);

  if (actions.length === 0) return null;

  return (
    <div className="relative">
      {/* Expanded Actions */}
      <AnimatePresence>
        {isExpanded && (
          <>
            {actions.map((action, index) => (
              <motion.button
                key={action.id}
                initial={{ opacity: 0, y: 0, scale: 0 }}
                animate={{ 
                  opacity: 1, 
                  y: -((index + 1) * 60), 
                  scale: 1 
                }}
                exit={{ opacity: 0, y: 0, scale: 0 }}
                transition={{ type: 'spring', stiffness: 300, delay: index * 0.05 }}
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                onClick={() => {
                  action.onClick?.();
                  setIsExpanded(false);
                }}
                className={`
                  absolute bottom-0 right-0 w-12 h-12 rounded-full shadow-lg
                  ${action.color} text-white flex items-center justify-center
                `}
              >
                <Icon name={action.icon} size={22} />
              </motion.button>
            ))}

            {/* Labels */}
            {actions.map((action, index) => (
              <motion.span
                key={`label-${action.id}`}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0, y: -((index + 1) * 60) }}
                exit={{ opacity: 0, x: 20 }}
                transition={{ delay: index * 0.05 + 0.1 }}
                className="absolute bottom-3 right-16 text-sm font-medium text-[var(--color-on-surface)] bg-[var(--color-surface-container)] px-3 py-1.5 rounded-lg shadow whitespace-nowrap"
              >
                {action.label}
              </motion.span>
            ))}
          </>
        )}
      </AnimatePresence>

      {/* Main FAB */}
      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => setIsExpanded(!isExpanded)}
        className={`
          relative w-14 h-14 rounded-full shadow-lg flex items-center justify-center
          bg-[var(--color-primary)] text-[var(--color-on-primary)]
          transition-all duration-300
        `}
      >
        <motion.div
          animate={{ rotate: isExpanded ? 45 : 0 }}
          transition={{ type: 'spring', stiffness: 300 }}
        >
          <Icon name={isExpanded ? 'close' : 'more_vert'} size={24} />
        </motion.div>
      </motion.button>
    </div>
  );
};

// Extended FAB for Home Screen
const ExtendedFAB: React.FC<{
  onClick: () => void;
  isExpanded: boolean;
}> = ({ onClick, isExpanded }) => {
  return (
    <motion.button
      layout
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
      className={`
        flex items-center gap-2 rounded-2xl shadow-lg
        bg-[var(--color-primary-container)] text-[var(--color-on-primary-container)]
        font-medium transition-all duration-300
        ${isExpanded ? 'px-6 py-4' : 'p-4'}
      `}
      style={{ boxShadow: '0 4px 20px var(--color-primary)30' }}
    >
      <motion.div
        animate={{ rotate: isExpanded ? 0 : 360 }}
        transition={{ duration: 0.3 }}
      >
        <Icon name="add" size={24} />
      </motion.div>
      <AnimatePresence>
        {isExpanded && (
          <motion.span
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: 'auto', opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            className="overflow-hidden whitespace-nowrap"
          >
            Quick Actions
          </motion.span>
        )}
      </AnimatePresence>
    </motion.button>
  );
};

// Main Dynamic FAB Component
export const DynamicFAB: React.FC<DynamicFABProps> = ({
  screenContext,
  userRole,
  onSOSClick,
  onAIAssistClick,
  onNewIncidentClick,
  onSeverityFilterChange,
  onAssignClick,
  onResolveClick,
  currentSeverityFilter = 'all',
  disabled = false
}) => {
  const [isBottomSheetOpen, setIsBottomSheetOpen] = useState(false);
  const [isExtended, setIsExtended] = useState(true);

  // Auto-shrink extended FAB after 3 seconds
  React.useEffect(() => {
    if (screenContext === 'home' && isExtended) {
      const timer = setTimeout(() => setIsExtended(false), 3000);
      return () => clearTimeout(timer);
    }
  }, [screenContext, isExtended]);

  // Reset extended state when changing screens
  React.useEffect(() => {
    setIsExtended(true);
  }, [screenContext]);

  if (disabled) return null;

  const renderFAB = () => {
    switch (screenContext) {
      case 'home':
      case 'default':
        return (
          <>
            <ExtendedFAB 
              onClick={() => setIsBottomSheetOpen(true)} 
              isExpanded={isExtended}
            />
            <BottomSheet
              isOpen={isBottomSheetOpen}
              onClose={() => setIsBottomSheetOpen(false)}
              onSOSClick={onSOSClick}
              onAIAssistClick={onAIAssistClick}
              onNewIncidentClick={onNewIncidentClick}
            />
          </>
        );

      case 'map':
        return onSeverityFilterChange ? (
          <MapSeverityFAB
            currentFilter={currentSeverityFilter}
            onFilterChange={onSeverityFilterChange}
          />
        ) : null;

      case 'incident':
        return (
          <IncidentActionsFAB
            userRole={userRole}
            onAssign={onAssignClick}
            onResolve={onResolveClick}
          />
        );

      case 'messages':
      case 'team':
      case 'profile':
        // Simple SOS FAB for these screens
        return (
          <motion.button
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.95 }}
            onClick={onSOSClick}
            className="w-14 h-14 bg-[var(--color-error)] text-white rounded-full shadow-lg flex items-center justify-center"
            style={{ boxShadow: '0 4px 20px var(--color-error)40' }}
          >
            <span className="text-xl font-bold">SOS</span>
            <motion.div
              animate={{ scale: [1, 1.3], opacity: [0.5, 0] }}
              transition={{ duration: 2, repeat: Infinity }}
              className="absolute inset-0 rounded-full border-2 border-[var(--color-error)]"
            />
          </motion.button>
        );

      default:
        return null;
    }
  };

  return (
    <motion.div
      initial={{ scale: 0, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 400, damping: 30 }}
      className="fixed bottom-24 md:bottom-8 right-4 md:right-8 z-50"
    >
      {renderFAB()}
    </motion.div>
  );
};

export default DynamicFAB;
