// mobile/src/screens/shared/ProfileScreen.tsx
import React, { useState, useEffect } from "react";
import { View, StyleSheet, ScrollView, Alert, Switch } from "react-native";
import {
  Text,
  Card,
  Avatar,
  Button,
  List,
  Divider,
  ActivityIndicator,
  Title,
  Paragraph,
} from "react-native-paper";
import MaterialCommunityIcons from "react-native-vector-icons/MaterialCommunityIcons";
import * as LocalAuthentication from "expo-local-authentication";
import { useAuth } from "../../hooks/useAuth";
import AsyncStorage from '@react-native-async-storage/async-storage';
import { superviseurService } from "../../services/superviseurService";
import { agentService } from "../../services/agentService";

interface UserStats {
  total: number;
  validees: number;
  enAttente: number;
  rejetees: number;
  fiabilite: number;
}

export const ProfileScreen = ({ navigation }: any) => {
  const { user, logout, isBiometricEnabled, toggleBiometric } = useAuth();
  const [loading, setLoading] = useState(false);
  const [statsLoading, setStatsLoading] = useState(true);
  const [biometricAvailable, setBiometricAvailable] = useState(false);
  const [serverUrl, setServerUrl] = useState<string | null>(null);
  const [stats, setStats] = useState<UserStats>({
    total: 0,
    validees: 0,
    enAttente: 0,
    rejetees: 0,
    fiabilite: 0,
  });

  useEffect(() => {
    checkBiometricAvailability();
    loadServerUrl();
    loadUserStats();
  }, []);

  const checkBiometricAvailability = async () => {
    const compatible = await LocalAuthentication.hasHardwareAsync();
    const enrolled = await LocalAuthentication.isEnrolledAsync();
    setBiometricAvailable(compatible && enrolled);
  };

  const loadServerUrl = async () => {
    const url = await AsyncStorage.getItem('serverUrl');
    setServerUrl(url);
  };

  const loadUserStats = async () => {
    setStatsLoading(true);
    try {
      // Récupérer les statistiques selon le rôle
      if (user?.roles?.includes('ROLE_SUPERVISEUR')) {
        const dashboardStats = await superviseurService.getDashboardStats();
        setStats({
          total: dashboardStats.totalPresences || 0,
          validees: dashboardStats.validees || 0,
          enAttente: dashboardStats.enAttente || 0,
          rejetees: dashboardStats.anomalies || 0,
          fiabilite: dashboardStats.tauxValidation || 0,
        });
      } 
      else if (user?.roles?.includes('ROLE_AGENT') || user?.roles?.includes('ROLE_CONTROLEUR')) {
        const agentStats = await agentService.getMyStats();
        const total = agentStats.total || 0;
        const validees = agentStats.validees || 0;
        const fiabilite = total > 0 ? Math.round((validees / total) * 100) : 0;
        
        setStats({
          total: total,
          validees: validees,
          enAttente: agentStats.enAttente || 0,
          rejetees: agentStats.rejetees || 0,
          fiabilite: fiabilite,
        });
      } 
      else {
        // Valeurs par défaut pour les autres rôles (superadmin, etc.)
        setStats({
          total: 0,
          validees: 0,
          enAttente: 0,
          rejetees: 0,
          fiabilite: 0,
        });
      }
    } catch (error) {
      console.error('❌ Erreur chargement statistiques:', error);
      // En cas d'erreur, garder les valeurs à 0
      setStats({
        total: 0,
        validees: 0,
        enAttente: 0,
        rejetees: 0,
        fiabilite: 0,
      });
    } finally {
      setStatsLoading(false);
    }
  };

  const handleLogout = () => {
    Alert.alert("Déconnexion", "Êtes-vous sûr de vouloir vous déconnecter ?", [
      { text: "Annuler", style: "cancel" },
      {
        text: "Déconnexion",
        onPress: async () => {
          setLoading(true);
          await logout();
          setLoading(false);
        },
        style: "destructive",
      },
    ]);
  };

  const handleToggleBiometric = (value: boolean) => {
    if (value && !biometricAvailable) {
      Alert.alert(
        "Biométrie non disponible",
        "Votre appareil ne supporte pas la biométrie ou aucune empreinte n'est enregistrée."
      );
      return;
    }
    toggleBiometric(value);
  };

  const handleApiConfig = () => {
    navigation.navigate('ApiConfig');
  };

  const getInitials = () => {
    return `${user?.prenom?.[0] || ''}${user?.nom?.[0] || ''}`.toUpperCase();
  };

  return (
    <ScrollView style={styles.container}>
      {/* En-tête avec avatar */}
      <View style={styles.header}>
        <Avatar.Text
          size={100}
          label={getInitials()}
          style={styles.avatar}
        />
        <Title style={styles.name}>
          {user?.prenom} {user?.nom}
        </Title>
        <Paragraph style={styles.email}>{user?.email}</Paragraph>
        <View style={styles.roleBadge}>
          <Text style={styles.roleText}>
            {user?.roles?.map((role : any) => role.replace('ROLE_', '')).join(" • ")}
          </Text>
        </View>
      </View>

      {/* Informations personnelles */}
      <Card style={styles.card}>
        <Card.Title title="Informations personnelles" />
        <Card.Content>
          <List.Item
            title="Téléphone"
            description={user?.telephone || "Non renseigné"}
            left={(props) => <List.Icon {...props} icon="phone" />}
          />
          <Divider />
          <List.Item
            title="Membre depuis"
            description={
              user?.createdAt
                ? new Date(user.createdAt).toLocaleDateString('fr-FR')
                : "N/A"
            }
            left={(props) => <List.Icon {...props} icon="calendar" />}
          />
          <Divider />
          <List.Item
            title="Dernière connexion"
            description={
              user?.lastLogin
                ? new Date(user.lastLogin).toLocaleDateString('fr-FR')
                : "Aujourd'hui"
            }
            left={(props) => <List.Icon {...props} icon="clock" />}
          />
        </Card.Content>
      </Card>

      {/* Paramètres */}
      <Card style={styles.card}>
        <Card.Title title="Paramètres" />
        <Card.Content>
          {biometricAvailable && (
            <>
              <List.Item
                title="Connexion biométrique"
                description="Utiliser votre empreinte ou FaceID"
                left={(props) => <List.Icon {...props} icon="fingerprint" />}
                right={() => (
                  <Switch
                    value={isBiometricEnabled}
                    onValueChange={handleToggleBiometric}
                    trackColor={{ false: "#767577", true: "#2c3e50" }}
                    thumbColor={isBiometricEnabled ? "#f4f3f4" : "#f4f3f4"}
                  />
                )}
              />
              <Divider />
            </>
          )}
          
          {/* Configuration API */}
          <List.Item
            title="Configuration du serveur"
            description={serverUrl || "Non configuré"}
            left={(props) => <List.Icon {...props} icon="server-network" />}
            right={(props) => <List.Icon {...props} icon="chevron-right" />}
            onPress={handleApiConfig}
          />
          <Divider />
          
          <List.Item
            title="Notifications"
            description="Recevoir des alertes"
            left={(props) => <List.Icon {...props} icon="bell" />}
            right={() => (
              <Switch
                value={true}
                onValueChange={() => {}}
                trackColor={{ false: "#767577", true: "#2c3e50" }}
                thumbColor={true ? "#f4f3f4" : "#f4f3f4"}
              />
            )}
          />
          <Divider />
          <List.Item
            title="Mode hors-ligne"
            description="Travailler sans connexion"
            left={(props) => <List.Icon {...props} icon="wifi-off" />}
            right={() => (
              <Switch
                value={false}
                onValueChange={() => {}}
                trackColor={{ false: "#767577", true: "#2c3e50" }}
                thumbColor={false ? "#f4f3f4" : "#f4f3f4"}
              />
            )}
          />
        </Card.Content>
      </Card>

      {/* Statistiques */}
      <Card style={styles.card}>
        <Card.Title title="Statistiques" />
        <Card.Content>
          {statsLoading ? (
            <ActivityIndicator size="large" color="#2c3e50" style={styles.statsLoader} />
          ) : (
            <View style={styles.statsRow}>
              <View style={styles.statItem}>
                <MaterialCommunityIcons
                  name="calendar-check"
                  size={30}
                  color="#27ae60"
                />
                <Text style={styles.statNumber}>{stats.validees}</Text>
                <Text style={styles.statLabel}>Validées</Text>
              </View>
              <View style={styles.statItem}>
                <MaterialCommunityIcons name="clock" size={30} color="#f39c12" />
                <Text style={styles.statNumber}>{stats.enAttente}</Text>
                <Text style={styles.statLabel}>En attente</Text>
              </View>
              <View style={styles.statItem}>
                <MaterialCommunityIcons name="star" size={30} color="#f1c40f" />
                <Text style={styles.statNumber}>{stats.fiabilite}%</Text>
                <Text style={styles.statLabel}>Fiabilité</Text>
              </View>
            </View>
          )}
        </Card.Content>
      </Card>

      {/* Actions */}
      <View style={styles.actions}>
        <Button
          mode="contained"
          onPress={() => navigation.navigate("EditProfile")}
          style={styles.editButton}
          icon="account-edit"
        >
          Modifier le profil
        </Button>

        <Button
          mode="outlined"
          onPress={handleLogout}
          style={styles.logoutButton}
          icon="logout"
          loading={loading}
          disabled={loading}
        >
          Déconnexion
        </Button>
      </View>

      <View style={styles.footer}>
        <Text style={styles.version}>Version 1.0.0</Text>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f5f5f5",
  },
  header: {
    backgroundColor: "#2c3e50",
    padding: 30,
    alignItems: "center",
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
  },
  avatar: {
    backgroundColor: "#3498db",
    marginBottom: 15,
  },
  name: {
    color: "white",
    fontSize: 22,
    fontWeight: "bold",
  },
  email: {
    color: "rgba(255,255,255,0.8)",
    fontSize: 14,
    marginTop: 5,
  },
  roleBadge: {
    backgroundColor: "rgba(255,255,255,0.2)",
    paddingHorizontal: 15,
    paddingVertical: 5,
    borderRadius: 20,
    marginTop: 10,
  },
  roleText: {
    color: "white",
    fontSize: 12,
  },
  card: {
    margin: 16,
    marginTop: 0,
    borderRadius: 12,
    elevation: 2,
  },
  statsRow: {
    flexDirection: "row",
    justifyContent: "space-around",
    paddingVertical: 10,
  },
  statItem: {
    alignItems: "center",
  },
  statNumber: {
    fontSize: 20,
    fontWeight: "bold",
    marginTop: 5,
  },
  statLabel: {
    fontSize: 12,
    color: "#666",
    marginTop: 2,
  },
  statsLoader: {
    padding: 20,
  },
  actions: {
    padding: 16,
  },
  editButton: {
    backgroundColor: "#3498db",
    marginBottom: 10,
  },
  logoutButton: {
    borderColor: "#e74c3c",
    borderWidth: 1,
  },
  footer: {
    alignItems: "center",
    padding: 20,
  },
  version: {
    color: "#999",
    fontSize: 12,
  },
});