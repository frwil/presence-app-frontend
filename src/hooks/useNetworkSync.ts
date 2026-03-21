// mobile/src/hooks/useNetworkSync.ts
import { useEffect, useState } from 'react';
import NetInfo from '@react-native-community/netinfo';
import { syncService, SyncResult } from '../services/SyncService';
import { Alert } from 'react-native';

export const useNetworkSync = () => {
  const [isConnected, setIsConnected] = useState<boolean>(true);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [pendingCount, setPendingCount] = useState<number>(0);

  useEffect(() => {
    // Vérifier la connexion initiale
    const checkConnection = async () => {
      const connected = await syncService.isConnected();
      setIsConnected(connected);
      
      if (connected) {
        const count = await syncService.getPendingCount();
        setPendingCount(count);
      }
    };
    checkConnection();

    // Écouter les changements de connexion
    const unsubscribe = NetInfo.addEventListener(state => {
      const connected = state.isConnected === true && state.isInternetReachable === true;
      setIsConnected(connected);
      
      if (connected) {
        syncService.getPendingCount().then(setPendingCount);
      }
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    // Synchronisation automatique quand la connexion revient
    if (isConnected && pendingCount > 0 && !isSyncing) {
      console.log('🌐 Connexion retrouvée, synchronisation automatique...');
      performSync();
    }
  }, [isConnected, pendingCount]);

  const performSync = async (showAlert: boolean = true): Promise<SyncResult> => {
    if (isSyncing) {
      console.log('Synchronisation déjà en cours');
      return { success: false, syncedTournees: 0, syncedPresences: 0, syncedPhotos: 0, errors: [] };
    }

    setIsSyncing(true);
    
    try {
      const result = await syncService.sync();
      const newCount = await syncService.getPendingCount();
      setPendingCount(newCount);
      
      if (showAlert && result.success && result.syncedPresences + result.syncedTournees > 0) {
        Alert.alert(
          'Synchronisation terminée',
          `${result.syncedPresences} présence(s) synchronisée(s)\n${result.syncedPhotos} photo(s) synchronisée(s)\n${result.syncedTournees} tournée(s) synchronisée(s)`,
          [{ text: 'OK' }]
        );
      } else if (showAlert && result.errors.length > 0) {
        Alert.alert(
          'Synchronisation partielle',
          `${result.errors.length} erreur(s) rencontrée(s)`,
          [{ text: 'OK' }]
        );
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
    sync: performSync
  };
};