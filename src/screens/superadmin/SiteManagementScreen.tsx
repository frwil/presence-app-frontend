// mobile/src/screens/superadmin/SiteManagementScreen.tsx
import * as Linking from "expo-linking";
import React, { useState, useEffect, useRef } from "react";
import { Platform } from "react-native";
import {
  View,
  StyleSheet,
  ScrollView,
  Alert,
  RefreshControl,
  TouchableOpacity,
} from "react-native";
import {
  Text,
  Card,
  Button,
  ActivityIndicator,
  Searchbar,
  Chip,
  FAB,
  Dialog,
  Portal,
  TextInput,
  Switch,
  List,
} from "react-native-paper";
import MaterialCommunityIcons from "react-native-vector-icons/MaterialCommunityIcons";
//import MapView, { Marker } from "react-native-maps";
import * as Location from "expo-location";
import {
  siteService,
  Site,
  SiteType,
  SiteFormData,
} from "../../services/siteService";
import { CustomMapView } from "@chauffleet/expo-custom-map"; // 👈 Nouvel import
import { GestureHandlerRootView } from "react-native-gesture-handler"; // 👈 Nécessaire pour les gestes
import { CustomHeader } from '../../components/CustomHeader';

export const SiteManagementScreen = ({ navigation }: any) => {
  const [sites, setSites] = useState<Site[]>([]);
  const [filteredSites, setFilteredSites] = useState<Site[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedSite, setSelectedSite] = useState<Site | null>(null);
  const [dialogVisible, setDialogVisible] = useState(false);
  const [dialogMode, setDialogMode] = useState<"create" | "edit">("create");
  const [showMap, setShowMap] = useState(false);
  const [currentLocation, setCurrentLocation] = useState<any>(null);

  const [formData, setFormData] = useState<SiteFormData>({
    nom: "",
    adresse: "",
    codePostal: "",
    ville: "",
    pays: "France",
    type: "entreprise",
    latitude: 48.8566,
    longitude: 2.3522,
    telephone: "",
    emailContact: "",
    actif: true,
    horaires: {
      lundi: "09:00-17:00",
      mardi: "09:00-17:00",
      mercredi: "09:00-17:00",
      jeudi: "09:00-17:00",
      vendredi: "09:00-17:00",
      samedi: "",
      dimanche: "",
    },
  });

  const siteTypes = [
    { value: "entreprise" as SiteType, label: "Entreprise" },
    { value: "chantier" as SiteType, label: "Chantier" },
    { value: "administration" as SiteType, label: "Administration" },
    { value: "commerce" as SiteType, label: "Commerce" },
  ];

  useEffect(() => {
    loadSites();
    getCurrentLocation();
  }, []);

  useEffect(() => {
    filterSites();
  }, [searchQuery, sites]);

  const getCurrentLocation = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === "granted") {
        const location = await Location.getCurrentPositionAsync({});
        setCurrentLocation(location);
        setFormData((prev) => ({
          ...prev,
          latitude: location.coords.latitude,
          longitude: location.coords.longitude,
        }));
      }
    } catch (error) {
      console.error("Erreur géolocalisation:", error);
    }
  };

  const loadSites = async () => {
    setLoading(true);
    try {
      console.log("📡 Chargement des sites...");
      const data = await siteService.getAll();
      console.log("✅ Sites chargés:", data.length);
      setSites(data);
    } catch (error: any) {
      console.error("❌ Erreur chargement sites:", error);
      Alert.alert(
        "Erreur",
        error.response?.data?.message || "Impossible de charger les sites"
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadSites();
  };

  const filterSites = () => {
    let filtered = [...sites];

    if (searchQuery) {
      filtered = filtered.filter(
        (s) =>
          s.nom.toLowerCase().includes(searchQuery.toLowerCase()) ||
          s.ville.toLowerCase().includes(searchQuery.toLowerCase()) ||
          s.adresse.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    setFilteredSites(filtered);
  };

  const handleCreateSite = () => {
    setDialogMode("create");
    setFormData({
      nom: "",
      adresse: "",
      codePostal: "",
      ville: "",
      pays: "France",
      type: "entreprise",
      latitude: currentLocation?.coords?.latitude || 48.8566,
      longitude: currentLocation?.coords?.longitude || 2.3522,
      telephone: "",
      emailContact: "",
      actif: true,
      horaires: {
        lundi: "09:00-17:00",
        mardi: "09:00-17:00",
        mercredi: "09:00-17:00",
        jeudi: "09:00-17:00",
        vendredi: "09:00-17:00",
        samedi: "",
        dimanche: "",
      },
    });
    setDialogVisible(true);
  };

  const handleEditSite = (site: Site) => {
    setDialogMode("edit");
    setFormData({
      nom: site.nom,
      adresse: site.adresse,
      codePostal: site.codePostal,
      ville: site.ville,
      pays: site.pays,
      type: site.type,
      latitude: site.latitude,
      longitude: site.longitude,
      telephone: site.telephone || "",
      emailContact: site.emailContact || "",
      actif: site.actif,
      horaires: {
        lundi: site.horaires?.lundi || "",
        mardi: site.horaires?.mardi || "",
        mercredi: site.horaires?.mercredi || "",
        jeudi: site.horaires?.jeudi || "",
        vendredi: site.horaires?.vendredi || "",
        samedi: site.horaires?.samedi || "",
        dimanche: site.horaires?.dimanche || "",
      },
    });
    setSelectedSite(site);
    setDialogVisible(true);
  };

  const handleDeleteSite = (site: Site) => {
    Alert.alert(
      "Confirmation",
      `Voulez-vous vraiment supprimer le site "${site.nom}" ?`,
      [
        { text: "Annuler", style: "cancel" },
        {
          text: "Supprimer",
          style: "destructive",
          onPress: async () => {
            try {
              await siteService.delete(site.id);
              setSites(sites.filter((s) => s.id !== site.id));
              Alert.alert("Succès", "Site supprimé");
            } catch (error: any) {
              Alert.alert(
                "Erreur",
                error.response?.data?.message || "Impossible de supprimer"
              );
            }
          },
        },
      ]
    );
  };

  const handleSaveSite = async () => {
    if (!formData.nom || !formData.adresse || !formData.ville) {
      Alert.alert("Erreur", "Veuillez remplir tous les champs obligatoires");
      return;
    }

    try {
      if (dialogMode === "create") {
        const newSite = await siteService.create(formData);
        setSites([newSite, ...sites]);
        Alert.alert("Succès", "Site créé");
      } else if (selectedSite) {
        // Détecter les changements
        const changedData: Partial<SiteFormData> = {};
        if (formData.nom !== selectedSite.nom) changedData.nom = formData.nom;
        if (formData.adresse !== selectedSite.adresse)
          changedData.adresse = formData.adresse;
        if (formData.codePostal !== selectedSite.codePostal)
          changedData.codePostal = formData.codePostal;
        if (formData.ville !== selectedSite.ville)
          changedData.ville = formData.ville;
        if (formData.pays !== selectedSite.pays)
          changedData.pays = formData.pays;
        if (formData.type !== selectedSite.type)
          changedData.type = formData.type;
        if (formData.latitude !== selectedSite.latitude)
          changedData.latitude = formData.latitude;
        if (formData.longitude !== selectedSite.longitude)
          changedData.longitude = formData.longitude;
        if (formData.telephone !== selectedSite.telephone)
          changedData.telephone = formData.telephone;
        if (formData.emailContact !== selectedSite.emailContact)
          changedData.emailContact = formData.emailContact;
        if (formData.actif !== selectedSite.actif)
          changedData.actif = formData.actif;

        // Vérifier les horaires
        if (
          JSON.stringify(formData.horaires) !==
          JSON.stringify(selectedSite.horaires)
        ) {
          changedData.horaires = formData.horaires;
        }

        if (Object.keys(changedData).length === 0) {
          Alert.alert("Info", "Aucune modification détectée");
          setDialogVisible(false);
          return;
        }

        console.log("📝 Données modifiées:", changedData);
        const updatedSite = await siteService.update(
          selectedSite.id,
          changedData
        );
        setSites(
          sites.map((s) => (s.id === selectedSite.id ? updatedSite : s))
        );
        Alert.alert("Succès", "Site modifié");
      }
      setDialogVisible(false);
    } catch (error: any) {
      console.error("❌ Erreur sauvegarde:", error.response?.data);
      Alert.alert(
        "Erreur",
        error.response?.data?.detail ||
          error.response?.data?.message ||
          "Une erreur est survenue"
      );
    }
  };

  const updateHoraires = (day: string, value: string) => {
    setFormData((prev) => ({
      ...prev,
      horaires: {
        ...prev.horaires,
        [day]: value,
      },
    }));
  };

  const getTypeColor = (type: SiteType) => {
    switch (type) {
      case "entreprise":
        return "#3498db";
      case "chantier":
        return "#f39c12";
      case "administration":
        return "#2c3e50";
      case "commerce":
        return "#27ae60";
      default:
        return "#95a5a6";
    }
  };

  const getTypeLabel = (type: SiteType) => {
    const found = siteTypes.find((t) => t.value === type);
    return found ? found.label : type;
  };

  if (loading && !refreshing) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#2c3e50" />
      </View>
    );
  }

  const openInGoogleMaps = (
    latitude: number,
    longitude: number,
    label: string
  ) => {
    const scheme = Platform.select({
      ios: "maps:0,0?q=",
      android: "geo:0,0?q=",
    });
    const latLng = `${latitude},${longitude}`;
    const url = Platform.select({
      ios: `${scheme}${label}@${latLng}`,
      android: `${scheme}${latLng}(${label})`,
    });

    if (url) {
      Linking.openURL(url).catch(() => {
        Alert.alert("Erreur", "Impossible d'ouvrir Google Maps");
      });
    }
  };

  // Alternative avec Google Maps web
  const openInGoogleMapsWeb = (latitude: number, longitude: number) => {
    const url = `https://www.google.com/maps/search/?api=1&query=${latitude},${longitude}`;
    Linking.openURL(url).catch(() => {
      Alert.alert("Erreur", "Impossible d'ouvrir Google Maps");
    });
  };

  const setCurrentLocationOnMap = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === "granted") {
        const location = await Location.getCurrentPositionAsync({});
        setFormData({
          ...formData,
          latitude: location.coords.latitude,
          longitude: location.coords.longitude,
        });
        setShowMap(true); // Ouvrir la carte avec la nouvelle position
      }
    } catch (error) {
      console.error("Erreur géolocalisation:", error);
    }
  };

  return (
    <View style={styles.container}>
      <CustomHeader navigation={navigation} title="Gestion des utilisateurs" showBack />
      <View style={styles.header}>
        <Text style={styles.title}>Gestion des sites</Text>
        <Text style={styles.subtitle}>{filteredSites.length} site(s)</Text>
      </View>

      <View style={styles.searchContainer}>
        <Searchbar
          placeholder="Rechercher un site..."
          onChangeText={setSearchQuery}
          value={searchQuery}
          style={styles.searchbar}
        />
      </View>

      <ScrollView
        style={styles.list}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {filteredSites.map((site) => (
          <Card key={site.id} style={styles.siteCard}>
            <Card.Content>
              <View style={styles.siteHeader}>
                <View style={styles.siteInfo}>
                  <Text style={styles.siteName}>{site.nom}</Text>
                  <Chip
                    style={[
                      styles.typeChip,
                      { backgroundColor: getTypeColor(site.type) },
                    ]}
                    textStyle={{ color: "white" }}
                  >
                    {getTypeLabel(site.type)}
                  </Chip>
                </View>
                <Chip
                  mode="outlined"
                  style={[
                    styles.statusChip,
                    { backgroundColor: site.actif ? "#27ae60" : "#e74c3c" },
                  ]}
                  textStyle={{ color: "white" }}
                >
                  {site.actif ? "Actif" : "Inactif"}
                </Chip>
              </View>

              <View style={styles.addressContainer}>
                <MaterialCommunityIcons
                  name="map-marker"
                  size={16}
                  color="#666"
                />
                <Text style={styles.address}>
                  {site.adresse}, {site.codePostal} {site.ville}
                </Text>
              </View>

              <View style={styles.contactContainer}>
                {site.telephone && (
                  <View style={styles.contactRow}>
                    <MaterialCommunityIcons
                      name="phone"
                      size={16}
                      color="#666"
                    />
                    <Text style={styles.contactText}>{site.telephone}</Text>
                  </View>
                )}
                {site.emailContact && (
                  <View style={styles.contactRow}>
                    <MaterialCommunityIcons
                      name="email"
                      size={16}
                      color="#666"
                    />
                    <Text style={styles.contactText}>{site.emailContact}</Text>
                  </View>
                )}
              </View>

              <View style={styles.coordinates}>
                <Text style={styles.coordText}>
                  Lat: {site.latitude.toFixed(6)} - Long:{" "}
                  {site.longitude.toFixed(6)}
                </Text>
                <Button
                  mode="text"
                  onPress={() =>
                    openInGoogleMaps(site.latitude, site.longitude, site.nom)
                  }
                  icon="google-maps"
                  style={styles.mapButtonSmall}
                  labelStyle={styles.mapButtonLabel}
                >
                  Voir sur Maps
                </Button>
              </View>

              <View style={styles.siteActions}>
                <Button
                  mode="contained-tonal"
                  onPress={() => handleEditSite(site)}
                  style={styles.actionButton}
                  icon="pencil"
                >
                  Modifier
                </Button>
                <Button
                  mode="contained-tonal"
                  onPress={() => handleDeleteSite(site)}
                  style={[styles.actionButton, styles.deleteButton]}
                  icon="delete"
                  textColor="#e74c3c"
                >
                  Supprimer
                </Button>
              </View>
            </Card.Content>
          </Card>
        ))}
      </ScrollView>

      <FAB
        icon="plus"
        style={styles.fab}
        onPress={handleCreateSite}
        color="white"
      />

      <Portal>
        <Dialog
          visible={dialogVisible}
          onDismiss={() => setDialogVisible(false)}
          style={styles.dialog}
        >
          <Dialog.Title>
            {dialogMode === "create" ? "Nouveau site" : "Modifier site"}
          </Dialog.Title>
          <Dialog.ScrollArea style={styles.dialogScroll}>
            <ScrollView>
              <TextInput
                label="Nom *"
                value={formData.nom}
                onChangeText={(text) => setFormData({ ...formData, nom: text })}
                mode="outlined"
                style={styles.dialogInput}
              />
              <TextInput
                label="Adresse *"
                value={formData.adresse}
                onChangeText={(text) =>
                  setFormData({ ...formData, adresse: text })
                }
                mode="outlined"
                style={styles.dialogInput}
              />
              <View style={styles.rowInputs}>
                <TextInput
                  label="Code postal"
                  value={formData.codePostal}
                  onChangeText={(text) =>
                    setFormData({ ...formData, codePostal: text })
                  }
                  mode="outlined"
                  style={[styles.dialogInput, styles.halfInput]}
                  keyboardType="numeric"
                />
                <TextInput
                  label="Ville *"
                  value={formData.ville}
                  onChangeText={(text) =>
                    setFormData({ ...formData, ville: text })
                  }
                  mode="outlined"
                  style={[styles.dialogInput, styles.halfInput]}
                />
              </View>
              <TextInput
                label="Pays"
                value={formData.pays}
                onChangeText={(text) =>
                  setFormData({ ...formData, pays: text })
                }
                mode="outlined"
                style={styles.dialogInput}
              />
              <Text style={styles.sectionTitle}>Type de site</Text>
              <View style={styles.typeButtons}>
                {siteTypes.map((type) => (
                  <Chip
                    key={type.value}
                    selected={formData.type === type.value}
                    onPress={() =>
                      setFormData({ ...formData, type: type.value as any })
                    }
                    style={styles.typeChip}
                    selectedColor="#2c3e50"
                  >
                    {type.label}
                  </Chip>
                ))}
              </View>
              <Text style={styles.sectionTitle}>Coordonnées GPS</Text>
              <View style={styles.rowInputs}>
                <TextInput
                  label="Latitude"
                  value={formData.latitude.toString()}
                  onChangeText={(text) =>
                    setFormData({
                      ...formData,
                      latitude: parseFloat(text) || 0,
                    })
                  }
                  mode="outlined"
                  style={[styles.dialogInput, styles.halfInput]}
                  keyboardType="numeric"
                />
                <TextInput
                  label="Longitude"
                  value={formData.longitude.toString()}
                  onChangeText={(text) =>
                    setFormData({
                      ...formData,
                      longitude: parseFloat(text) || 0,
                    })
                  }
                  mode="outlined"
                  style={[styles.dialogInput, styles.halfInput]}
                  keyboardType="numeric"
                />
              </View>
              <Button
                mode="outlined"
                onPress={() => setShowMap(!showMap)}
                icon="map"
                style={styles.mapButton}
              >
                {showMap ? "Cacher la carte" : "Sélectionner sur la carte"}
              </Button>
              <Button
                mode="outlined"
                onPress={setCurrentLocationOnMap}
                icon="crosshairs-gps"
                style={styles.mapButton}
              >
                Utiliser ma position
              </Button>

              {showMap && (
                <GestureHandlerRootView style={styles.mapContainer}>
                  <CustomMapView
                    style={styles.map}
                    initialRegion={{
                      latitude: formData.latitude,
                      longitude: formData.longitude,
                      latitudeDelta: 0.01,
                      longitudeDelta: 0.01,
                    }}
                    tileUrlTemplate="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
                    onRegionChangeComplete={(region) => {
                      setFormData({
                        ...formData,
                        latitude: region.latitude,
                        longitude: region.longitude,
                      });
                    }}
                  >
                    {/* Marqueur personnalisé */}
                    <View style={styles.markerContainer}>
                      <View style={styles.marker} />
                    </View>
                  </CustomMapView>
                </GestureHandlerRootView>
              )}
              <Text style={styles.sectionTitle}>Contact</Text>
              <TextInput
                label="Téléphone"
                value={formData.telephone}
                onChangeText={(text) =>
                  setFormData({ ...formData, telephone: text })
                }
                mode="outlined"
                style={styles.dialogInput}
                keyboardType="phone-pad"
              />
              <TextInput
                label="Email"
                value={formData.emailContact}
                onChangeText={(text) =>
                  setFormData({ ...formData, emailContact: text })
                }
                mode="outlined"
                style={styles.dialogInput}
                keyboardType="email-address"
                autoCapitalize="none"
              />
              <Text style={styles.sectionTitle}>Horaires d'ouverture</Text>
              {Object.entries(formData.horaires).map(([day, hours]) => (
                <TextInput
                  key={day}
                  label={day.charAt(0).toUpperCase() + day.slice(1)}
                  value={hours}
                  onChangeText={(text) => updateHoraires(day, text)}
                  mode="outlined"
                  style={styles.dialogInput}
                  placeholder="HH:MM-HH:MM (ex: 09:00-17:00)"
                />
              ))}
              <View style={styles.switchContainer}>
                <Text>Site actif</Text>
                <Switch
                  value={formData.actif}
                  onValueChange={(value) =>
                    setFormData({ ...formData, actif: value })
                  }
                  color="#2c3e50"
                />
              </View>
            </ScrollView>
          </Dialog.ScrollArea>
          <Dialog.Actions>
            <Button onPress={() => setDialogVisible(false)}>Annuler</Button>
            <Button onPress={handleSaveSite}>Enregistrer</Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f5f5f5",
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  header: {
    padding: 20,
    backgroundColor: "white",
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#2c3e50",
  },
  subtitle: {
    fontSize: 14,
    color: "#666",
    marginTop: 4,
  },
  searchContainer: {
    padding: 16,
    backgroundColor: "white",
  },
  searchbar: {
    elevation: 2,
    borderRadius: 10,
  },
  list: {
    flex: 1,
    padding: 16,
  },
  siteCard: {
    marginBottom: 16,
    borderRadius: 12,
    elevation: 2,
  },
  siteHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  siteInfo: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
  },
  siteName: {
    fontSize: 18,
    fontWeight: "bold",
    marginRight: 8,
  },
  typeChip: {
    height: 28,
    marginRight: 8,
    marginBottom: 8,
  },
  statusChip: {
    height: 30,
    borderRadius: 8,
  },
  addressContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  address: {
    marginLeft: 8,
    fontSize: 14,
    color: "#666",
    flex: 1,
  },
  contactContainer: {
    marginBottom: 8,
  },
  contactRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 4,
  },
  contactText: {
    marginLeft: 8,
    fontSize: 14,
    color: "#666",
  },
  siteActions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    borderTopWidth: 1,
    borderTopColor: "#eee",
    paddingTop: 12,
  },
  actionButton: {
    marginLeft: 8,
  },
  deleteButton: {
    borderColor: "#e74c3c",
  },
  fab: {
    position: "absolute",
    right: 16,
    bottom: 16,
    backgroundColor: "#2c3e50",
  },
  dialog: {
    maxHeight: "80%",
  },
  dialogScroll: {
    paddingHorizontal: 0,
  },
  dialogInput: {
    marginBottom: 12,
    marginHorizontal: 24,
  },
  rowInputs: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginHorizontal: 24,
  },
  halfInput: {
    width: "48%",
    marginHorizontal: 0,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "bold",
    marginTop: 8,
    marginBottom: 8,
    marginHorizontal: 24,
  },
  typeButtons: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginHorizontal: 24,
    marginBottom: 12,
  },
  mapButton: {
    marginHorizontal: 24,
    marginBottom: 12,
  },
  switchContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginHorizontal: 24,
    marginVertical: 12,
  },
  coordinatesContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 4,
    marginBottom: 12,
  },
  coordinates: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  coordText: {
    marginLeft: 8,
    fontSize: 12,
    color: "#666",
  },
  mapButtonSmall: {
    marginLeft: 8,
    paddingHorizontal: 8,
  },
  mapButtonLabel: {
    fontSize: 12,
    marginHorizontal: 4,
  },
  mapContainer: {
    height: 300,
    marginHorizontal: 24,
    marginBottom: 12,
    borderRadius: 8,
    overflow: "hidden",
  },
  map: {
    flex: 1,
  },
  markerContainer: {
    position: "absolute",
    top: "50%",
    left: "50%",
    marginLeft: -12,
    marginTop: -24,
    alignItems: "center",
    justifyContent: "center",
  },
  marker: {
    width: 24,
    height: 24,
    backgroundColor: "#e74c3c",
    borderRadius: 12,
    borderWidth: 2,
    borderColor: "white",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 5,
  },
});
