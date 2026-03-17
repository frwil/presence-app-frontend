// mobile/src/screens/auth/ServerConfigScreen.tsx
import React, { useState } from 'react';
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
} from 'react-native-paper';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { LinearGradient } from 'expo-linear-gradient';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import { testApiConnection, setBaseUrl } from '../../services/api';
import { useNavigation, StackActions } from '@react-navigation/native'; // ✅ Ajouter StackActions

interface ServerConfigScreenProps {
  onConfigured?: () => void;
}

export const ServerConfigScreen = ({ onConfigured }: ServerConfigScreenProps) => {
  const [serverUrl, setServerUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  const navigation = useNavigation(); // ✅ Typage implicite

  const validateUrl = (url: string) => {
    // Ajouter https:// si manquant
    let formattedUrl = url.trim();
    if (!formattedUrl.startsWith('http://') && !formattedUrl.startsWith('https://')) {
      formattedUrl = 'https://' + formattedUrl;
    }
    // Enlever le trailing slash
    if (formattedUrl.endsWith('/')) {
      formattedUrl = formattedUrl.slice(0, -1);
    }
    return formattedUrl;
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
      // Tester la connexion
      const isConnected = await testApiConnection(formattedUrl);
      
      if (isConnected) {
        // Sauvegarder l'URL
        await AsyncStorage.setItem('serverUrl', formattedUrl+'/api');
        
        // Mettre à jour l'instance API
        setBaseUrl(formattedUrl);
        
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        
        // ✅ Afficher un message de succès
        Alert.alert(
          'Configuration réussie',
          'Le serveur a été configuré avec succès. Vous allez être redirigé vers la page de connexion.',
          [
            {
              text: 'OK',
              onPress: () => {
                // ✅ Appeler onConfigured si fourni
                if (onConfigured) {
                  onConfigured();
                  navigation.dispatch(StackActions.replace('Login'));
                } else {
                  // ✅ Utiliser StackActions pour remplacer l'écran
                  navigation.dispatch(StackActions.replace('Login'));
                }
              }
            }
          ]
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

  const handleTest = async () => {
    if (!serverUrl.trim()) {
      setError('Veuillez entrer l\'adresse du serveur');
      return;
    }

    const formattedUrl = validateUrl(serverUrl);
    setLoading(true);
    setError('');

    try {
      const isConnected = await testApiConnection(formattedUrl);
      
      if (isConnected) {
        Alert.alert('Succès', 'Connexion au serveur établie !');
      } else {
        setError('Impossible de joindre le serveur');
      }
    } catch (error) {
      setError('Erreur de connexion');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <LinearGradient
        colors={['#2c3e50', '#3498db']}
        style={styles.gradient}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.logoContainer}>
            <MaterialCommunityIcons name="server-network" size={100} color="white" />
            <Text style={styles.appName}>Configuration serveur</Text>
            <Text style={styles.subtitle}>
              Entrez l'adresse de votre serveur API
            </Text>
          </View>

          <View style={styles.formContainer}>
            <TextInput
              label="Adresse du serveur"
              value={serverUrl}
              onChangeText={(text) => {
                setServerUrl(text);
                setError('');
              }}
              mode="outlined"
              style={styles.input}
              placeholder="ex: api.votreserveur.com"
              left={<TextInput.Icon icon="web" />}
              right={serverUrl ? <TextInput.Icon icon="close" onPress={() => setServerUrl('')} /> : null}
              autoCapitalize="none"
              autoCorrect={false}
            />
            
            <HelperText type="info" visible={true}>
              Exemples: 192.168.1.100:8000, monapi.com, https://api.example.com
            </HelperText>

            {error ? (
              <Text style={styles.errorText}>{error}</Text>
            ) : null}

            <View style={styles.buttonContainer}>
              <Button
                mode="outlined"
                onPress={handleTest}
                style={styles.testButton}
                disabled={loading}
                icon="wifi"
              >
                Tester
              </Button>
              
              <Button
                mode="contained"
                onPress={handleSave}
                style={styles.saveButton}
                loading={loading}
                disabled={loading}
                icon="content-save"
              >
                Configurer
              </Button>
            </View>

            <Text style={styles.note}>
              Une erreur 401 (non autorisé) est normale à cette étape.
              Cela confirme que le serveur est accessible.
            </Text>
          </View>
        </ScrollView>
      </LinearGradient>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  gradient: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 20,
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: 40,
  },
  appName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: 'white',
    marginTop: 10,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
    marginTop: 5,
    textAlign: 'center',
  },
  formContainer: {
    backgroundColor: 'white',
    borderRadius: 15,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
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
  errorText: {
    color: '#e74c3c',
    fontSize: 14,
    marginTop: 8,
    textAlign: 'center',
  },
  note: {
    marginTop: 20,
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
    fontStyle: 'italic',
  },
});