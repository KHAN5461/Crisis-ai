/**
 * Offline Status Banner Component
 */

import React from 'react';
import { Icon } from './ui/M3Components';

interface OfflineBannerProps {
  isOnline: boolean;
  syncStatus?: {
    isSyncing: boolean;
    lastSyncTime?: number;
    pendingCount: number;
  };
}

export const OfflineBanner: React.FC<OfflineBannerProps> = ({ isOnline, syncStatus }) => {
  if (isOnline && !syncStatus?.isSyncing) return null;

  const isOffline = !isOnline;
  const isSyncing = syncStatus?.isSyncing;

  return (
    <div
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        isOffline
          ? 'bg-[#D32F2F] text-white'
          : 'bg-[#388E3C] text-white'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          {isOffline && (
            <>
              <Icon name="cloud_off" size={20} />
              <span className="font-medium">
                You are offline - Changes will sync automatically
              </span>
            </>
          )}
          {isSyncing && !isOffline && (
            <>
              <div className="animate-spin">
                <Icon name="sync" size={20} />
              </div>
              <span className="font-medium">
                Syncing {syncStatus?.pendingCount || 0} action
                {(syncStatus?.pendingCount || 0) !== 1 ? 's' : ''}...
              </span>
            </>
          )}
          {!isSyncing && !isOffline && syncStatus?.pendingCount === 0 && (
            <>
              <Icon name="check_circle" size={20} />
              <span className="font-medium">All changes synced</span>
            </>
          )}
        </div>

        {syncStatus?.lastSyncTime && (
          <span className="text-xs opacity-80">
            Last synced: {new Date(syncStatus.lastSyncTime).toLocaleTimeString()}
          </span>
        )}
      </div>
    </div>
  );
};

export default OfflineBanner;
