/**
 * Offline-First SOS Submission Manager
 */

import { isOnline } from '../hooks/useNetworkStatus';
import { queueAction } from './syncEngine';
import { addDoc, collection, Timestamp } from 'firebase/firestore';
import { db } from '../firebase';
import { toast } from 'sonner';

export interface SOSSubmissionData {
  name: string;
  type: string;
  description: string;
  location: string;
  severity: 'HIGH' | 'CRITICAL';
  userProfile?: {
    uid: string;
    displayName?: string;
    email?: string;
  };
}

export interface SOSResult {
  success: boolean;
  id?: string;
  message: string;
  isOffline: boolean;
}

/**
 * Submit SOS with offline-first handling
 */
export async function submitSOS(data: SOSSubmissionData): Promise<SOSResult> {
  console.log('[CrisisMesh SOS] Submitting SOS:', data);

  // Validate required fields
  if (!data.location || !data.description) {
    return {
      success: false,
      message: 'Location and description are required',
      isOffline: false,
    };
  }

  try {
    if (isOnline()) {
      return await submitSOSOnline(data);
    } else {
      return await submitSOSOffline(data);
    }
  } catch (error: any) {
    console.error('[CrisisMesh SOS] Submission error:', error);
    return {
      success: false,
      message: error.message || 'Failed to submit SOS',
      isOffline: !isOnline(),
    };
  }
}

/**
 * Submit directly to Firestore when online
 */
async function submitSOSOnline(data: SOSSubmissionData): Promise<SOSResult> {
  try {
    const incidentsRef = collection(db, 'incidents');
    
    const docRef = await addDoc(incidentsRef, {
      type: 'SOS',
      title: data.name,
      description: data.description,
      location: data.location,
      priority: data.severity === 'CRITICAL' ? 'CRITICAL' : 'HIGH',
      status: 'Pending',
      createdBy: data.userProfile?.uid,
      createdByName: data.userProfile?.displayName || data.name,
      timestamp: Timestamp.now(),
      createdAt: Timestamp.now(),
      syncedFromOffline: false,
    });

    console.log('[CrisisMesh SOS] Submitted online:', docRef.id);

    toast.success('SOS submitted successfully', {
      description: 'Responders are being notified',
    });

    return {
      success: true,
      id: docRef.id,
      message: 'SOS submitted successfully',
      isOffline: false,
    };
  } catch (error: any) {
    console.error('[CrisisMesh SOS] Online submission failed:', error);
    throw error;
  }
}

/**
 * Queue SOS for later submission when offline
 */
async function submitSOSOffline(data: SOSSubmissionData): Promise<SOSResult> {
  try {
    const actionId = await queueAction('SOS', {
      type: 'SOS',
      title: data.name,
      description: data.description,
      location: data.location,
      priority: data.severity === 'CRITICAL' ? 'CRITICAL' : 'HIGH',
      status: 'Pending',
      createdBy: data.userProfile?.uid,
      createdByName: data.userProfile?.displayName || data.name,
      createdAt: Date.now(),
    });

    console.log('[CrisisMesh SOS] Queued for offline sync:', actionId);

    toast.success('SOS saved offline', {
      description: 'Will be sent automatically when connection returns',
    });

    return {
      success: true,
      id: actionId,
      message: 'SOS saved offline - will sync when online',
      isOffline: true,
    };
  } catch (error: any) {
    console.error('[CrisisMesh SOS] Offline queue failed:', error);
    throw error;
  }
}

/**
 * Get SOS submission status
 */
export function getSOSStatus(result: SOSResult): {
  icon: string;
  color: string;
  text: string;
  subtext?: string;
} {
  if (!result.success) {
    return {
      icon: 'error',
      color: 'text-red-600',
      text: 'Submission Failed',
      subtext: result.message,
    };
  }

  if (result.isOffline) {
    return {
      icon: 'cloud_off',
      color: 'text-amber-600',
      text: 'Saved Offline',
      subtext: 'Will sync when connection returns',
    };
  }

  return {
    icon: 'check_circle',
    color: 'text-green-600',
    text: 'SOS Sent',
    subtext: 'Responders are being notified',
  };
}

export default {
  submitSOS,
  getSOSStatus,
};
