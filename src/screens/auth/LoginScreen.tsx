// mobile/src/screens/auth/LoginScreen.tsx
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
} from 'react-native-paper';
import { useForm, Controller } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { useBiometry } from '../../hooks/useBiometry';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useDispatch } from 'react-redux';
import { AppDispatch } from '../../store';
import { login } from '../../store/slices/authSlice';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useOfflineSync } from '../../hooks/useOfflineSync';
import { offlineAuth } from '../../services/OfflineAuthService';
import { syncService } from '../../services/AdvancedSyncService';
import * as Crypto from 'expo-crypto';

interface LoginFormData {
  email: string;
  password: string;
}

const schema = yup.object({
  email: yup.string().email('Email invalide').required('Email requis'),
  password: yup.string().min(6, 'Mot de passe trop court').required('Mot de passe requis'),
});

interface Props {
  navigation: any;
}

export const LoginScreen = ({ navigation }: Props) => {
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [serverUrl, setServerUrl] = useState<string | null>(null);
  const [offlineMode, setOfflineMode] = useState(false);
  const [savedCredentials, setSavedCredentials] = useState(false);
  const { isBiometricAvailable, authenticate } = useBiometry();
  const { isConnected, sync } = useOfflineSync();
  const dispatch = useDispatch<AppDispatch>();

  useEffect(() => {
    loadServerUrl();
    checkSavedCredentials();
  }, []);

  const loadServerUrl = async () => {
    const url = await AsyncStorage.getItem('serverUrl');
    setServerUrl(url);
  };

  const checkSavedCredentials = async () => {
    const credentials = await offlineAuth.getCachedCredentials();
    setSavedCredentials(credentials.length > 0);
  };

  const handleReconfigure = () => {
    navigation.navigate('ServerConfig');
  };

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormData>({
    resolver: yupResolver(schema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const onSubmit = async (data: LoginFormData) => {
    setLoading(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    
    try {
      if (isConnected) {
        // ✅ Mode en ligne: authentification normale
        setOfflineMode(false);
        await dispatch(login({
          email: data.email,
          password: data.password
        })).unwrap();
        
        // Sauvegarder les identifiants en cache pour le hors ligne
        const passwordHash = await Crypto.digestStringAsync(
          Crypto.CryptoDigestAlgorithm.SHA256,
          data.password
        );
        
        // Récupérer le token depuis le store
        const token = await AsyncStorage.getItem('@auth_token');
        const refreshToken = await AsyncStorage.getItem('@refresh_token');
        const userStr = await AsyncStorage.getItem('@user');
        const user = userStr ? JSON.parse(userStr) : null;
        
        if (token && user) {
          await offlineAuth.cacheCredentials({
            email: data.email,
            passwordHash,
            userId: user.id,
            roles: user.roles || [],
            token,
            refreshToken: refreshToken || '',
            expiresAt: new Date(Date.now() + 3600000).toISOString(),
            lastLogin: new Date().toISOString(),
          });
        }
        
        // Synchroniser les données après connexion
        try {
          await sync();
        } catch (syncError) {
          console.warn('Erreur synchronisation initiale:', syncError);
        }
        
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        
      } else {
        // ✅ Mode hors ligne: tentative de connexion hors ligne
        setOfflineMode(true);
        const session = await offlineAuth.offlineLogin(data.email, data.password);
        
        if (session) {
          // Stocker la session dans le store Redux
          dispatch({
            type: 'auth/setOfflineSession',
            payload: session,
          });
          
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          
          Alert.alert(
            'Mode hors ligne',
            'Vous êtes connecté en mode hors ligne. Les données seront synchronisées automatiquement lorsque la connexion sera rétablie.',
            [{ text: 'OK' }]
          );
        } else {
          throw new Error('Identifiants non trouvés localement. Connectez-vous d\'abord en ligne.');
        }
      }
      
      navigation.replace('Main');
      
    } catch (error: any) {
      console.error('Erreur login:', error);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      
      const errorMessage = error.message || 'Email ou mot de passe incorrect';
      
      if (!isConnected && errorMessage.includes('localement')) {
        Alert.alert(
          'Connexion hors ligne impossible',
          'Aucun compte trouvé localement. Connectez-vous d\'abord en ligne pour activer le mode hors ligne.',
          [
            { text: 'Annuler', style: 'cancel' },
            { text: 'Configurer le serveur', onPress: handleReconfigure },
          ]
        );
      } else {
        Alert.alert(
          offlineMode ? 'Connexion hors ligne' : 'Erreur de connexion',
          errorMessage
        );
      }
    } finally {
      setLoading(false);
      setOfflineMode(false);
    }
  };

  const handleBiometricLogin = async () => {
    const result = await authenticate('Connectez-vous avec votre empreinte');
    if (result.success) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      
      // Récupérer le dernier utilisateur connecté
      const lastUser = await AsyncStorage.getItem('@last_user');
      if (lastUser) {
        const user = JSON.parse(lastUser);
        if (isConnected) {
          // En ligne: authentification normale avec le token stocké
          const token = await AsyncStorage.getItem('@auth_token');
          if (token) {
            navigation.replace('Main');
          } else {
            Alert.alert('Session expirée', 'Veuillez vous reconnecter manuellement');
          }
        } else {
          // Hors ligne: utiliser la session stockée
          const session = await offlineAuth.getCurrentSession();
          if (session) {
            navigation.replace('Main');
          } else {
            Alert.alert('Mode hors ligne', 'Aucune session trouvée. Connectez-vous d\'abord en ligne.');
          }
        }
      } else {
        Alert.alert('Information', 'Aucune session précédente trouvée');
      }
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
            <MaterialCommunityIcons name="shield-account" size={100} color="white" />
            <Text style={styles.appName}>Présence Pro</Text>
            
            {/* Indicateur de connexion */}
            <View style={styles.connectionStatus}>
              <MaterialCommunityIcons 
                name={isConnected ? "wifi" : "wifi-off"} 
                size={14} 
                color={isConnected ? "#27ae60" : "#e74c3c"} 
              />
              <Text style={styles.connectionText}>
                {isConnected ? "Connecté" : "Mode hors ligne"}
              </Text>
            </View>
            
            {serverUrl && (
              <View style={styles.serverInfo}>
                <Text style={styles.serverUrl}>{serverUrl}</Text>
                <Button
                  mode="text"
                  onPress={handleReconfigure}
                  compact
                  textColor="white"
                  icon="pencil"
                >
                  Modifier
                </Button>
              </View>
            )}
          </View>

          <View style={styles.formContainer}>
            {/* Indicateur mode hors ligne */}
            {!isConnected && (
              <View style={styles.offlineWarning}>
                <MaterialCommunityIcons name="alert-circle" size={20} color="#f39c12" />
                <Text style={styles.offlineWarningText}>
                  Mode hors ligne - Connexion avec identifiants en cache
                </Text>
              </View>
            )}
            
            <Controller
              control={control}
              name="email"
              render={({ field: { onChange, value } }) => (
                <TextInput
                  label="Email"
                  value={value}
                  onChangeText={onChange}
                  error={!!errors.email}
                  mode="outlined"
                  style={styles.input}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  left={<TextInput.Icon icon="email" />}
                />
              )}
            />
            {errors.email && (
              <HelperText type="error" visible={!!errors.email}>
                {errors.email.message}
              </HelperText>
            )}

            <Controller
              control={control}
              name="password"
              render={({ field: { onChange, value } }) => (
                <TextInput
                  label="Mot de passe"
                  value={value}
                  onChangeText={onChange}
                  error={!!errors.password}
                  mode="outlined"
                  style={styles.input}
                  secureTextEntry={!showPassword}
                  left={<TextInput.Icon icon="lock" />}
                  right={
                    <TextInput.Icon
                      icon={showPassword ? 'eye-off' : 'eye'}
                      onPress={() => setShowPassword(!showPassword)}
                    />
                  }
                />
              )}
            />
            {errors.password && (
              <HelperText type="error" visible={!!errors.password}>
                {errors.password.message}
              </HelperText>
            )}

            <Button
              mode="contained"
              onPress={handleSubmit(onSubmit)}
              style={styles.button}
              loading={loading}
              disabled={loading}
              textColor="#ffffff"
            >
              {!isConnected && savedCredentials ? 'Se connecter (hors ligne)' : 'Se connecter'}
            </Button>

            {isBiometricAvailable && (
              <Button
                mode="outlined"
                onPress={handleBiometricLogin}
                style={styles.biometricButton}
                icon="fingerprint"
                textColor="#2c3e50"
              >
                Connexion biométrique
              </Button>
            )}

            <Button
              mode="text"
              onPress={() => navigation.navigate('ForgotPassword')}
              style={styles.forgotButton}
              textColor="#2c3e50"
            >
              Mot de passe oublié ?
            </Button>
            
            {!isConnected && !savedCredentials && (
              <View style={styles.firstLoginHint}>
                <MaterialCommunityIcons name="information" size={16} color="#e74c3c" />
                <Text style={styles.firstLoginHintText}>
                  Première connexion ? Connectez-vous d'abord en ligne pour activer le mode hors ligne.
                </Text>
              </View>
            )}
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
    fontSize: 28,
    fontWeight: 'bold',
    color: 'white',
    marginTop: 10,
    textAlign: 'center',
  },
  connectionStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    backgroundColor: 'rgba(0,0,0,0.3)',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 20,
  },
  connectionText: {
    color: 'white',
    fontSize: 12,
    marginLeft: 6,
  },
  serverInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 15,
    paddingVertical: 5,
    borderRadius: 20,
  },
  serverUrl: {
    color: 'white',
    fontSize: 12,
    marginRight: 10,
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
  button: {
    marginTop: 16,
    paddingVertical: 8,
    backgroundColor: '#2c3e50',
  },
  biometricButton: {
    marginTop: 12,
    borderColor: '#2c3e50',
  },
  forgotButton: {
    marginTop: 8,
  },
  offlineWarning: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff3e0',
    padding: 10,
    borderRadius: 8,
    marginBottom: 16,
  },
  offlineWarningText: {
    fontSize: 12,
    color: '#f39c12',
    marginLeft: 8,
    flex: 1,
  },
  firstLoginHint: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 16,
    padding: 10,
    backgroundColor: '#ffebee',
    borderRadius: 8,
  },
  firstLoginHintText: {
    fontSize: 11,
    color: '#e74c3c',
    marginLeft: 8,
    flex: 1,
  },
});