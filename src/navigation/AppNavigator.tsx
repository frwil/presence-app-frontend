// mobile/src/navigation/AppNavigator.tsx
import React, { useState, useEffect } from "react";
import { NavigationContainer } from "@react-navigation/native";
import { createStackNavigator } from "@react-navigation/stack";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { createDrawerNavigator } from "@react-navigation/drawer";
import MaterialCommunityIcons from "react-native-vector-icons/MaterialCommunityIcons";
import { View, ActivityIndicator } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";

import { LoginScreen } from "../screens/auth/LoginScreen";
import { ServerConfigScreen } from "../screens/auth/ServerConfigScreen";
import { MapScreen } from "../screens/controleur/MapScreen";
import { ValidatePresenceScreen } from "../screens/agent/ValidatePresenceScreen";
import { DashboardScreen } from "../screens/superviseur/DashboardScreen";
import { ProfileScreen } from "../screens/shared/ProfileScreen";
import { TourneeListScreen } from "../screens/controleur/TourneeListScreen";
import { PlanTourneeScreen } from "../screens/controleur/PlanTourneeScreen";
import { TourneeDetailsScreen } from "../screens/controleur/TourneeDetailsScreen";
import { useAuth } from "../hooks/useAuth";
import { UserManagementScreen } from "../screens/superadmin/UserManagementScreen";
import { RoleManagementScreen } from "../screens/superadmin/RoleManagementScreen";
import { SiteManagementScreen } from "../screens/superadmin/SiteManagementScreen";
import { SettingsScreen } from "../screens/superadmin/SettingsScreen";
import { SuperadminDashboardScreen } from "../screens/superadmin/SuperadminDashboardScreen";
import { AgentDashboardScreen } from "../screens/agent/AgentDashboardScreen";
import { QRScannerScreen } from "../screens/agent/QRScannerScreen";
import { PresenceHistoryScreen as AgentPresenceHistoryScreen } from "../screens/agent/PresenceHistoryScreen";
import { ValidateSiteScreen } from "../screens/controleur/ValidateSiteScreen";
import { ControleurListScreen } from "../screens/superviseur/ControleurListScreen";
import { ControleurDetailsScreen } from "../screens/superviseur/ControleurDetailsScreen";
import { PresenceSuperviseurHistoryScreen } from "../screens/superviseur/PresenceSuperviseurHistoryScreen";
import { RapportsScreen } from "../screens/superviseur/RapportsScreen";
import { AnomaliesScreen } from "../screens/superviseur/AnomaliesScreen";
import { NotificationsScreen } from "../screens/shared/NotificationsScreen";
import { testApiConnection, setBaseUrl } from "../services/api";
import { ApiConfigScreen } from "../screens/shared/ApiConfigScreen";
import { EditProfileScreen } from "../screens/shared/EditProfileScreen";

const Stack = createStackNavigator();
const Tab = createBottomTabNavigator();
const Drawer = createDrawerNavigator();

// Stack pour les contrôleurs
const ControleurStack = () => (
  <Stack.Navigator>
    <Stack.Screen
      name="Carte"
      component={MapScreen}
      options={{ headerShown: false }}
    />
    <Stack.Screen
      name="TourneeList"
      component={TourneeListScreen}
      options={{ title: "Mes tournées" }}
    />
    <Stack.Screen
      name="TourneeDetails"
      component={TourneeDetailsScreen}
      options={{ title: "Détails de la tournée" }}
    />
    <Stack.Screen
      name="PlanTournee"
      component={PlanTourneeScreen}
      options={{ title: "Planifier une tournée" }}
    />
    <Stack.Screen
      name="Profile"
      component={ProfileScreen}
      options={{ title: "Mon profil" }}
    />
    <Stack.Screen
      name="ValidateSite"
      component={ValidateSiteScreen}
      options={{ title: "Valider le site" }}
    />
  </Stack.Navigator>
);

