import { IncidentRequest, UserProfile } from '../types';
import { toast } from 'sonner';

export type ActionType = 'assign' | 'edit' | 'resolve';

export interface IncidentAction {
  icon: string;
  label: string;
  id: ActionType;
  onClick: () => void | Promise<void>;
}

export interface AssignAction extends IncidentAction {
  id: 'assign';
  submenu?: Array<{
    responderName: string;
    responderId: string;
    icon?: string;
  }>;
}

export const useIncidentActions = (
  incident: IncidentRequest,
  userProfile: UserProfile | null,
  onComplete: (id: string) => Promise<void>,
  onUpdateIncident: (id: string, updates: Partial<IncidentRequest>) => Promise<void>,
  volunteers: Array<{ id: string; uid?: string; name: string; status?: 'Active' | 'On Break' | 'Offline' }>
) => {
  const isAdmin = userProfile?.roles?.includes('admin');
  const isResponder = userProfile?.roles?.includes('responder');
  const canAssign = isAdmin;
  const canEdit = isAdmin;
  const canResolve = isAdmin || isResponder;

  // Get available responders (excluding already assigned and offline ones)
  const getAvailableResponders = () => {
    return volunteers.filter(v => 
      v.status !== 'Offline' && 
      v.id !== incident.assignedToId
    );
  };

  // Get role-based actions
  const getActions = (): IncidentAction[] => {
    const actions: IncidentAction[] = [];

    if (canAssign) {
      actions.push({
        icon: 'person_add',
        label: 'Assign',
        id: 'assign',
        onClick: () => {} // This will open submenu
      });
    }

    if (canEdit) {
      actions.push({
        icon: 'edit',
        label: 'Edit',
        id: 'edit',
        onClick: () => {} // Parent component handles this
      });
    }

    if (canResolve && incident.status !== 'Completed') {
      actions.push({
        icon: 'check_circle',
        label: 'Resolve',
        id: 'resolve',
        onClick: async () => {
          try {
            await onComplete(incident.id);
            toast.success(`Incident #${incident.id.slice(0, 8)} marked as resolved`);
          } catch (error) {
            toast.error('Failed to resolve incident');
            console.error('Error resolving incident:', error);
          }
        }
      });
    }

    // View details (all users)
    actions.push({
      icon: 'visibility',
      label: 'View Details',
      id: 'edit', // Reusing id for now
      onClick: () => {} // Parent component can handle this
    });

    return actions;
  };

  // Handle responder assignment
  const assignToResponder = async (responderId: string, responderName: string) => {
    try {
      await onUpdateIncident(incident.id, {
        assignedTo: responderName,
        assignedToId: responderId,
        status: 'Assigned'
      });
      toast.success(`Incident assigned to ${responderName}`);
    } catch (error) {
      toast.error('Failed to assign incident');
      console.error('Error assigning incident:', error);
    }
  };

  return {
    isAdmin,
    isResponder,
    canAssign,
    canEdit,
    canResolve,
    getActions,
    getAvailableResponders,
    assignToResponder
  };
};
