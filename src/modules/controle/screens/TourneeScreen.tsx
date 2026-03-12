import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  Dimensions,
} from 'react-native';
import {
  Text,
  Button,
  Surface,
  ActivityIndicator,
  Card,
  Title,
  Paragraph,
  List,
  Chip,
} from 'react-native-paper';
import MapView, { Marker, Polyline } from 'react-native-maps';
import * as Location from 'expo-location';
import { useDispatch, useSelector } from 'react-redux';
import { AppDispatch, RootState } from '../../../store';
import { fetchTournees, startTournee, endTournee } from '../../../store/slices/tourneeSlice';
import * as Haptics from 'expo-haptics';
import QRCode from 'react-native-qrcode-svg';

interface Props {
  navigation: any;
}

export const TourneeScreen = ({ navigation }: Props) => {
  const [currentLocation, setCurrentLocation] = useState<any>(null);
  const [selectedTournee, setSelectedTournee] = useState<any>(null);
  const [showQR, setShowQR] = useState(false);
  
  const dispatch = useDispatch<AppDispatch>();
  const { tournees, isLoading } = useSelector((state: RootState) => state.tournees);
  const { user } = useSelector((state: RootState) => state.auth);

  useEffect(() => {
    dispatch(fetchTournees());
    startLocationTracking();
  }, []);

  const startLocationTracking = async () => {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status === 'granted') {
      Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.High,
          timeInterval: 5000,
          distanceInterval: 10,
        },
        (location) => {
          setCurrentLocation(location);
        }
      );
    }
  };

  const handleStartTournee = async (tournee: any) => {
    try {
      await dispatch(startTournee(tournee.id)).unwrap();
      setSelectedTournee({ ...tournee, statut: 'en_cours' });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (error) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    }
  };

  const handleEndTournee = async (tournee: any) => {
    try {
      await dispatch(endTournee({
        id: tournee.id,
        distanceParcourue: calculateTotalDistance(tournee)
      })).unwrap();
      setSelectedTournee(null);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (error) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    }
  };

  const calculateTotalDistance = (tournee: any): number => {
    // Si vous avez enregistré les positions pendant la tournée
    if (tournee.positions && tournee.positions.length > 1) {
      let total = 0;
      for (let i = 1; i < tournee.positions.length; i++) {
        total += calculateDistanceBetweenPoints(
          tournee.positions[i-1],
          tournee.positions[i]
        );
      }
      return total;
    }
    return 0;
  };
  
  const calculateDistanceBetweenPoints = (point1: any, point2: any): number => {
    // Formule de Haversine pour calculer la distance entre deux points GPS
    const R = 6371e3; // Rayon de la Terre en mètres
    const φ1 = point1.latitude * Math.PI / 180;
    const φ2 = point2.latitude * Math.PI / 180;
    const Δφ = (point2.latitude - point1.latitude) * Math.PI / 180;
    const Δλ = (point2.longitude - point1.longitude) * Math.PI / 180;
  
    const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
              Math.cos(φ1) * Math.cos(φ2) *
              Math.sin(Δλ/2) * Math.sin(Δλ/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  
    return R * c; // Distance en mètres
  };

  const handleScanQR = (site: any) => {
    setShowQR(true);
    // Navigation vers le scanner
    navigation.navigate('QRScanner', { site, tournee: selectedTournee });
  };

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {currentLocation && (
        <MapView
          style={styles.map}
          initialRegion={{
            latitude: currentLocation.coords.latitude,
            longitude: currentLocation.coords.longitude,
            latitudeDelta: 0.0922,
            longitudeDelta: 0.0421,
          }}
          showsUserLocation
          followsUserLocation
        >
          {selectedTournee?.itineraire?.sites_planifies?.map((site: any, index: number) => (
            <Marker
              key={index}
              coordinate={{
                latitude: site.latitude,
                longitude: site.longitude,
              }}
              title={site.nom}
              description={site.adresse}
              pinColor={site.visite ? 'green' : 'red'}
            />
          ))}
        </MapView>
      )}

      <ScrollView style={styles.tourneeList}>
        <Title style={styles.sectionTitle}>Mes tournées</Title>
        
        {tournees.map((tournee: any) => (
          <Card key={tournee.id} style={styles.tourneeCard}>
            <Card.Content>
              <View style={styles.cardHeader}>
                <Title>Tournée du {new Date(tournee.dateDebut).toLocaleDateString()}</Title>
                <Chip
                  icon={tournee.statut === 'terminee' ? 'check' : 'clock'}
                  mode="outlined"
                  style={[
                    styles.statusChip,
                    { backgroundColor: getStatusColor(tournee.statut) }
                  ]}
                >
                  {tournee.statut}
                </Chip>
              </View>
              
              <Paragraph>Contrôleur: {tournee.controleur.prenom} {tournee.controleur.nom}</Paragraph>
              <Paragraph>Début: {new Date(tournee.dateDebut).toLocaleTimeString()}</Paragraph>
              
              {tournee.statut === 'planifiee' && (
                <Button
                  mode="contained"
                  onPress={() => handleStartTournee(tournee)}
                  style={styles.actionButton}
                >
                  Démarrer la tournée
                </Button>
              )}
              
              {tournee.statut === 'en_cours' && (
                <>
                  <List.Accordion
                    title="Sites à visiter"
                    left={props => <List.Icon {...props} icon="map-marker" />}
                  >
                    {tournee.itineraire?.sites_planifies?.map((site: any, idx: number) => (
                      <List.Item
                        key={idx}
                        title={site.nom}
                        description={site.adresse}
                        right={props => (
                          <Button
                            mode="contained-tonal"
                            onPress={() => handleScanQR(site)}
                            compact
                          >
                            Scanner QR
                          </Button>
                        )}
                      />
                    ))}
                  </List.Accordion>
                  
                  <Button
                    mode="contained"
                    onPress={() => handleEndTournee(tournee)}
                    style={styles.actionButton}
                    buttonColor="green"
                  >
                    Terminer la tournée
                  </Button>
                </>
              )}
            </Card.Content>
          </Card>
        ))}
      </ScrollView>

      {showQR && (
        <View style={styles.qrOverlay}>
          <Surface style={styles.qrContainer}>
            <QRCode
              value={`presence-validation-${Date.now()}`}
              size={200}
            />
            <Text>Scannez ce QR code pour valider</Text>
            <Button onPress={() => setShowQR(false)}>Fermer</Button>
          </Surface>
        </View>
      )}
    </View>
  );
};

const getStatusColor = (statut: string) => {
  switch (statut) {
    case 'planifiee': return '#f39c12';
    case 'en_cours': return '#3498db';
    case 'terminee': return '#27ae60';
    case 'annulee': return '#e74c3c';
    default: return '#95a5a6';
  }
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  map: {
    height: Dimensions.get('window').height * 0.4,
  },
  tourneeList: {
    flex: 1,
    padding: 10,
  },
  sectionTitle: {
    marginBottom: 10,
    color: '#2c3e50',
  },
  tourneeCard: {
    marginBottom: 10,
    elevation: 4,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  statusChip: {
    height: 30,
  },
  actionButton: {
    marginTop: 10,
  },
  qrOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  qrContainer: {
    padding: 20,
    backgroundColor: 'white',
    borderRadius: 10,
    alignItems: 'center',
  },
});