// Navigation pour les contrôleurs (version Tabs)
const ControleurTabs = () => (
  <>
  <Tab.Navigator
    screenOptions={({ route }) => ({
      tabBarIcon: ({ focused, color, size }) => {
        let iconName = "map";

        if (route.name === "Carte") {
          iconName = focused ? "map" : "map-outline";
        } else if (route.name === "Tournées") {
          iconName = "format-list-bulleted";
        } else if (route.name === "Profil") {
          iconName = focused ? "account" : "account-outline";
        }

        return (
          <MaterialCommunityIcons name={iconName} size={size} color={color} />
        );
      },
      tabBarActiveTintColor: "#2c3e50",
      tabBarInactiveTintColor: "gray",
    })}
  >
    <Tab.Screen
      name="Carte"
      component={MapScreen}
      options={{ title: "Carte" }}
    />
    <Tab.Screen
      name="Tournees"
      component={TourneeListScreen}
      options={{ title: "Tournées" }}
    />
    <Tab.Screen
      name="TourneeDetails"
      component={TourneeDetailsScreen}
      options={{ title: "Détails de la tournée" }}
    />
    <Tab.Screen
      name="Profil"
      component={ProfileScreen}
      options={{ title: "Profil" }}
    />
  </Tab.Navigator>
  </>
);

// Stack pour Superadmin
const SuperadminStack = () => (
  <Stack.Navigator>
    <Stack.Screen
      name="SuperadminDashboard"
      component={SuperadminDashboardScreen}
      options={{ title: "Super Admin" }}
    />
    <Stack.Screen
      name="UserManagement"
      component={UserManagementScreen}
      options={{ title: "Gestion des utilisateurs" }}
    />
    <Stack.Screen
      name="RoleManagement"
      component={RoleManagementScreen}
      options={{ title: "Gestion des rôles" }}
    />
    <Stack.Screen
      name="SiteManagement"
      component={SiteManagementScreen}
      options={{ title: "Gestion des sites" }}
    />
    <Stack.Screen
      name="Settings"
      component={SettingsScreen}
      options={{ title: "Paramètres" }}
    />
    <Stack.Screen
      name="Profile"
      component={ProfileScreen}
      options={{ title: "Mon profil" }}
    />
  </Stack.Navigator>
);

// Navigation pour les agents
const AgentStack = () => (
  <Stack.Navigator>
    <Stack.Screen
      name="AgentDashboard"
      component={AgentDashboardScreen}
      options={{ headerShown: false }}
    />
    <Stack.Screen
      name="ValidatePresence"
      component={ValidatePresenceScreen}
      options={{ title: "Validation présence" }}
    />
    <Stack.Screen
      name="QRScanner"
      component={QRScannerScreen}
      options={{ title: "Scanner QR Code" }}
    />
    <Stack.Screen
      name="PresenceHistory"
      component={AgentPresenceHistoryScreen}
      options={{ title: "Historique des présences" }}
    />
    <Stack.Screen
      name="Profile"
      component={ProfileScreen}
      options={{ title: "Mon profil" }}
    />
  </Stack.Navigator>
);

// Stack pour les détails dans le superviseur
const SuperviseurStack = () => (
  <Stack.Navigator>
    <Stack.Screen
      name="ControleurDetails"
      component={ControleurDetailsScreen}
      options={{ title: "Détails contrôleur" }}
    />
    <Stack.Screen
      name="TourneeDetails"
      component={TourneeDetailsScreen}
      options={{ title: "Détails tournée" }}
    />
    <Stack.Screen
      name="PresenceDetails"
      component={PresenceSuperviseurHistoryScreen}
      options={{ title: "Détails présence" }}
    />
    <Stack.Screen
      name="TourneeList"
      component={TourneeListScreen}
      options={{ title: "Mes tournées" }}
    />
  </Stack.Navigator>
);

