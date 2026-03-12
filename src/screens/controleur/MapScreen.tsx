// mobile/src/screens/controleur/MapScreen.tsx
import React, { useState, useEffect, useRef } from "react";
import {
  View,
  StyleSheet,
  Dimensions,
  TouchableOpacity,
  Alert,
  Platform,
  Linking,
  ScrollView,
} from "react-native";
import MapView, { Marker, Callout, Region, PROVIDER_GOOGLE } from "react-native-maps";
import {
  Text,
  FAB,
  Card,
  ActivityIndicator,
  Chip,
  Button,
  IconButton,
} from "react-native-paper";
import { useLocation } from "../../hooks/useLocation";
import { CameraView, useCameraPermissions } from 'expo-camera';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useFocusEffect } from "@react-navigation/native";
import * as Haptics from 'expo-haptics';
import * as Location from 'expo-location';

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
  const tourneeIdFromRoute = route?.params?.tourneeId;
  
  const [sites, setSites] = useState<MapSite[]>([]);
  const [selectedSite, setSelectedSite] = useState<MapSite | null>(null);
  const [loading, setLoading] = useState(true);
  const [showQRScanner, setShowQRScanner] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [mapReady, setMapReady] = useState(false);
  const [region, setRegion] = useState<Region>({
    latitude: 48.8566,
    longitude: 2.3522,
    latitudeDelta: 0.0922,
    longitudeDelta: 0.0421,
  });

  const mapRef = useRef<MapView>(null);
  const { location, getCurrentLocation, calculateDistance } = useLocation();
  const [cameraPermission, requestCameraPermission] = useCameraPermissions();

  useEffect(() => {
    loadSites();
  }, []);

  useFocusEffect(
    React.useCallback(() => {
      getCurrentLocation();
      loadSites();
    }, [tourneeIdFromRoute])
  );

  const loadSites = async () => {
    setLoading(true);
    try {
      // Données de test avec des sites parisiens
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
    } catch (error) {
      console.error("❌ Erreur chargement sites:", error);
      Alert.alert('Erreur', 'Impossible de charger les sites');
    } finally {
      setLoading(false);
    }
  };

  // Mettre à jour la région quand la position change
  useEffect(() => {
    if (location) {
      mapRef.current?.animateToRegion({
        latitude: location.latitude,
        longitude: location.longitude,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
      });
    }
  }, [location]);

  const handleSitePress = (site: MapSite) => {
    setSelectedSite(site);
    mapRef.current?.animateToRegion({
      latitude: site.latitude,
      longitude: site.longitude,
      latitudeDelta: 0.01,
      longitudeDelta: 0.01,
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

    if (tourneeIdFromRoute) {
      navigation.navigate("ValidateSite", {
        tourneeId: tourneeIdFromRoute,
        siteId: site.id,
        siteNom: site.nom,
        siteAdresse: site.adresse,
        siteLatitude: site.latitude,
        siteLongitude: site.longitude,
        ordre: site.ordre,
      });
    } else {
      navigation.navigate("ValidatePresence", {
        siteId: site.id,
        siteNom: site.nom,
      });
    }
  };

  const handleGetDirections = (site: MapSite) => {
    if (!location) {
      Alert.alert("Erreur", "Position non disponible");
      return;
    }
    
    const url = Platform.select({
      ios: `maps://?daddr=${site.latitude},${site.longitude}`,
      android: `google.navigation:q=${site.latitude},${site.longitude}`,
    });
    
    if (url) {
      Linking.openURL(url).catch(() => {
        Alert.alert("Erreur", "Impossible d'ouvrir l'application de cartes");
      });
    }
  };

  const getMarkerColor = (site: MapSite) => {
    if (site.visite) return '#27ae60';
    if (tourneeIdFromRoute) return '#f39c12';
    return '#3498db';
  };

  const centerOnUser = async () => {
    await getCurrentLocation();
    if (location) {
      mapRef.current?.animateToRegion({
        latitude: location.latitude,
        longitude: location.longitude,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
      });
    }
  };

  const fitAllMarkers = () => {
    if (sites.length === 0) return;
    
    mapRef.current?.fitToCoordinates(
      sites.map(site => ({
        latitude: site.latitude,
        longitude: site.longitude,
      })),
      {
        edgePadding: { top: 100, right: 50, bottom: 300, left: 50 },
        animated: true,
      }
    );
  };

  const onMapReady = () => {
    console.log('🗺️ Carte prête');
    setMapReady(true);
    setTimeout(() => {
      fitAllMarkers();
    }, 500);
  };

  const getNextSite = () => {
    if (!tourneeIdFromRoute) return null;
    return sites.filter(s => !s.visite)[0];
  };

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
      <MapView
        ref={mapRef}
        //provider={PROVIDER_GOOGLE} // ou retirez pour utiliser le provider par défaut
        style={styles.map}
        initialRegion={{
          latitude: location?.latitude || 48.8566,
          longitude: location?.longitude || 2.3522,
          latitudeDelta: 0.0922,
          longitudeDelta: 0.0421,
        }}
        onMapReady={onMapReady}
        showsUserLocation
        showsMyLocationButton
        showsCompass
        showsScale
        loadingEnabled
        loadingIndicatorColor="#2c3e50"
        loadingBackgroundColor="#f5f5f5"
      >
        {sites.map((site) => (
          <Marker
            key={site.id}
            coordinate={{
              latitude: site.latitude,
              longitude: site.longitude,
            }}
            onPress={() => handleSitePress(site)}
            pinColor={getMarkerColor(site)}
          >
            <Callout tooltip>
              <View style={styles.callout}>
                <Text style={styles.calloutTitle}>{site.nom}</Text>
                <Text style={styles.calloutAddress}>{site.adresse}</Text>
                {site.heurePrevue && (
                  <Text style={styles.calloutTime}>
                    Prévu: {site.heurePrevue}
                  </Text>
                )}
                <View style={styles.calloutActions}>
                  <Button
                    mode="contained"
                    onPress={() => handleValidatePresence(site)}
                    style={styles.calloutButton}
                    compact
                  >
                    Valider
                  </Button>
                  <Button
                    mode="outlined"
                    onPress={() => handleGetDirections(site)}
                    style={styles.calloutButton}
                    compact
                  >
                    Itinéraire
                  </Button>
                </View>
              </View>
            </Callout>
          </Marker>
        ))}
      </MapView>

      {/* Contrôles de carte */}
      <View style={styles.controlsContainer}>
        <IconButton
          icon="crosshairs-gps"
          mode="contained"
          onPress={centerOnUser}
          style={styles.controlButton}
          size={24}
        />
        <IconButton
          icon="fit-to-screen"
          mode="contained"
          onPress={fitAllMarkers}
          style={styles.controlButton}
          size={24}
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
              >
                {selectedSite.visite ? "Déjà validé" : "Valider"}
              </Button>
              <Button
                mode="outlined"
                onPress={() => handleGetDirections(selectedSite)}
                style={[styles.actionButton, styles.directionsActionButton]}
                icon="directions"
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
            <Button mode="contained" onPress={getCurrentLocation} style={styles.locationButton}>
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
  },
  map: {
    width: Dimensions.get("window").width,
    height: Dimensions.get("window").height,
  },
  callout: {
    backgroundColor: 'white',
    borderRadius: 8,
    padding: 12,
    minWidth: 200,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  calloutTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: '#2c3e50',
    marginBottom: 4,
  },
  calloutAddress: {
    fontSize: 12,
    color: "#666",
    marginBottom: 4,
  },
  calloutTime: {
    fontSize: 11,
    color: "#999",
    marginBottom: 8,
  },
  calloutActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  calloutButton: {
    flex: 1,
  },
  controlsContainer: {
    position: 'absolute',
    right: 16,
    top: 100,
    backgroundColor: 'rgba(255,255,255,0.9)',
    borderRadius: 30,
    padding: 8,
    elevation: 5,
  },
  controlButton: {
    margin: 4,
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