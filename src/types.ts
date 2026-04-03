export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId: string | undefined;
    email: string | null | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
    tenantId: string | null | undefined;
    providerInfo: {
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }[];
  }
}

export interface IncidentRequest {
  id: string;
  name: string;
  type: string;
  description: string;
  location: string;
  priority: 'HIGH' | 'MEDIUM' | 'LOW';
  status: 'Pending' | 'Assigned' | 'Completed';
  assignedTo: string | null;
  assignedToId?: string | null;
  timestamp: number;
  authorId: string;
  lat?: number;
  lng?: number;
}

export interface Notification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: 'INFO' | 'ALERT' | 'SUCCESS' | 'INCIDENT';
  isRead: boolean;
  timestamp: number;
  link?: string;
}

export interface Volunteer {
  id: string;
  uid?: string;
  name: string;
  role: string;
  isAvailable: boolean;
  location: string;
  status?: 'Active' | 'On Break' | 'Offline';
  statusUntil?: number;
}

export interface UserProfile {
  uid: string;
  email: string | null;
  displayName?: string | null;
  photoURL?: string | null;
  roles: ('admin' | 'user' | 'responder')[];
  lat?: number | null;
  lng?: number | null;
  bio?: string;
  stats?: {
    incidentsResolved: number;
    hoursVolunteered: number;
    rating: number;
  };
  responderStatus?: 'none' | 'pending' | 'approved' | 'rejected';
  responderDetails?: {
    skills: string[];
    experience: string;
    availability: string;
    location: string;
  };
  notificationSettings?: {
    newIncidents: boolean;
    responderUpdates: boolean;
    systemAlerts: boolean;
  };
}
