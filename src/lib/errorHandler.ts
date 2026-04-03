import { toast } from 'sonner';
import { auth } from '../firebase';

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
    userId?: string;
    email?: string | null;
    emailVerified?: boolean;
    isAnonymous?: boolean;
    tenantId?: string | null;
    providerInfo?: {
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }[];
  }
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errorMessage = error instanceof Error ? error.message : String(error);
  
  const errInfo: FirestoreErrorInfo = {
    error: errorMessage,
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData.map(provider => ({
        providerId: provider.providerId,
        displayName: provider.displayName,
        email: provider.email,
        photoUrl: provider.photoURL
      })) || []
    },
    operationType,
    path
  };

  console.error('Firestore Error: ', JSON.stringify(errInfo));

  // User-friendly toast messages
  if (errorMessage.includes('Missing or insufficient permissions') || errorMessage.includes('permission-denied')) {
    toast.error('Permission Denied', {
      description: 'You do not have the required permissions to perform this action.',
    });
  } else if (errorMessage.includes('offline') || errorMessage.includes('network')) {
    toast.error('Network Error', {
      description: 'Please check your internet connection and try again.',
    });
  } else if (errorMessage.includes('quota')) {
    toast.error('Quota Exceeded', {
      description: 'The application has reached its database limits. Please try again later.',
    });
  } else {
    toast.error('An error occurred', {
      description: 'There was a problem communicating with the database.',
    });
  }

  // We still throw the error with the JSON string for the system to diagnose security rule issues
  throw new Error(JSON.stringify(errInfo));
}
