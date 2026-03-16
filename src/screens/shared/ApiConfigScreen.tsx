// mobile/src/screens/shared/ApiConfigScreen.tsx
import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert,
} from 'react-native';
import {
  TextInput,
  Button,
  Text,
  ActivityIndicator,
  HelperText,
  Card,
} from 'react-native-paper';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import { testApiConnection, setBaseUrl } from '../../services/api';

export const ApiConfigScreen = ({ navigation }: any) => {
  const [serverUrl, setServerUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [testing, setTesting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    loadCurrentUrl();
  }, []);

  const loadCurrentUrl = async () => {
    const url = await AsyncStorage.getItem('serverUrl');
    if (url) {
      setServerUrl(url);
    }
  };

  const validateUrl = (url: string) => {
    let formattedUrl = url.trim();
    if (!formattedUrl.startsWith('http://') && !formattedUrl.startsWith('https://')) {
      formattedUrl = 'https://' + formattedUrl;
    }
    if (formattedUrl.endsWith('/')) {
      formattedUrl = formattedUrl.slice(0, -1);
    }
    return formattedUrl;
  };

  const handleTest = async () => {
    if (!serverUrl.trim()) {
      setError('Veuillez entrer l\'adresse du serveur');
      return;
    }

    const formattedUrl = validateUrl(serverUrl);
    setTesting(true);
    setError('');
    setSuccess(false);

    try {
      const isConnected = await testApiConnection(formattedUrl);
      
      if (isConnected) {
        setSuccess(true);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        Alert.alert('Succès', 'Connexion au serveur établie !');
      } else {
        setError('Impossible de joindre le serveur');
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      }
    } catch (error) {
      setError('Erreur de connexion');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setTesting(false);
    }
  };

  const handleSave = async () => {
    if (!serverUrl.trim()) {
      setError('Veuillez entrer l\'adresse du serveur');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }

    const formattedUrl = validateUrl(serverUrl);
    setLoading(true);
    setError('');

    try {
      const isConnected = await testApiConnection(formattedUrl);
      
      if (isConnected) {
        await AsyncStorage.setItem('serverUrl', formattedUrl);
        setBaseUrl(formattedUrl);
        
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        Alert.alert(
          'Succès',
          'Configuration sauvegardée !',
          [{ text: 'OK', onPress: () => navigation.goBack() }]
        );
      } else {
        setError('Impossible de joindre le serveur. Vérifiez l\'adresse.');
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      }
    } catch (error) {
      setError('Erreur de connexion au serveur');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView contentContainerStyle={styles.content}>
        <Card style={styles.card}>
          <Card.Content>
            <View style={styles.iconContainer}>
              <MaterialCommunityIcons name="server-network" size={60} color="#2c3e50" />
            </View>
            
            <Text style={styles.title}>Configuration du serveur API</Text>
            
            <TextInput
              label="Adresse du serveur"
              value={serverUrl}
              onChangeText={(text) => {
                setServerUrl(text);
                setError('');
                setSuccess(false);
              }}
              mode="outlined"
              style={styles.input}
              placeholder="ex: api.votreserveur.com"
              left={<TextInput.Icon icon="web" />}
              right={serverUrl ? (
                <TextInput.Icon icon="close" onPress={() => setServerUrl('')} />
              ) : null}
              autoCapitalize="none"
              autoCorrect={false}
            />
            
            <HelperText type="info" visible={true}>
              Exemples: 192.168.1.100:8000, monapi.com, https://api.example.com
            </HelperText>

            {error ? (
              <Text style={styles.errorText}>{error}</Text>
            ) : null}

            {success ? (
              <Text style={styles.successText}>✓ Serveur accessible</Text>
            ) : null}

            <View style={styles.buttonContainer}>
              <Button
                mode="outlined"
                onPress={handleTest}
                style={styles.testButton}
                loading={testing}
                disabled={loading || testing}
                icon="wifi"
              >
                Tester
              </Button>
              
              <Button
                mode="contained"
                onPress={handleSave}
                style={styles.saveButton}
                loading={loading}
                disabled={loading || testing}
                icon="content-save"
              >
                Sauvegarder
              </Button>
            </View>

            <Text style={styles.note}>
              Une erreur 401 (non autorisé) est normale lors du test. 
              Cela confirme que le serveur est accessible.
            </Text>
          </Card.Content>
        </Card>

        <Button
          mode="text"
          onPress={() => navigation.goBack()}
          style={styles.cancelButton}
        >
          Annuler
        </Button>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    borderRadius: 15,
    elevation: 4,
    padding: 10,
  },
  iconContainer: {
    alignItems: 'center',
    marginBottom: 20,
  },
  title: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#2c3e50',
    textAlign: 'center',
    marginBottom: 20,
  },
  input: {
    marginBottom: 8,
    backgroundColor: 'white',
  },
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 16,
    gap: 10,
  },
  testButton: {
    flex: 1,
    borderColor: '#2c3e50',
  },
  saveButton: {
    flex: 1,
    backgroundColor: '#2c3e50',
  },
  cancelButton: {
    marginTop: 16,
  },
  errorText: {
    color: '#e74c3c',
    fontSize: 14,
    marginTop: 8,
    textAlign: 'center',
  },
  successText: {
    color: '#27ae60',
    fontSize: 14,
    marginTop: 8,
    textAlign: 'center',
    fontWeight: 'bold',
  },
  note: {
    marginTop: 20,
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
    fontStyle: 'italic',
  },
});