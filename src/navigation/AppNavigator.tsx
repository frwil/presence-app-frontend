// mobile/src/navigation/AppNavigator.tsx
import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createDrawerNavigator } from '@react-navigation/drawer';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { View, ActivityIndicator } from 'react-native';

import { LoginScreen } from '../screens/auth/LoginScreen';
import { MapScreen } from '../screens/controleur/MapScreen';
import { ValidatePresenceScreen } from '../screens/agent/ValidatePresenceScreen';
import { DashboardScreen } from '../screens/superviseur/DashboardScreen';
import { ProfileScreen } from '../screens/shared/ProfileScreen';
import { TourneeListScreen } from '../screens/controleur/TourneeListScreen';
import { PlanTourneeScreen } from '../screens/controleur/PlanTourneeScreen'; // 👈 Ajouter l'import
import { TourneeDetailsScreen } from '../screens/controleur/TourneeDetailsScreen'; // À créer si nécessaire
import { useAuth } from '../hooks/useAuth';
import { UserManagementScreen } from '../screens/superadmin/UserManagementScreen';
import { RoleManagementScreen } from '../screens/superadmin/RoleManagementScreen';
import { SiteManagementScreen } from '../screens/superadmin/SiteManagementScreen';
import { SettingsScreen } from '../screens/superadmin/SettingsScreen';
import { SuperadminDashboardScreen } from '../screens/superadmin/SuperadminDashboardScreen';
import { AgentDashboardScreen } from '../screens/agent/AgentDashboardScreen';
import { QRScannerScreen } from '../screens/agent/QRScannerScreen';
import { PresenceHistoryScreen } from '../screens/agent/PresenceHistoryScreen';
import { ValidateSiteScreen } from '../screens/controleur/ValidateSiteScreen';

const Stack = createStackNavigator();
const Tab = createBottomTabNavigator();
const Drawer = createDrawerNavigator();

// Stack pour les contrôleurs (au lieu de Tabs si vous voulez plus de flexibilité)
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
      options={{ title: 'Mes tournées' }}
    />
    <Stack.Screen 
      name="TourneeDetails" 
      component={TourneeDetailsScreen} 
      options={{ title: 'Détails de la tournée' }}
    />
    <Stack.Screen 
      name="PlanTournee" 
      component={PlanTourneeScreen} 
      options={{ title: 'Planifier une tournée' }}
    />
    <Stack.Screen 
      name="Profile" 
      component={ProfileScreen}
      options={{ title: 'Mon profil' }}
    />
    <Stack.Screen 
  name="ValidateSite" 
  component={ValidateSiteScreen} 
  options={{ title: 'Valider le site' }}
/>
  </Stack.Navigator>
);

// Navigation pour les contrôleurs (version Tabs si vous préférez)
const ControleurTabs = () => (
  <Tab.Navigator
    screenOptions={({ route }) => ({
      tabBarIcon: ({ focused, color, size }) => {
        let iconName = 'map';
        
        if (route.name === 'Carte') {
          iconName = focused ? 'map' : 'map-outline';
        } else if (route.name === 'Tournées') {
          iconName = 'format-list-bulleted';
        } else if (route.name === 'Profil') {
          iconName = focused ? 'account' : 'account-outline';
        }
        
        return <MaterialCommunityIcons name={iconName} size={size} color={color} />;
      },
      tabBarActiveTintColor: '#2c3e50',
      tabBarInactiveTintColor: 'gray',
    })}
  >
    <Tab.Screen 
      name="Carte" 
      component={MapScreen}
      options={{ 
        title: 'Carte',
      }}
    />
    <Tab.Screen 
      name="TourneeList" 
      component={TourneeListScreen}
      options={{ title: 'Tournées' }}
    />
    <Stack.Screen 
      name="PlanTournee" 
      component={PlanTourneeScreen} 
      options={{ title: 'Planifier une tournée' }}
    />
    <Stack.Screen 
      name="TourneeDetails" 
      component={TourneeDetailsScreen} 
      options={{ title: 'Détails de la tournée' }}
    />
    <Tab.Screen 
      name="Profil" 
      component={ProfileScreen}
      options={{ title: 'Profil' }}
    />
    <Stack.Screen 
  name="ValidateSite" 
  component={ValidateSiteScreen} 
  options={{ title: 'Valider le site' }}
/>
  </Tab.Navigator>
);

// Stack pour Superadmin
const SuperadminStack = () => (
  <Stack.Navigator>
    <Stack.Screen 
      name="SuperadminDashboard" 
      component={SuperadminDashboardScreen}
      options={{ title: 'Super Admin' }}
    />
    <Stack.Screen 
      name="UserManagement" 
      component={UserManagementScreen}
      options={{ title: 'Gestion des utilisateurs' }}
    />
    <Stack.Screen 
      name="RoleManagement" 
      component={RoleManagementScreen}
      options={{ title: 'Gestion des rôles' }}
    />
    <Stack.Screen 
      name="SiteManagement" 
      component={SiteManagementScreen}
      options={{ title: 'Gestion des sites' }}
    />
    <Stack.Screen 
      name="Settings" 
      component={SettingsScreen}
      options={{ title: 'Paramètres' }}
    />
    <Stack.Screen 
      name="Profile" 
      component={ProfileScreen}
      options={{ title: 'Mon profil' }}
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
      options={{ title: 'Validation présence' }}
    />
    <Stack.Screen 
      name="QRScanner" 
      component={QRScannerScreen}
      options={{ title: 'Scanner QR Code' }}
    />
    <Stack.Screen 
      name="PresenceHistory" 
      component={PresenceHistoryScreen}
      options={{ title: 'Historique des présences' }}
    />
    <Stack.Screen 
      name="Profile" 
      component={ProfileScreen}
      options={{ title: 'Mon profil' }}
    />
  </Stack.Navigator>
);

// Navigation pour les superviseurs
const SuperviseurDrawer = () => (
  <Drawer.Navigator>
    <Drawer.Screen 
      name="Dashboard" 
      component={DashboardScreen}
      options={{ title: 'Tableau de bord' }}
    />
    <Drawer.Screen 
      name="Rapports" 
      component={DashboardScreen}
      options={{ title: 'Rapports' }}
    />
    <Drawer.Screen 
      name="Paramètres" 
      component={ProfileScreen}
      options={{ title: 'Paramètres' }}
    />
  </Drawer.Navigator>
);

// Écran de chargement
const LoadingScreen = () => (
  <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
    <ActivityIndicator size="large" color="#2c3e50" />
  </View>
);

// Routeur principal basé sur les rôles
const MainRouter = () => {
  const { user } = useAuth();

  if (!user) {
    return <LoadingScreen />;
  }

  // Ordre important : du plus spécifique au plus général
  if (user.roles?.includes('ROLE_SUPERADMIN')) {
    return <SuperadminStack />;
  }
  if (user.roles?.includes('ROLE_SUPERVISEUR')) {
    return <SuperviseurDrawer />;
  }
  if (user.roles?.includes('ROLE_CONTROLEUR')) {
    return <ControleurTabs />; // ou <ControleurStack /> selon votre préférence
  }
  if (user.roles?.includes('ROLE_AGENT')) {
    return <AgentStack />;
  }
  
  return <LoadingScreen />;
};

// Navigation principale
export const AppNavigator = () => {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return <LoadingScreen />;
  }

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {!user ? (
          <Stack.Screen name="Login" component={LoginScreen} />
        ) : (
          <Stack.Screen name="Main" component={MainRouter} />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
};