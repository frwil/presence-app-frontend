// mobile/src/screens/controleur/MapScreen.tsx
import React, { useState, useEffect } from "react";
import {
  View,
  StyleSheet,
  Dimensions,
  TouchableOpacity,
  Alert,
  Platform,
  Linking,
} from "react-native";
import {
  Text,
  FAB,
  Card,
  ActivityIndicator,
  Button,
  IconButton,
} from "react-native-paper";
import { useLocation } from "../../hooks/useLocation";
import { CameraView, useCameraPermissions } from 'expo-camera';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useFocusEffect } from "@react-navigation/native";
import * as Haptics from 'expo-haptics';

// ✅ Import correct du composant
import { CustomMapView } from '@chauffleet/expo-custom-map';

const { width, height } = Dimensions.get('window');

interface MapSite {
  id: number;
  nom: string;
  adresse: string;
  latitude: number;
  longitude: number;
  visite: boolean;
  heurePrevue?: string;
  heureReelle?: string;
  ordre?: number;
  type?: string;
  tourneeId?: number;
}

export const MapScreen = ({ navigation, route }: any) => {
  const [sites, setSites] = useState<MapSite[]>([]);
  const [selectedSite, setSelectedSite] = useState<MapSite | null>(null);
  const [loading, setLoading] = useState(true);
  const [showQRScanner, setShowQRScanner] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [region, setRegion] = useState({
    longitude: 2.3522,
    latitude: 48.8566,
    zoom: 12,
  });

  const { location, getCurrentLocation, calculateDistance } = useLocation();
  const [cameraPermission, requestCameraPermission] = useCameraPermissions();

  useEffect(() => {
    setSites([
      {
        id: 1,
        nom: "Tour Eiffel",
        adresse: "Champ de Mars, Paris",
        latitude: 48.8584,
        longitude: 2.2945,
        visite: false,
        type: "test",
      },
      {
        id: 2,
        nom: "Louvre",
        adresse: "Rue de Rivoli, Paris",
        latitude: 48.8606,
        longitude: 2.3376,
        visite: false,
        type: "test",
      },
      {
        id: 3,
        nom: "Notre-Dame",
        adresse: "Parvis Notre-Dame, Paris",
        latitude: 48.8530,
        longitude: 2.3499,
        visite: false,
        type: "test",
      }
    ]);
    setLoading(false);
  }, []);

  useFocusEffect(
    React.useCallback(() => {
      getCurrentLocation();
    }, [])
  );

  useEffect(() => {
    if (location) {
      setRegion({
        longitude: location.longitude,
        latitude: location.latitude,
        zoom: 14,
      });
    }
  }, [location]);

  const handleSitePress = (site: MapSite) => {
    setSelectedSite(site);
    setRegion({
      longitude: site.longitude,
      latitude: site.latitude,
      zoom: 15,
    });
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const handleValidatePresence = async (site: MapSite) => {
    if (!location) {
      Alert.alert("Erreur", "Impossible d'obtenir votre position");
      return;
    }

    const distance = calculateDistance(
      location.latitude,
      location.longitude,
      site.latitude,
      site.longitude
    );

    if (distance > 50) {
      Alert.alert(
        "Position incorrecte",
        `Vous devez être à proximité du site. Distance: ${Math.round(distance)}m`,
        [{ text: "OK" }]
      );
      return;
    }

    navigation.navigate("ValidatePresence", {
      siteId: site.id,
      siteNom: site.nom,
    });
  };

  const handleGetDirections = (site: MapSite) => {
    if (!location) {
      Alert.alert("Erreur", "Position non disponible");
      return;
    }
    
    const url = Platform.select({
      ios: `maps://?daddr=${site.latitude},${site.longitude}`,
      android: `geo:0,0?q=${site.latitude},${site.longitude}(${encodeURIComponent(site.nom)})`,
    });
    
    if (url) {
      Linking.openURL(url).catch(() => {
        Alert.alert("Erreur", "Impossible d'ouvrir l'application de cartes");
      });
    }
  };

  const getMarkerColor = (site: MapSite) => {
    if (site.visite) return '#27ae60';
    return '#3498db';
  };

  const centerOnUser = async () => {
    await getCurrentLocation();
    if (location) {
      setRegion({
        longitude: location.longitude,
        latitude: location.latitude,
        zoom: 15,
      });
    }
  };

  const mapMarkers = sites.map(site => ({
    coordinate: [site.longitude, site.latitude] as [number, number],
    title: site.nom,
    description: site.adresse,
    // ✅ Utiliser des fonctions régulières, pas des worklets
    onPress: () => handleSitePress(site),
    children: (
      <View style={[styles.marker, { backgroundColor: getMarkerColor(site) }]}>
        {site.ordre ? (
          <Text style={styles.markerOrderText}>{site.ordre}</Text>
        ) : (
          <MaterialCommunityIcons
            name={site.visite ? "check-circle" : "map-marker"}
            size={20}
            color="white"
          />
        )}
      </View>
    ),
  }));

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#2c3e50" />
      </View>
    );
  }

  if (showQRScanner) {
    return (
      <View style={styles.container}>
        <CameraView
          onBarcodeScanned={({ data }) => {
            if (!scanning) return;
            setScanning(false);
            Alert.alert("QR Code scanné", data);
            setShowQRScanner(false);
          }}
          style={StyleSheet.absoluteFillObject}
          barcodeScannerSettings={{
            barcodeTypes: ['qr'],
          }}
        />
        <TouchableOpacity
          style={styles.closeScanner}
          onPress={() => {
            setShowQRScanner(false);
            setScanning(false);
          }}
        >
          <MaterialCommunityIcons name="close" size={30} color="white" />
        </TouchableOpacity>
        <View style={styles.scannerOverlay}>
          <View style={styles.scannerFrame} />
          <Text style={styles.scannerText}>
            Scannez le QR code du site
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* ✅ Carte avec dimensions fixes et callbacks simplifiés */}
      <View style={{ width: width, height: height }}>
        <CustomMapView
          style={{ width: width, height: height }}
          center={[region.longitude, region.latitude]}
          zoom={region.zoom}
          tileUrlTemplate="https://tile.openstreetmap.de/{z}/{x}/{y}.png"
          markers={mapMarkers}
          onRegionChange={(newRegion) => {
            // ✅ Fonction simple sans worklet
            console.log('Région changée:', newRegion);
          }}
          onMapPress={(coordinate) => {
            // ✅ Fonction simple sans worklet
            console.log('Carte pressée:', coordinate);
            setSelectedSite(null);
          }}
          showUserLocation={true}
          minZoom={1}
          maxZoom={18}
        />
      </View>

      {/* Contrôles de carte */}
      <View style={styles.controlsContainer}>
        <IconButton
          icon="crosshairs"
          mode="contained"
          onPress={centerOnUser}
          style={styles.controlButton}
          size={24}
          iconColor="white"
        />
      </View>

      {/* Carte du site sélectionné */}
      {selectedSite && (
        <Card style={styles.selectedSiteCard}>
          <Card.Content>
            <View style={styles.selectedSiteHeader}>
              <View style={styles.selectedSiteInfo}>
                <View style={[styles.selectedSiteBadge, { backgroundColor: getMarkerColor(selectedSite) }]}>
                  <Text style={styles.selectedSiteBadgeText}>
                    {selectedSite.ordre || '•'}
                  </Text>
                </View>
                <View style={styles.selectedSiteDetails}>
                  <Text style={styles.selectedSiteName}>{selectedSite.nom}</Text>
                  <Text style={styles.selectedSiteAddress} numberOfLines={1}>
                    {selectedSite.adresse}
                  </Text>
                </View>
              </View>
              <IconButton
                icon="close"
                size={20}
                onPress={() => setSelectedSite(null)}
              />
            </View>

            {location && (
              <View style={styles.distanceContainer}>
                <MaterialCommunityIcons name="map-marker-distance" size={16} color="#666" />
                <Text style={styles.distanceText}>
                  Distance: {Math.round(calculateDistance(
                    location.latitude,
                    location.longitude,
                    selectedSite.latitude,
                    selectedSite.longitude
                  ))}m
                </Text>
              </View>
            )}

            <View style={styles.selectedSiteActions}>
              <Button
                mode="contained"
                onPress={() => handleValidatePresence(selectedSite)}
                style={[styles.actionButton, styles.validateButton]}
                icon="qrcode-scan"
                disabled={selectedSite.visite}
                textColor="#ffffff"
              >
                {selectedSite.visite ? "Déjà validé" : "Valider"}
              </Button>
              <Button
                mode="outlined"
                onPress={() => handleGetDirections(selectedSite)}
                style={[styles.actionButton, styles.directionsActionButton]}
                icon="directions"
                textColor="#2c3e50"
              >
                Itinéraire
              </Button>
            </View>
          </Card.Content>
        </Card>
      )}

      {/* Indicateur de position */}
      {!location && (
        <Card style={styles.locationCard}>
          <Card.Content>
            <Text style={styles.locationText}>Position non disponible</Text>
            <Button 
              mode="contained" 
              onPress={getCurrentLocation} 
              style={styles.locationButton}
              textColor="#ffffff"
            >
              Obtenir ma position
            </Button>
          </Card.Content>
        </Card>
      )}

      {/* FABs */}
      <FAB
        icon="qrcode-scan"
        style={[styles.fab, styles.fabQR]}
        onPress={async () => {
          if (!cameraPermission?.granted) {
            const permission = await requestCameraPermission();
            if (!permission.granted) {
              Alert.alert("Erreur", "Permission caméra requise");
              return;
            }
          }
          setShowQRScanner(true);
          setScanning(true);
        }}
        color="white"
      />

      <FAB
        icon="format-list-bulleted"
        style={[styles.fab, styles.fabList]}
        onPress={() => navigation.navigate("TourneeList")}
        color="white"
        small
      />
      <FAB
        icon="account"
        style={[styles.fab, styles.fabList1]}
        onPress={() => navigation.navigate("Profile")}
        color="white"
        small
      />
    </View>
  );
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
    width:500
  },
  marker: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: "white",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  markerOrderText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 16,
  },
  controlsContainer: {
    position: 'absolute',
    right: 16,
    top: 100,
    backgroundColor: 'rgba(0,0,0,0.7)',
    borderRadius: 40,
    padding: 4,
    elevation: 5,
    zIndex: 10,
  },
  controlButton: {
    margin: 0,
    backgroundColor: '#2c3e50',
  },
  selectedSiteCard: {
    position: "absolute",
    bottom: 80,
    left: 16,
    right: 16,
    borderRadius: 12,
    elevation: 4,
    zIndex: 20,
    backgroundColor: 'white',
  },
  selectedSiteHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  selectedSiteInfo: {
    flexDirection: 'row',
    flex: 1,
    marginRight: 8,
  },
  selectedSiteBadge: {
    width: 30,
    height: 30,
    borderRadius: 15,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  selectedSiteBadgeText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 14,
  },
  selectedSiteDetails: {
    flex: 1,
  },
  selectedSiteName: {
    fontSize: 16,
    fontWeight: '500',
    color: '#2c3e50',
  },
  selectedSiteAddress: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  distanceContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    padding: 8,
    backgroundColor: '#f5f5f5',
    borderRadius: 8,
  },
  distanceText: {
    marginLeft: 8,
    fontSize: 14,
    color: '#666',
  },
  selectedSiteActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  actionButton: {
    flex: 1,
    marginHorizontal: 4,
  },
  validateButton: {
    backgroundColor: "#2c3e50",
  },
  directionsActionButton: {
    borderColor: '#2c3e50',
  },
  locationCard: {
    position: 'absolute',
    bottom: 80,
    left: 16,
    right: 16,
    borderRadius: 12,
    elevation: 4,
    padding: 8,
    zIndex: 20,
    backgroundColor: 'white',
  },
  locationText: {
    textAlign: 'center',
    marginBottom: 8,
    color: '#666',
  },
  locationButton: {
    backgroundColor: '#2c3e50',
  },
  fab: {
    position: "absolute",
    backgroundColor: "#2c3e50",
    zIndex: 30,
  },
  fabQR: {
    right: 16,
    bottom: 16,
  },
  fabList: {
    right: 16,
    bottom: 80,
    backgroundColor: "#3498db",
  },
  fabList1: {
    right: 16,
    bottom: 145,
    backgroundColor: "#3498db",
  },
  closeScanner: {
    position: "absolute",
    top: 40,
    right: 20,
    zIndex: 10,
    backgroundColor: "rgba(0,0,0,0.6)",
    borderRadius: 20,
    padding: 8,
  },
  scannerOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: "center",
    alignItems: "center",
  },
  scannerFrame: {
    width: 250,
    height: 250,
    borderWidth: 2,
    borderColor: "#fff",
    backgroundColor: "transparent",
    borderRadius: 12,
  },
  scannerText: {
    color: "white",
    fontSize: 16,
    marginTop: 20,
    backgroundColor: "rgba(0,0,0,0.6)",
    padding: 10,
    borderRadius: 8,
  },
});

export default MapScreen;