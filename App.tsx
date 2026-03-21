import React, { useEffect, useState } from 'react';
import { Provider as PaperProvider } from 'react-native-paper';
import { Provider as StoreProvider } from 'react-redux';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { View, ActivityIndicator, Text, Alert, Button } from 'react-native';
import { store } from './src/store';
import { AppNavigator } from './src/navigation/AppNavigator';
import { lightTheme } from './src/constants/theme';
import { localDB } from './src/services/LocalDatabase';
import { syncService } from './src/services/SyncService';

export default function App() {
  const [isInitializing, setIsInitializing] = useState(true);
  const [initError, setInitError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    initializeApp();
  }, [retryCount]);

  const initializeApp = async () => {
    setIsInitializing(true);
    setInitError(null);
    
    try {
      console.log('🚀 Démarrage de l\'application...');
      
      // 1. Initialiser la base de données locale
      await localDB.init();
      console.log('✅ Base de données locale initialisée');
      
      // 2. Synchronisation en arrière-plan
      const isConnected = await syncService.isConnected();
      
      if (isConnected) {
        const pendingCount = await syncService.getPendingCount();
        if (pendingCount > 0) {
          console.log(`📤 ${pendingCount} élément(s) en attente de synchronisation`);
          // Ne pas attendre la synchronisation, la faire en arrière-plan
          syncService.sync().then(result => {
            if (result.success) {
              console.log(`✅ Synchronisation arrière-plan: ${result.syncedPresences} présence(s)`);
            }
          }).catch(error => {
            console.error('Erreur synchronisation arrière-plan:', error);
          });
        }
      }
      
    } catch (error) {
      console.error('❌ Erreur lors de l\'initialisation:', error);
      setInitError(error instanceof Error ? error.message : 'Erreur d\'initialisation');
    } finally {
      setIsInitializing(false);
    }
  };

  const handleRetry = () => {
    setRetryCount(prev => prev + 1);
  };

  if (isInitializing) {
    return (
      <View style={{
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#f5f5f5',
      }}>
        <ActivityIndicator size="large" color="#2c3e50" />
        <Text style={{
          marginTop: 20,
          fontSize: 14,
          color: '#666',
        }}>
          Chargement...
        </Text>
      </View>
    );
  }

  if (initError) {
    return (
      <View style={{
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#f5f5f5',
        padding: 20,
      }}>
        <Text style={{
          fontSize: 18,
          fontWeight: 'bold',
          color: '#e74c3c',
          marginBottom: 10,
        }}>
          Erreur d'initialisation
        </Text>
        <Text style={{
          fontSize: 14,
          color: '#666',
          textAlign: 'center',
          marginBottom: 20,
        }}>
          {initError}
        </Text>
        <Button
          title="Réessayer"
          onPress={handleRetry}
          color="#2c3e50"
        />
      </View>
    );
  }

  return (
    <StoreProvider store={store}>
      <PaperProvider theme={lightTheme}>
        <SafeAreaProvider>
          <StatusBar style="auto" />
          <AppNavigator />
        </SafeAreaProvider>
      </PaperProvider>
    </StoreProvider>
  );
}