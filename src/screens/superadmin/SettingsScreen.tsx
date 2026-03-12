// mobile/src/screens/superadmin/SettingsScreen.tsx
import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  Alert,
} from 'react-native';
import {
  Text,
  Card,
  Button,
  List,
  Switch,
  Divider,
  Dialog,
  Portal,
  TextInput,
} from 'react-native-paper';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import * as Updates from 'expo-updates';
import { File, Directory, Paths } from 'expo-file-system'; // ✅ Nouvelle API
import * as Sharing from 'expo-sharing';

export const SettingsScreen = ({ navigation }: any) => {
  const [settings, setSettings] = useState({
    appName: 'Présence Pro',
    companyName: 'Ma Société',
    language: 'fr',
    theme: 'light',
    notifications: true,
    locationTracking: true,
    biometricAuth: true,
    offlineMode: true,
    syncInterval: 15,
    dataRetention: 30,
  });

  const [dialogVisible, setDialogVisible] = useState(false);
  const [dialogType, setDialogType] = useState<string>('');
  const [tempValue, setTempValue] = useState<string>('');
  const [appInfo, setAppInfo] = useState({
    version: '1.0.0',
    buildNumber: '100',
    environment: 'production',
    apiUrl: 'https://api.presence-pro.fr',
  });

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    // Charger les paramètres depuis AsyncStorage ou API
    // Simulation
  };

  const handleSaveSetting = () => {
    if (dialogType === 'appName' && tempValue) {
      setSettings({ ...settings, appName: tempValue });
    } else if (dialogType === 'companyName' && tempValue) {
      setSettings({ ...settings, companyName: tempValue });
    } else if (dialogType === 'syncInterval') {
      const interval = parseInt(tempValue);
      if (interval > 0 && interval <= 60) {
        setSettings({ ...settings, syncInterval: interval });
      } else {
        Alert.alert('Erreur', 'L\'intervalle doit être entre 1 et 60 minutes');
        return;
      }
    } else if (dialogType === 'dataRetention') {
      const days = parseInt(tempValue);
      if (days > 0 && days <= 365) {
        setSettings({ ...settings, dataRetention: days });
      } else {
        Alert.alert('Erreur', 'La durée doit être entre 1 et 365 jours');
        return;
      }
    }

    setDialogVisible(false);
    Alert.alert('Succès', 'Paramètre mis à jour');
  };

  const handleExportData = async () => {
    try {
      // ✅ Utilisation de la nouvelle API avec Paths et File
      const documentDir = Paths.document;
      
      if (!documentDir) {
        Alert.alert('Erreur', 'Impossible d\'accéder au répertoire de documents');
        return;
      }

      const fileName = `export_settings_${Date.now()}.json`;
      const file = new File(Paths.document, fileName);
      
      // Écrire les données
      const data = JSON.stringify(settings, null, 2);
      await file.write(data);
      
      // Vérifier que le fichier existe
      if (await file.exists) {
        if (await Sharing.isAvailableAsync()) {
          await Sharing.shareAsync(file.uri);
        } else {
          Alert.alert('Info', 'Le partage n\'est pas disponible sur cet appareil');
        }
      }
    } catch (error) {
      console.error('Erreur export:', error);
      Alert.alert('Erreur', 'Impossible d\'exporter les données');
    }
  };

  const handleResetSettings = () => {
    Alert.alert(
      'Confirmation',
      'Voulez-vous vraiment réinitialiser tous les paramètres ?',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Réinitialiser',
          style: 'destructive',
          onPress: () => {
            setSettings({
              appName: 'Présence Pro',
              companyName: 'Ma Société',
              language: 'fr',
              theme: 'light',
              notifications: true,
              locationTracking: true,
              biometricAuth: true,
              offlineMode: true,
              syncInterval: 15,
              dataRetention: 30,
            });
            Alert.alert('Succès', 'Paramètres réinitialisés');
          },
        },
      ]
    );
  };

  const handleCheckForUpdates = async () => {
    try {
      if (__DEV__) {
        Alert.alert('Info', 'Mode développement - mise à jour non disponible');
        return;
      }

      const update = await Updates.checkForUpdateAsync();
      if (update.isAvailable) {
        Alert.alert(
          'Mise à jour disponible',
          'Une nouvelle version est disponible. Voulez-vous la télécharger ?',
          [
            { text: 'Plus tard', style: 'cancel' },
            {
              text: 'Mettre à jour',
              onPress: async () => {
                await Updates.fetchUpdateAsync();
                await Updates.reloadAsync();
              },
            },
          ]
        );
      } else {
        Alert.alert('À jour', 'Vous utilisez la dernière version');
      }
    } catch (error) {
      Alert.alert('Erreur', 'Impossible de vérifier les mises à jour');
    }
  };

  const showSettingDialog = (type: string, currentValue: string | number) => {
    setDialogType(type);
    setTempValue(currentValue.toString());
    setDialogVisible(true);
  };

  const getDialogTitle = () => {
    switch (dialogType) {
      case 'appName': return 'Nom de l\'application';
      case 'companyName': return 'Nom de la société';
      case 'syncInterval': return 'Intervalle de synchronisation (minutes)';
      case 'dataRetention': return 'Durée de conservation (jours)';
      default: return 'Modifier';
    }
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <MaterialCommunityIcons name="cog" size={60} color="#2c3e50" />
        <Text style={styles.title}>Paramètres</Text>
        <Text style={styles.subtitle}>Configuration de l'application</Text>
      </View>

      <Card style={styles.card}>
        <Card.Title title="Informations générales" />
        <Card.Content>
          <List.Item
            title="Nom de l'application"
            description={settings.appName}
            left={props => <List.Icon {...props} icon="apps" />}
            right={props => (
              <Button onPress={() => showSettingDialog('appName', settings.appName)}>
                Modifier
              </Button>
            )}
          />
          <Divider />
          <List.Item
            title="Nom de la société"
            description={settings.companyName}
            left={props => <List.Icon {...props} icon="domain" />}
            right={props => (
              <Button onPress={() => showSettingDialog('companyName', settings.companyName)}>
                Modifier
              </Button>
            )}
          />
          <Divider />
          <List.Item
            title="Langue"
            description={settings.language === 'fr' ? 'Français' : 'English'}
            left={props => <List.Icon {...props} icon="translate" />}
            right={props => (
              <Button onPress={() => {}}>Modifier</Button>
            )}
          />
          <Divider />
          <List.Item
            title="Thème"
            description={settings.theme === 'light' ? 'Clair' : 'Sombre'}
            left={props => <List.Icon {...props} icon="theme-light-dark" />}
            right={props => (
              <Button onPress={() => {}}>Modifier</Button>
            )}
          />
        </Card.Content>
      </Card>

      <Card style={styles.card}>
        <Card.Title title="Fonctionnalités" />
        <Card.Content>
          <List.Item
            title="Notifications"
            description="Recevoir des notifications"
            left={props => <List.Icon {...props} icon="bell" />}
            right={() => (
              <Switch
                value={settings.notifications}
                onValueChange={(value) => setSettings({ ...settings, notifications: value })}
                color="#2c3e50"
              />
            )}
          />
          <Divider />
          <List.Item
            title="Suivi de position"
            description="Activer le GPS en arrière-plan"
            left={props => <List.Icon {...props} icon="crosshairs-gps" />}
            right={() => (
              <Switch
                value={settings.locationTracking}
                onValueChange={(value) => setSettings({ ...settings, locationTracking: value })}
                color="#2c3e50"
              />
            )}
          />
          <Divider />
          <List.Item
            title="Authentification biométrique"
            description="Utiliser empreinte / FaceID"
            left={props => <List.Icon {...props} icon="fingerprint" />}
            right={() => (
              <Switch
                value={settings.biometricAuth}
                onValueChange={(value) => setSettings({ ...settings, biometricAuth: value })}
                color="#2c3e50"
              />
            )}
          />
          <Divider />
          <List.Item
            title="Mode hors-ligne"
            description="Travailler sans connexion"
            left={props => <List.Icon {...props} icon="wifi-off" />}
            right={() => (
              <Switch
                value={settings.offlineMode}
                onValueChange={(value) => setSettings({ ...settings, offlineMode: value })}
                color="#2c3e50"
              />
            )}
          />
        </Card.Content>
      </Card>

      <Card style={styles.card}>
        <Card.Title title="Synchronisation" />
        <Card.Content>
          <List.Item
            title="Intervalle de synchro"
            description={`${settings.syncInterval} minutes`}
            left={props => <List.Icon {...props} icon="sync" />}
            right={props => (
              <Button onPress={() => showSettingDialog('syncInterval', settings.syncInterval)}>
                Modifier
              </Button>
            )}
          />
          <Divider />
          <List.Item
            title="Conservation des données"
            description={`${settings.dataRetention} jours`}
            left={props => <List.Icon {...props} icon="database" />}
            right={props => (
              <Button onPress={() => showSettingDialog('dataRetention', settings.dataRetention)}>
                Modifier
              </Button>
            )}
          />
          <Divider />
          <List.Item
            title="Exporter les données"
            description="Sauvegarder la configuration"
            left={props => <List.Icon {...props} icon="export" />}
            right={props => (
              <Button onPress={handleExportData}>
                Exporter
              </Button>
            )}
          />
        </Card.Content>
      </Card>

      <Card style={styles.card}>
        <Card.Title title="Informations système" />
        <Card.Content>
          <List.Item
            title="Version"
            description={appInfo.version}
            left={props => <List.Icon {...props} icon="tag" />}
          />
          <Divider />
          <List.Item
            title="Build"
            description={appInfo.buildNumber}
            left={props => <List.Icon {...props} icon="counter" />}
          />
          <Divider />
          <List.Item
            title="Environnement"
            description={appInfo.environment}
            left={props => <List.Icon {...props} icon="cloud" />}
          />
          <Divider />
          <List.Item
            title="URL API"
            description={appInfo.apiUrl}
            left={props => <List.Icon {...props} icon="api" />}
          />
          <Divider />
          <List.Item
            title="Vérifier les mises à jour"
            description="Rechercher une nouvelle version"
            left={props => <List.Icon {...props} icon="update" />}
            right={props => (
              <Button onPress={handleCheckForUpdates}>
                Vérifier
              </Button>
            )}
          />
        </Card.Content>
      </Card>

      <Card style={[styles.card, styles.dangerCard]}>
        <Card.Title title="Zone de danger" titleStyle={styles.dangerTitle} />
        <Card.Content>
          <Button
            mode="outlined"
            onPress={handleResetSettings}
            style={styles.dangerButton}
            textColor="#e74c3c"
            icon="restore"
          >
            Réinitialiser tous les paramètres
          </Button>
        </Card.Content>
      </Card>

      <Portal>
        <Dialog visible={dialogVisible} onDismiss={() => setDialogVisible(false)}>
          <Dialog.Title>{getDialogTitle()}</Dialog.Title>
          <Dialog.Content>
            <TextInput
              value={tempValue}
              onChangeText={setTempValue}
              mode="outlined"
              keyboardType={dialogType.includes('Interval') || dialogType.includes('Retention') ? 'numeric' : 'default'}
            />
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setDialogVisible(false)}>Annuler</Button>
            <Button onPress={handleSaveSetting}>Enregistrer</Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    alignItems: 'center',
    padding: 30,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginTop: 10,
    color: '#2c3e50',
  },
  subtitle: {
    fontSize: 14,
    color: '#666',
    marginTop: 5,
  },
  card: {
    margin: 16,
    marginTop: 8,
    marginBottom: 8,
    borderRadius: 12,
    elevation: 2,
  },
  dangerCard: {
    borderColor: '#e74c3c',
    borderWidth: 1,
    marginBottom: 30,
  },
  dangerTitle: {
    color: '#e74c3c',
  },
  dangerButton: {
    borderColor: '#e74c3c',
  },
});