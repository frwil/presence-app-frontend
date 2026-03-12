import { useState, useEffect } from 'react';
import * as LocalAuthentication from 'expo-local-authentication';
import * as Haptics from 'expo-haptics';

interface BiometryResult {
  success: boolean;
  error?: string;
  type?: string;
}

export const useBiometry = () => {
  const [isBiometricAvailable, setIsBiometricAvailable] = useState(false);
  const [biometricTypes, setBiometricTypes] = useState<string[]>([]);
  const [isAuthenticating, setIsAuthenticating] = useState(false);

  useEffect(() => {
    checkBiometricAvailability();
  }, []);

  const checkBiometricAvailability = async () => {
    try {
      const compatible = await LocalAuthentication.hasHardwareAsync();
      if (!compatible) {
        setIsBiometricAvailable(false);
        return;
      }

      const enrolled = await LocalAuthentication.isEnrolledAsync();
      setIsBiometricAvailable(enrolled);

      if (enrolled) {
        const types = await LocalAuthentication.supportedAuthenticationTypesAsync();
        const typeNames = types.map(type => {
          switch (type) {
            case LocalAuthentication.AuthenticationType.FINGERPRINT:
              return 'empreinte digitale';
            case LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION:
              return 'reconnaissance faciale';
            case LocalAuthentication.AuthenticationType.IRIS:
              return 'iris';
            default:
              return 'biométrie';
          }
        });
        setBiometricTypes(typeNames);
      }
    } catch (error) {
      console.error('Erreur vérification biométrique:', error);
      setIsBiometricAvailable(false);
    }
  };

  const authenticate = async (promptMessage?: string): Promise<BiometryResult> => {
    if (!isBiometricAvailable) {
      return {
        success: false,
        error: 'La biométrie n\'est pas disponible sur cet appareil',
      };
    }

    setIsAuthenticating(true);
    try {
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: promptMessage || 'Authentifiez-vous pour valider votre présence',
        fallbackLabel: 'Utiliser le code',
        cancelLabel: 'Annuler',
        disableDeviceFallback: false,
      });

      if (result.success) {
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        return {
          success: true,
          type: biometricTypes[0],
        };
      } else {
        return {
          success: false,
          error: result.error || 'Authentification échouée',
        };
      }
    } catch (error) {
      return {
        success: false,
        error: 'Erreur lors de l\'authentification',
      };
    } finally {
      setIsAuthenticating(false);
    }
  };

  return {
    isBiometricAvailable,
    biometricTypes,
    isAuthenticating,
    authenticate,
    checkBiometricAvailability,
  };
};