// Navigation pour les superviseurs
const SuperviseurDrawer = () => (
  <Drawer.Navigator>
    <Drawer.Screen
      name="Dashboard"
      component={DashboardScreen}
      options={{ title: "Tableau de bord" }}
    />
    <Drawer.Screen
      name="Controleurs"
      component={ControleurListScreen}
      options={{ title: "Contrôleurs" }}
    />
    <Drawer.Screen
      name="Presences"
      component={PresenceSuperviseurHistoryScreen}
      options={{ title: "Historique des présences" }}
    />
    <Drawer.Screen
      name="Rapports"
      component={RapportsScreen}
      options={{ title: "Rapports" }}
    />
    <Drawer.Screen
      name="Anomalies"
      component={AnomaliesScreen}
      options={{ title: "Anomalies" }}
    />
    <Drawer.Screen
      name="Notifications"
      component={NotificationsScreen}
      options={{ title: "Notifications" }}
    />
    <Drawer.Screen
      name="Paramètres"
      component={ProfileScreen}
      options={{ title: "Paramètres" }}
    />
  </Drawer.Navigator>
);

// Écran de chargement
const LoadingScreen = () => (
  <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
    <ActivityIndicator size="large" color="#2c3e50" />
  </View>
);

// Routeur principal basé sur les rôles
const MainRouter = () => {
  const { user } = useAuth();

  if (!user) {
    return <LoadingScreen />;
  }

  if (user.roles?.includes("ROLE_SUPERADMIN")) {
    return <SuperadminStack />;
  }

  if (user.roles?.includes("ROLE_SUPERVISEUR")) {
    // ✅ CORRECTION : Un seul navigateur avec Stack + Drawer imbriqués
    return (
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="SuperviseurDrawer" component={SuperviseurDrawer} />
        <Stack.Screen
          name="ControleurDetails"
          component={ControleurDetailsScreen}
        />
        <Stack.Screen name="TourneeDetails" component={TourneeDetailsScreen} />
        <Stack.Screen
          name="PresenceDetails"
          component={PresenceSuperviseurHistoryScreen}
        />
        <Stack.Screen
          name="TourneeList"
          component={TourneeListScreen}
          options={{ title: "Mes tournées" }}
        />
      </Stack.Navigator>
    );
  }

  if (user.roles?.includes("ROLE_CONTROLEUR")) {
    return <ControleurStack />;
  }

  if (user.roles?.includes("ROLE_AGENT")) {
    return <AgentStack />;
  }

  return <LoadingScreen />;
};

// Navigation principale
export const AppNavigator = () => {
  const { user, isLoading } = useAuth();
  const [isConfigured, setIsConfigured] = useState<boolean | null>(null);

  useEffect(() => {
    checkServerConfig();
  }, []);

  const checkServerConfig = async () => {
    try {
      //AsyncStorage.removeItem('serverUrl');
      const storedUrl = await AsyncStorage.getItem("serverUrl");

      if (!storedUrl) {
        setIsConfigured(false);
        return;
      }

      // Tester la connexion
      const isConnected = await testApiConnection(storedUrl);

      if (isConnected) {
        setBaseUrl(storedUrl);
        setIsConfigured(true);
      } else {
        setIsConfigured(false);
      }
    } catch (error) {
      setIsConfigured(false);
    }
  };

  const handleConfigured = () => {
    setIsConfigured(true);
  };

  if (isLoading || isConfigured === null) {
    return <LoadingScreen />;
  }

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {!user ? (
          isConfigured ? (
            <>
            <Stack.Screen name="Login" component={LoginScreen} />
            <Stack.Screen name="ServerConfig">
              {() => <ServerConfigScreen onConfigured={handleConfigured} />}
            </Stack.Screen>
            </>
          ) : (
            <Stack.Screen name="ServerConfig">
              {() => <ServerConfigScreen onConfigured={handleConfigured} />}
            </Stack.Screen>
          )
        ) : (
          <>
            <Stack.Screen name="Main" component={MainRouter} />
            <Stack.Screen
              name="ApiConfig"
              component={ApiConfigScreen}
              options={{ headerShown: true, title: "Configuration serveur" }}
            />
            <Stack.Screen
              name="EditProfile"
              component={EditProfileScreen}
              options={{ headerShown: true, title: "Modifier le profil" }}
            />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
};
