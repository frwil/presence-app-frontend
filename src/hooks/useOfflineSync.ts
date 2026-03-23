// mobile/src/hooks/useOfflineSync.ts
import { useEffect, useState } from 'react';
import NetInfo from '@react-native-community/netinfo';
import { syncService, SyncProgress } from '../services/AdvancedSyncService';
import { offlineAuth } from '../services/OfflineAuthService';

export const useOfflineSync = () => {
  const [isConnected, setIsConnected] = useState<boolean>(true);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [pendingCount, setPendingCount] = useState<number>(0);
  const [syncProgress, setSyncProgress] = useState<SyncProgress | null>(null);
  const [lastSync, setLastSync] = useState<string | null>(null);

  useEffect(() => {
    // Écouter les changements de connexion
    const unsubscribe = NetInfo.addEventListener(state => {
      const connected = state.isConnected === true && state.isInternetReachable === true;
      setIsConnected(connected);
      
      if (connected) {
        syncService.getPendingCount().then(setPendingCount);
      }
    });

    // Récupérer la dernière synchronisation
    const loadLastSync = async () => {
      const session = await offlineAuth.getCurrentSession();
      if (session) {
        setLastSync(session.lastSyncAt);
      }
    };
    loadLastSync();

    // Écouter la progression
    syncService.onProgress(setSyncProgress);

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    // Synchronisation automatique quand la connexion revient
    if (isConnected && pendingCount > 0 && !isSyncing) {
      performSync();
    }
  }, [isConnected, pendingCount]);

  const performSync = async (showNotification: boolean = false) => {
    if (isSyncing) return;

    setIsSyncing(true);
    try {
      const result = await syncService.fullSync();
      const newCount = await syncService.getPendingCount();
      setPendingCount(newCount);
      
      const session = await offlineAuth.getCurrentSession();
      if (session) {
        setLastSync(session.lastSyncAt);
      }
      
      return result;
    } finally {
      setIsSyncing(false);
    }
  };

  return {
    isConnected,
    isSyncing,
    pendingCount,
    syncProgress,
    lastSync,
    sync: performSync,
  };
};