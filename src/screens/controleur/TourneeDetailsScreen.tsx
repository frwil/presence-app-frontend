// mobile/src/screens/controleur/TourneeDetailsScreen.tsx
import React, { useState, useEffect } from "react";
import {
  View,
  StyleSheet,
  ScrollView,
  Alert,
  TouchableOpacity,
  RefreshControl,
} from "react-native";
import {
  Text,
  Card,
  Button,
  ActivityIndicator,
  Chip,
  List,
  Divider,
  IconButton,
  Menu,
} from "react-native-paper";
import MaterialCommunityIcons from "react-native-vector-icons/MaterialCommunityIcons";
import { useFocusEffect } from "@react-navigation/native";
import {
  tourneeService,
  TourneeDetails,
  OrdreVisiteItem,
} from "../../services/tourneeService";
import { useLocation } from "../../hooks/useLocation";
import { useAuth } from "../../hooks/useAuth";
import * as Haptics from "expo-haptics";

export const TourneeDetailsScreen = ({ route, navigation }: any) => {
  const tourneeId = route?.params?.tourneeId;
  const { user } = useAuth();

  const [tournee, setTournee] = useState<TourneeDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [menuVisible, setMenuVisible] = useState(false);
  const { location, getCurrentLocation } = useLocation();

  useEffect(() => {
    if (!tourneeId) {
      Alert.alert("Erreur", "ID de tournée manquant");
      navigation.goBack();
      return;
    }

    loadTourneeDetails();
  }, []);

  useFocusEffect(
    React.useCallback(() => {
      if (tourneeId) {
        loadTourneeDetails();
      }
    }, [])
  );

  const loadTourneeDetails = async () => {
    if (!tourneeId) return;

    setLoading(true);
    try {
      const data = await tourneeService.getTourneeById(tourneeId);
      setTournee(data);
    } catch (error) {
      console.error("❌ Erreur chargement détails:", error);
      Alert.alert("Erreur", "Impossible de charger les détails de la tournée");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadTourneeDetails();
  };

  const handleStartTournee = async () => {
    setActionLoading(true);

    try {
      let currentLocation = location;

      if (!currentLocation) {
        currentLocation = await getCurrentLocation();
      }

      if (!currentLocation) {
        Alert.alert(
          "Position non disponible",
          "Impossible d'obtenir votre position. Vérifiez que le GPS est activé.",
          [
            { text: "Annuler", style: "cancel" },
            {
              text: "Réessayer",
              onPress: () => handleStartTournee(),
            },
          ]
        );
        setActionLoading(false);
        return;
      }

      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

      await tourneeService.startTournee(tourneeId, {
        latitude: currentLocation.latitude,
        longitude: currentLocation.longitude,
      });

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert("Succès", "Tournée démarrée avec succès");
      loadTourneeDetails();
    } catch (error) {
      console.error("❌ Erreur démarrage tournée:", error);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert(
        "Erreur",
        "Impossible de démarrer la tournée. Vérifiez votre connexion GPS."
      );
    } finally {
      setActionLoading(false);
    }
  };

  const handleEndTournee = async () => {
    if (!location) {
      await getCurrentLocation();
      if (!location) {
        Alert.alert("Erreur", "Position non disponible");
        return;
      }
    }

    Alert.alert(
      "Terminer la tournée",
      "Êtes-vous sûr de vouloir terminer cette tournée ?",
      [
        { text: "Annuler", style: "cancel" },
        {
          text: "Terminer",
          style: "destructive",
          onPress: async () => {
            setActionLoading(true);
            try {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

              const distance = tournee?.distanceParcourue || 0;

              await tourneeService.endTournee(
                tourneeId,
                {
                  latitude: location.latitude,
                  longitude: location.longitude,
                },
                distance
              );

              Haptics.notificationAsync(
                Haptics.NotificationFeedbackType.Success
              );
              Alert.alert("Succès", "Tournée terminée avec succès");
              loadTourneeDetails();
            } catch (error) {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
              Alert.alert("Erreur", "Impossible de terminer la tournée");
            } finally {
              setActionLoading(false);
            }
          },
        },
      ]
    );
  };

  const handleDeleteTournee = async () => {
    if (!tournee) return;

    const isControleur = user?.roles?.includes("ROLE_CONTROLEUR");
    const isSuperAdmin = user?.roles?.includes("ROLE_SUPERADMIN");

    if (isControleur && !tourneeService.canControleurDelete(tournee)) {
      Alert.alert(
        "Suppression impossible",
        'Un contrôleur ne peut supprimer que les tournées non démarrées (statut "planifiée").'
      );
      setMenuVisible(false);
      return;
    }

    Alert.alert(
      "Confirmation",
      `Voulez-vous vraiment supprimer la tournée "${
        tournee.nom || "Sans nom"
      }" ?`,
      [
        { text: "Annuler", style: "cancel" },
        {
          text: "Supprimer",
          style: "destructive",
          onPress: async () => {
            try {
              setActionLoading(true);
              await tourneeService.deleteTournee(tourneeId);
              Haptics.notificationAsync(
                Haptics.NotificationFeedbackType.Success
              );
              Alert.alert("Succès", "Tournée supprimée");
              navigation.goBack();
            } catch (error) {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
              Alert.alert("Erreur", "Impossible de supprimer la tournée");
            } finally {
              setActionLoading(false);
              setMenuVisible(false);
            }
          },
        },
      ]
    );
  };

  const handleArchiveTournee = async () => {
    if (!tournee) return;

    if (!tourneeService.canArchive(tournee)) {
      Alert.alert(
        "Archivage impossible",
        "Seules les tournées terminées ou en cours peuvent être archivées."
      );
      setMenuVisible(false);
      return;
    }

    Alert.alert(
      "Confirmation",
      `Voulez-vous archiver la tournée "${tournee.nom || "Sans nom"}" ?`,
      [
        { text: "Annuler", style: "cancel" },
        {
          text: "Archiver",
          onPress: async () => {
            try {
              setActionLoading(true);
              await tourneeService.archiveTournee(tourneeId);
              Haptics.notificationAsync(
                Haptics.NotificationFeedbackType.Success
              );
              Alert.alert("Succès", "Tournée archivée");
              loadTourneeDetails();
            } catch (error) {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
              Alert.alert("Erreur", "Impossible d'archiver la tournée");
            } finally {
              setActionLoading(false);
              setMenuVisible(false);
            }
          },
        },
      ]
    );
  };

  const handleValidateSite = (item: OrdreVisiteItem) => {
    if (tournee?.statut !== 'en_cours') {
      Alert.alert('Info', 'La tournée doit être en cours pour valider un site');
      return;
    }
  
    const presenceExistante = tournee?.presences?.find(
      p => p.site?.id === item.siteId
    );

    if (presenceExistante) {
      const dateValidation = presenceExistante.dateArrivee 
        ? new Date(presenceExistante.dateArrivee).toLocaleDateString("fr-FR")
        : "date inconnue";
      const statutTexte = presenceExistante.statut === 'present' ? 'Présent' : 'Absent';
      const motifTexte = presenceExistante.motifAbsence ? `\nMotif: ${presenceExistante.motifAbsence}` : '';
      
      Alert.alert(
        "Site déjà validé",
        `Ce site a été validé le ${dateValidation}\nStatut: ${statutTexte}${motifTexte}`,
        [{ text: "OK" }]
      );
      return;
    }
  
    const site = tournee?.sites?.find(s => s.id === item.siteId);
  
    navigation.navigate('ValidateSite', {
      tourneeId: tourneeId,
      siteId: item.siteId,
      siteNom: site?.nom || `Site #${item.siteId}`,
      siteAdresse: site?.adresse || 'Adresse non disponible',
      siteLatitude: site?.latitude || 0,
      siteLongitude: site?.longitude || 0,
      ordre: item.ordre,
    });
  };

  const handleViewOnMap = () => {
    navigation.navigate("Carte", {
      tourneeId: tourneeId,
      sites: tournee?.ordreVisite,
    });
  };

  const getStatutColor = (statut: string) => {
    switch (statut) {
      case "planifiee":
        return "#3498db";
      case "en_cours":
        return "#f39c12";
      case "terminee":
        return "#27ae60";
      case "annulee":
        return "#e74c3c";
      case "archivee":
        return "#95a5a6";
      default:
        return "#95a5a6";
    }
  };

  const getStatutIcon = (statut: string) => {
    switch (statut) {
      case "planifiee":
        return "calendar";
      case "en_cours":
        return "play";
      case "terminee":
        return "check";
      case "annulee":
        return "close";
      case "archivee":
        return "archive";
      default:
        return "help";
    }
  };

  const getStatutLabel = (statut: string) => {
    switch (statut) {
      case "planifiee":
        return "Planifiée";
      case "en_cours":
        return "En cours";
      case "terminee":
        return "Terminée";
      case "annulee":
        return "Annulée";
      case "archivee":
        return "Archivée";
      default:
        return statut;
    }
  };

  const formatDate = (dateString: string | undefined) => {
    if (!dateString) return "Non définie";
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) return "Date invalide";
      return date.toLocaleDateString("fr-FR", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch (error) {
      return "Date invalide";
    }
  };

  const getPresenceStats = () => {
    if (!tournee || !tournee.ordreVisite || !Array.isArray(tournee.ordreVisite)) {
      return { visited: 0, total: 0, percentage: 0 };
    }

    const total = tournee.ordreVisite.length;
    const visited = tournee.ordreVisite.filter(item => 
      tournee.presences?.some(p => p.site?.id === item.siteId)
    ).length;

    return {
      total,
      visited,
      percentage: total > 0 ? (visited / total) * 100 : 0
    };
  };

  const getPresenceForSite = (siteId: number) => {
    if (!tournee?.presences || !Array.isArray(tournee.presences)) {
      return undefined;
    }
    return tournee.presences.find(p => p.site?.id === siteId);
  };

  // ✅ Fonction sécurisée pour obtenir le nom du contrôleur
  const getControleurName = () => {
    if (!tournee?.controleur) return "Non assigné";
    const prenom = tournee.controleur.prenom || "";
    const nom = tournee.controleur.nom || "";
    if (!prenom && !nom) return "Contrôleur inconnu";
    return `${prenom} ${nom}`.trim();
  };

  if (!tourneeId) {
    return (
      <View style={styles.errorContainer}>
        <MaterialCommunityIcons name="alert-circle" size={60} color="#e74c3c" />
        <Text style={styles.errorText}>ID de tournée manquant</Text>
        <Button mode="contained" onPress={() => navigation.goBack()}>
          Retour
        </Button>
      </View>
    );
  }

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#2c3e50" />
      </View>
    );
  }

  if (!tournee) {
    return (
      <View style={styles.errorContainer}>
        <MaterialCommunityIcons name="alert-circle" size={60} color="#e74c3c" />
        <Text style={styles.errorText}>Tournée non trouvée</Text>
        <Button mode="contained" onPress={() => navigation.goBack()}>
          Retour
        </Button>
      </View>
    );
  }

  const { visited: sitesVisites, total: totalSites, percentage: progression } = getPresenceStats();
  const isControleur = user?.roles?.includes("ROLE_CONTROLEUR");
  const isAdmin = user?.roles?.includes("ROLE_ADMIN");
  const isSuperAdmin = user?.roles?.includes("ROLE_SUPERADMIN");
  const canDelete =
    isSuperAdmin ||
    (isControleur && tourneeService.canControleurDelete(tournee));
  const canArchive =
    (isAdmin || isSuperAdmin) && tourneeService.canArchive(tournee);

  return (
    <ScrollView
      style={styles.container}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    >
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={styles.title}>{tournee.nom || "Tournée"}</Text>
        </View>
        <View style={styles.headerRight}>
          <Chip
            icon={getStatutIcon(tournee.statut)}
            style={[
              styles.statutChip,
              { backgroundColor: getStatutColor(tournee.statut) },
            ]}
            textStyle={{ color: "white" }}
          >
            {getStatutLabel(tournee.statut)}
          </Chip>

          {(canDelete || canArchive) && (
            <Menu
              visible={menuVisible}
              onDismiss={() => setMenuVisible(false)}
              anchor={
                <TouchableOpacity
                  onPress={() => setMenuVisible(true)}
                  style={styles.menuButton}
                >
                  <MaterialCommunityIcons
                    name="dots-vertical"
                    size={24}
                    color="#666"
                  />
                </TouchableOpacity>
              }
            >
              {canDelete && (
                <Menu.Item
                  onPress={handleDeleteTournee}
                  title="Supprimer"
                  leadingIcon="delete"
                  titleStyle={{ color: "#e74c3c" }}
                />
              )}
              {canArchive && (
                <Menu.Item
                  onPress={handleArchiveTournee}
                  title="Archiver"
                  leadingIcon="archive"
                />
              )}
            </Menu>
          )}
        </View>
      </View>

      <Card style={styles.card}>
        <Card.Content>
          <View style={styles.progressionHeader}>
            <Text style={styles.progressionTitle}>Progression</Text>
            <Text style={styles.progressionText}>
              {sitesVisites}/{totalSites} sites
            </Text>
          </View>
          <View style={styles.progressBarContainer}>
            <View style={[styles.progressBar, { width: `${progression}%` }]} />
          </View>
        </Card.Content>
      </Card>

      <Card style={styles.card}>
        <Card.Title title="Informations" />
        <Card.Content>
          <List.Item
            title="Date"
            description={formatDate(tournee.dateDebut)}
            left={(props) => <List.Icon {...props} icon="calendar" />}
          />
          <Divider />
          <List.Item
            title="Contrôleur"
            description={getControleurName()}
            left={(props) => <List.Icon {...props} icon="account" />}
          />
          {tournee.dateFin && (
            <>
              <Divider />
              <List.Item
                title="Fin"
                description={formatDate(tournee.dateFin)}
                left={(props) => <List.Icon {...props} icon="clock-end" />}
              />
            </>
          )}
          {tournee.distanceParcourue && tournee.distanceParcourue > 0 && (
            <>
              <Divider />
              <List.Item
                title="Distance"
                description={`${(tournee.distanceParcourue / 1000).toFixed(1)} km`}
                left={(props) => (
                  <List.Icon {...props} icon="map-marker-distance" />
                )}
              />
            </>
          )}
        </Card.Content>
      </Card>

      {/* Liste des sites avec présence */}
      <Card style={styles.card}>
        <Card.Title title="Sites à visiter" />
        <Card.Content>
          {!tournee.ordreVisite || tournee.ordreVisite.length === 0 ? (
            <Text style={styles.emptyText}>Aucun site dans cette tournée</Text>
          ) : (
            tournee.ordreVisite
              .sort((a, b) => a.ordre - b.ordre)
              .map((item, index) => {
                const site = tournee.sites?.find((s) => s.id === item.siteId);
                const presence = getPresenceForSite(item.siteId);

                return (
                  <TouchableOpacity
                    key={`${item.siteId}-${item.ordre}`}
                    onPress={() => handleValidateSite(item)}
                    disabled={!!presence || tournee.statut !== "en_cours"}
                    activeOpacity={0.7}
                  >
                    <View style={styles.siteItem}>
                      <View style={styles.siteInfo}>
                        <View
                          style={[
                            styles.siteNumber,
                            presence && styles.siteNumberVisited,
                          ]}
                        >
                          <Text style={styles.siteNumberText}>
                            {item.ordre}
                          </Text>
                        </View>
                        <View style={styles.siteDetails}>
                          <Text style={styles.siteName}>
                            {site?.nom || `Site #${item.siteId}`}
                          </Text>
                          <Text style={styles.siteAddress} numberOfLines={1}>
                            {site?.adresse || "Adresse non disponible"}
                          </Text>
                          {item.heurePrevue && (
                            <Text style={styles.siteTime}>
                              Prévu: {item.heurePrevue}
                            </Text>
                          )}
                          {presence && (
                            <>
                              <Text style={[styles.siteTime, styles.siteTimeReelle]}>
                                Validé: {presence.dateArrivee ? formatDate(presence.dateArrivee) : "Date inconnue"}
                              </Text>
                              <View style={styles.presenceBadge}>
                                <MaterialCommunityIcons
                                  name={presence.statut === 'present' ? 'check-circle' : 'close-circle'}
                                  size={14}
                                  color={presence.statut === 'present' ? '#27ae60' : '#e74c3c'}
                                />
                                <Text style={[
                                  styles.presenceText,
                                  { color: presence.statut === 'present' ? '#27ae60' : '#e74c3c' }
                                ]}>
                                  {presence.statut === 'present' ? 'Présent' : 'Absent'}
                                </Text>
                              </View>
                            </>
                          )}
                        </View>
                      </View>
                      <View style={styles.siteStatus}>
                        {presence ? (
                          <Chip
                            icon={presence.statut === 'present' ? 'check' : 'close'}
                            style={[
                              styles.siteVisiteChip,
                              { backgroundColor: presence.statut === 'present' ? '#27ae60' : '#e74c3c' }
                            ]}
                            textStyle={{ color: "white", fontSize: 12 }}
                          >
                            {presence.statut === 'present' ? 'Présent' : 'Absent'}
                          </Chip>
                        ) : (
                          tournee.statut === "en_cours" && (
                            <IconButton
                              icon="qrcode-scan"
                              size={24}
                              onPress={() => handleValidateSite(item)}
                              disabled={actionLoading}
                            />
                          )
                        )}
                      </View>
                    </View>
                    {index < tournee.ordreVisite.length - 1 && (
                      <Divider style={styles.divider} />
                    )}
                  </TouchableOpacity>
                );
              })
          )}
        </Card.Content>
      </Card>

      {tournee.notes && (
        <Card style={styles.card}>
          <Card.Title title="Notes" />
          <Card.Content>
            <Text style={styles.notes}>{tournee.notes}</Text>
          </Card.Content>
        </Card>
      )}

      <View style={styles.actions}>
        {tournee.statut === "planifiee" && (
          <Button
            mode="contained"
            onPress={handleStartTournee}
            loading={actionLoading}
            disabled={actionLoading}
            style={[styles.actionButton, styles.startButton]}
            icon="play"
            textColor="#ffffff"
          >
            Démarrer la tournée
          </Button>
        )}

        {tournee.statut === "en_cours" && (
          <Button
            mode="contained"
            onPress={handleEndTournee}
            loading={actionLoading}
            disabled={actionLoading}
            style={[styles.actionButton, styles.endButton]}
            icon="stop"
            textColor="#ffffff"
          >
            Terminer la tournée
          </Button>
        )}

        <Button
          mode="outlined"
          onPress={handleViewOnMap}
          style={styles.mapButton}
          icon="map"
          disabled={!tournee.ordreVisite || tournee.ordreVisite.length === 0}
          textColor="#2c3e50"
        >
          Voir sur la carte
        </Button>

        {(tournee.statut === "terminee" || tournee.statut === "archivee") && (
          <Button
            mode="text"
            onPress={() =>
              navigation.navigate("RapportTournee", { tourneeId: tournee.id })
            }
            style={styles.reportButton}
            icon="file-document"
            textColor="#2c3e50"
          >
            Voir le rapport
          </Button>
        )}
      </View>
    </ScrollView>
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
  errorContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  errorText: {
    fontSize: 18,
    color: "#666",
    marginTop: 10,
    marginBottom: 20,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 20,
    backgroundColor: "white",
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
  },
  headerLeft: {
    flex: 1,
  },
  headerRight: {
    flexDirection: "row",
    alignItems: "center",
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#2c3e50",
  },
  statutChip: {
    height: 30,
    marginRight: 8,
  },
  menuButton: {
    padding: 4,
  },
  card: {
    margin: 16,
    marginTop: 8,
    marginBottom: 8,
    borderRadius: 12,
    elevation: 2,
  },
  progressionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  progressionTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#2c3e50",
  },
  progressionText: {
    fontSize: 14,
    color: "#666",
  },
  progressBarContainer: {
    height: 10,
    backgroundColor: "#ecf0f1",
    borderRadius: 5,
    overflow: "hidden",
  },
  progressBar: {
    height: "100%",
    backgroundColor: "#27ae60",
  },
  siteItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 12,
  },
  siteInfo: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  siteNumber: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: "#2c3e50",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  siteNumberVisited: {
    backgroundColor: "#27ae60",
  },
  siteNumberText: {
    color: "white",
    fontWeight: "bold",
    fontSize: 14,
  },
  siteDetails: {
    flex: 1,
  },
  siteName: {
    fontSize: 16,
    fontWeight: "500",
    color: "#2c3e50",
  },
  siteAddress: {
    fontSize: 12,
    color: "#666",
    marginTop: 2,
  },
  siteTime: {
    fontSize: 11,
    color: "#999",
    marginTop: 2,
  },
  siteTimeReelle: {
    color: "#27ae60",
    fontWeight: "500",
  },
  presenceBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  presenceText: {
    fontSize: 11,
    marginLeft: 4,
    fontWeight: '500',
  },
  siteStatus: {
    flexDirection: "row",
    alignItems: "center",
  },
  siteVisiteChip: {
    height: 32,
  },
  divider: {
    marginVertical: 4,
  },
  emptyText: {
    textAlign: "center",
    color: "#666",
    padding: 20,
  },
  notes: {
    fontSize: 14,
    color: "#666",
    lineHeight: 20,
  },
  actions: {
    padding: 16,
    paddingBottom: 32,
  },
  actionButton: {
    marginBottom: 8,
    paddingVertical: 6,
  },
  startButton: {
    backgroundColor: "#27ae60",
  },
  endButton: {
    backgroundColor: "#e74c3c",
  },
  mapButton: {
    borderColor: "#2c3e50",
    borderWidth: 1,
    marginBottom: 8,
    paddingVertical: 6,
  },
  reportButton: {
    marginTop: 4,
  },
});

export default TourneeDetailsScreen;