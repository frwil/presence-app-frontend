// mobile/src/hooks/useLocation.ts
import { useState, useEffect, useRef } from 'react';
import * as Location from 'expo-location';
import { Alert, Platform, Linking } from 'react-native';

interface LocationData {
  latitude: number;
  longitude: number;
  accuracy?: number;
  altitude?: number;
  timestamp?: number;
}

export const useLocation = () => {
  const [location, setLocation] = useState<LocationData | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [permissionStatus, setPermissionStatus] = useState<string | null>(null);
  const [isTracking, setIsTracking] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  
  const watchSubscriptionRef = useRef<Location.LocationSubscription | null>(null);

  useEffect(() => {
    checkPermissions();
    
    // Nettoyage lors du démontage
    return () => {
      stopTracking();
    };
  }, []);

  const checkPermissions = async () => {
    try {
      const { status } = await Location.getForegroundPermissionsAsync();
      setPermissionStatus(status);
      console.log('📍 Statut permission:', status);
    } catch (error) {
      console.error('❌ Erreur vérification permissions:', error);
      setErrorMsg('Erreur lors de la vérification des permissions');
    }
  };

  const requestPermissions = async (): Promise<boolean> => {
    try {
      console.log('📱 Demande de permission...');
      const { status } = await Location.requestForegroundPermissionsAsync();
      setPermissionStatus(status);
      
      if (status !== 'granted') {
        setErrorMsg('Permission de localisation refusée');
        Alert.alert(
          'Permission requise',
          'L\'application a besoin de votre position pour valider votre présence sur site.',
          [
            { text: 'Annuler', style: 'cancel' },
            { 
              text: 'Ouvrir les réglages', 
              onPress: () => {
                if (Platform.OS === 'ios') {
                  Linking.openURL('app-settings:');
                } else {
                  // Pour Android, on ne peut pas ouvrir directement les settings
                  Alert.alert('Activez la localisation dans les paramètres');
                }
              }
            }
          ]
        );
        return false;
      }
      
      console.log('✅ Permission accordée');
      return true;
    } catch (error) {
      console.error('❌ Erreur demande permission:', error);
      setErrorMsg('Erreur lors de la demande de permission');
      return false;
    }
  };

  const getCurrentLocation = async (): Promise<LocationData | null> => {
    setIsLoading(true);
    setErrorMsg(null);
    
    try {
      console.log('📍 Obtention de la position...');
      
      // Vérifier les permissions
      if (permissionStatus !== 'granted') {
        const granted = await requestPermissions();
        if (!granted) {
          setIsLoading(false);
          return null;
        }
      }

      // Vérifier si le GPS est activé
      const isEnabled = await Location.hasServicesEnabledAsync();
      if (!isEnabled) {
        setErrorMsg('Le GPS est désactivé');
        Alert.alert(
          'GPS désactivé',
          'Veuillez activer le GPS pour utiliser cette fonctionnalité.',
          [{ text: 'OK' }]
        );
        setIsLoading(false);
        return null;
      }

      // Obtenir la position avec timeout
      const currentLocation = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
        timeInterval: 5000,
      });

      console.log('✅ Position obtenue:', currentLocation.coords);

      const locationData: LocationData = {
        latitude: currentLocation.coords.latitude,
        longitude: currentLocation.coords.longitude,
        accuracy: currentLocation.coords.accuracy || undefined,
        altitude: currentLocation.coords.altitude || undefined,
        timestamp: currentLocation.timestamp,
      };

      setLocation(locationData);
      setIsLoading(false);
      return locationData;
      
    } catch (error: any) {
      console.error('❌ Erreur getCurrentLocation:', error);
      
      // Gestion des erreurs spécifiques
      if (error.code === 'ERR_LOCATION_TIMEOUT') {
        setErrorMsg('Délai d\'attente dépassé. Vérifiez votre signal GPS.');
      } else if (error.code === 1) {
        setErrorMsg('Permission de localisation refusée');
      } else {
        setErrorMsg('Impossible d\'obtenir votre position');
      }
      
      setIsLoading(false);
      return null;
    }
  };

  const startTracking = async (callback?: (location: LocationData) => void) => {
    if (isTracking) {
      console.log('⚠️ Tracking déjà actif');
      return;
    }

    try {
      // Vérifier les permissions
      if (permissionStatus !== 'granted') {
        const granted = await requestPermissions();
        if (!granted) return;
      }

      console.log('📍 Démarrage du tracking...');
      setIsTracking(true);

      // Arrêter l'ancien tracking s'il existe
      if (watchSubscriptionRef.current) {
        await watchSubscriptionRef.current.remove();
      }

      // Démarrer le nouveau tracking
      watchSubscriptionRef.current = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.High,
          timeInterval: 10000, // 10 secondes
          distanceInterval: 10, // 10 mètres
        },
        (newLocation) => {
          const locationData: LocationData = {
            latitude: newLocation.coords.latitude,
            longitude: newLocation.coords.longitude,
            accuracy: newLocation.coords.accuracy || undefined,
            altitude: newLocation.coords.altitude || undefined,
            timestamp: newLocation.timestamp,
          };
          
          setLocation(locationData);
          if (callback) callback(locationData);
        }
      );

      console.log('✅ Tracking démarré');
      
    } catch (error) {
      console.error('❌ Erreur tracking:', error);
      setErrorMsg('Erreur lors du démarrage du tracking');
      setIsTracking(false);
    }
  };

  const stopTracking = async () => {
    if (watchSubscriptionRef.current) {
      await watchSubscriptionRef.current.remove();
      watchSubscriptionRef.current = null;
    }
    setIsTracking(false);
    console.log('⏹️ Tracking arrêté');
  };

  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
    const R = 6371e3; // Rayon de la Terre en mètres
    const φ1 = (lat1 * Math.PI) / 180;
    const φ2 = (lat2 * Math.PI) / 180;
    const Δφ = ((lat2 - lat1) * Math.PI) / 180;
    const Δλ = ((lon2 - lon1) * Math.PI) / 180;

    const a = Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
              Math.cos(φ1) * Math.cos(φ2) *
              Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return Math.round(R * c); // Distance en mètres arrondie
  };

  return {
    location,
    errorMsg,
    permissionStatus,
    isTracking,
    isLoading,
    requestPermissions,
    getCurrentLocation,
    startTracking,
    stopTracking,
    calculateDistance,
  };
};