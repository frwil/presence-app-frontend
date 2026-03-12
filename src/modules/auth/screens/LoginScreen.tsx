import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert,
} from 'react-native';
import { TextInput, Button, Text, Surface, ActivityIndicator } from 'react-native-paper';
import { useDispatch, useSelector } from 'react-redux';
import * as LocalAuthentication from 'expo-local-authentication';
import * as Haptics from 'expo-haptics';
import { login, loginWithBiometric, setBiometricEnabled } from '../../../store/slices/authSlice';
import { AppDispatch, RootState } from '../../../store';

export const LoginScreen = ({ navigation }: any) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isBiometricSupported, setIsBiometricSupported] = useState(false);
  
  const dispatch = useDispatch<AppDispatch>();
  const { isLoading, error, isBiometricEnabled } = useSelector(
    (state: RootState) => state.auth
  );

  useEffect(() => {
    checkBiometricSupport();
  }, []);

  useEffect(() => {
    if (error) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert('Erreur', error);
    }
  }, [error]);

  const checkBiometricSupport = async () => {
    const compatible = await LocalAuthentication.hasHardwareAsync();
    const enrolled = await LocalAuthentication.isEnrolledAsync();
    setIsBiometricSupported(compatible && enrolled);
  };

  const handleBiometricLogin = async () => {
    try {
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: 'Authentifiez-vous pour continuer',
        cancelLabel: 'Annuler',
        disableDeviceFallback: false,
      });

      if (result.success) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        dispatch(loginWithBiometric());
      }
    } catch (error) {
      console.error('Biometric error:', error);
    }
  };

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert('Erreur', 'Veuillez remplir tous les champs');
      return;
    }

    dispatch(login({ email, password }));
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        <Surface style={styles.surface} elevation={4}>
          <Text variant="headlineMedium" style={styles.title}>
            Sécurité Présence
          </Text>
          
          <Text variant="bodyLarge" style={styles.subtitle}>
            Application de suivi des présences
          </Text>

          <TextInput
            label="Email"
            value={email}
            onChangeText={setEmail}
            mode="outlined"
            keyboardType="email-address"
            autoCapitalize="none"
            style={styles.input}
            left={<TextInput.Icon icon="email" />}
          />

          <TextInput
            label="Mot de passe"
            value={password}
            onChangeText={setPassword}
            mode="outlined"
            secureTextEntry={!showPassword}
            style={styles.input}
            left={<TextInput.Icon icon="lock" />}
            right={
              <TextInput.Icon
                icon={showPassword ? 'eye-off' : 'eye'}
                onPress={() => setShowPassword(!showPassword)}
              />
            }
          />

          <Button
            mode="contained"
            onPress={handleLogin}
            style={styles.button}
            disabled={isLoading}
          >
            {isLoading ? <ActivityIndicator color="white" /> : 'Se connecter'}
          </Button>

          {isBiometricSupported && (
            <>
              <Text variant="bodySmall" style={styles.orText}>
                ou
              </Text>
              
              <Button
                mode="outlined"
                onPress={handleBiometricLogin}
                style={styles.biometricButton}
                icon="fingerprint"
                disabled={isLoading}
              >
                Connexion biométrique
              </Button>

              <View style={styles.biometricOption}>
                <Text variant="bodySmall">
                  Activer la connexion biométrique automatique
                </Text>
                <Button
                  mode={isBiometricEnabled ? 'contained' : 'outlined'}
                  onPress={() => dispatch(setBiometricEnabled(!isBiometricEnabled))}
                  compact
                >
                  {isBiometricEnabled ? 'Activé' : 'Désactivé'}
                </Button>
              </View>
            </>
          )}

          <Button
            mode="text"
            onPress={() => navigation.navigate('ForgotPassword')}
            style={styles.forgotButton}
          >
            Mot de passe oublié ?
          </Button>
        </Surface>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  scrollContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 20,
  },
  surface: {
    padding: 20,
    borderRadius: 10,
    backgroundColor: 'white',
  },
  title: {
    textAlign: 'center',
    marginBottom: 10,
    color: '#2c3e50',
    fontWeight: 'bold',
  },
  subtitle: {
    textAlign: 'center',
    marginBottom: 30,
    color: '#7f8c8d',
  },
  input: {
    marginBottom: 15,
  },
  button: {
    marginTop: 10,
    paddingVertical: 8,
  },
  biometricButton: {
    marginTop: 10,
    borderColor: '#3498db',
  },
  orText: {
    textAlign: 'center',
    marginVertical: 15,
    color: '#95a5a6',
  },
  biometricOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 20,
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: '#ecf0f1',
  },
  forgotButton: {
    marginTop: 15,
  },
});