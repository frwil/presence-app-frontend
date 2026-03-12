import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  Alert,
  Platform,
} from 'react-native';
import {
  Text,
  Button,
  Surface,
  ActivityIndicator,
  Chip,
  Card,
  Title,
  Paragraph,
} from 'react-native-paper';
import * as LocalAuthentication from 'expo-local-authentication';
import * as Location from 'expo-location';
import Signature from 'react-native-signature-canvas';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useDispatch, useSelector } from 'react-redux';
import { AppDispatch, RootState } from '../../../store';
import { validatePresence } from '../../../store/slices/presenceSlice';
import * as Haptics from 'expo-haptics';

interface Props {
  route: any;
  navigation: any;
}

export const PresenceValidationScreen = ({ route, navigation }: Props) => {
  const { presenceId, site } = route.params;
  const [step, setStep] = useState(1);
  const [signature, setSignature] = useState('');
  const [biometricSuccess, setBiometricSuccess] = useState(false);
  const [location, setLocation] = useState<any>(null);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [cameraPermission, requestCameraPermission] = useCameraPermissions();
  const [photo, setPhoto] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  
  const cameraRef = useRef<any>(null);
  const dispatch = useDispatch<AppDispatch>();
  const { user } = useSelector((state: RootState) => state.auth);

  // Style CSS pour la signature (en dehors du composant ou en constante)
  const signatureWebStyle = `
    .m-signature-pad {
      box-shadow: none;
      border: 1px solid #e0e0e0;
    }
    .m-signature-pad--body {
      border: none;
    }
    .m-signature-pad--footer {
      display: none;
    }
  `;

  useEffect(() => {
    getLocation();
  }, []);

  const getLocation = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setLocationError('Permission de localisation refusée');
        return;
      }

      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });
      setLocation(location);
    } catch (error) {
      setLocationError('Impossible d\'obtenir votre position');
    }
  };

  const handleBiometricAuth = async () => {
    try {
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: 'Validez votre présence',
        cancelLabel: 'Annuler',
        disableDeviceFallback: false,
      });

      if (result.success) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        setBiometricSuccess(true);
        setStep(2);
      }
    } catch (error) {
      Alert.alert('Erreur', 'Authentification biométrique échouée');
    }
  };

  const handleSignature = (signature: string) => {
    setSignature(signature);
    setStep(3);
  };

  const handleTakePhoto = async () => {
    if (!cameraPermission?.granted) {
      await requestCameraPermission();
    }

    if (cameraRef.current) {
      try {
        const photo = await cameraRef.current.takePictureAsync({
          quality: 0.5,
          base64: true,
        });
        setPhoto(photo.uri);
        setStep(4);
      } catch (error) {
        Alert.alert('Erreur', 'Impossible de prendre la photo');
      }
    }
  };

  const handleValidate = async () => {
    if (!biometricSuccess || !signature || !location) {
      Alert.alert('Erreur', 'Toutes les validations sont requises');
      return;
    }
  
    setIsLoading(true);
  
    try {
      await dispatch(validatePresence({
        presenceId,
        signatureAgent: signature,
        biometricHash: 'hash_biometrique', // À implémenter avec expo-crypto
        geolocalisation: {
          latitude: location.coords.latitude,
          longitude: location.coords.longitude,
          accuracy: location.coords.accuracy,
        },
        photo: photo || undefined, // Convertir null en undefined
      })).unwrap();
  
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert(
        'Succès',
        'Votre présence a été validée',
        [{ text: 'OK', onPress: () => navigation.goBack() }]
      );
    } catch (error) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert('Erreur', 'Échec de la validation');
    } finally {
      setIsLoading(false);
    }
  };

  const renderStep = () => {
    switch (step) {
      case 1:
        return (
          <Surface style={styles.stepSurface}>
            <Title>Étape 1/4 - Authentification biométrique</Title>
            <Paragraph>
              Utilisez votre empreinte digitale ou FaceID pour confirmer votre identité
            </Paragraph>
            <Button
              mode="contained"
              onPress={handleBiometricAuth}
              icon="fingerprint"
              style={styles.stepButton}
              disabled={biometricSuccess}
            >
              {biometricSuccess ? 'Validé ✓' : 'S\'authentifier'}
            </Button>
          </Surface>
        );

      case 2:
        return (
          <Surface style={styles.stepSurface}>
            <Title>Étape 2/4 - Signature</Title>
            <Paragraph>Apposez votre signature dans l'encadré</Paragraph>
            <View style={styles.signatureContainer}>
              <Signature
                onOK={handleSignature}
                descriptionText="Signez ici"
                clearText="Effacer"
                confirmText="Valider"
                webStyle={signatureWebStyle}
              />
            </View>
          </Surface>
        );

      case 3:
        return (
          <Surface style={styles.stepSurface}>
            <Title>Étape 3/4 - Photo de contrôle</Title>
            <Paragraph>Prenez une photo pour confirmer votre présence</Paragraph>
            
            {cameraPermission?.granted ? (
              <View style={styles.cameraContainer}>
                <CameraView
                  ref={cameraRef}
                  style={styles.camera}
                  facing="front"
                />
                <Button
                  mode="contained"
                  onPress={handleTakePhoto}
                  icon="camera"
                  style={styles.stepButton}
                >
                  Prendre la photo
                </Button>
              </View>
            ) : (
              <Button
                mode="contained"
                onPress={requestCameraPermission}
                icon="camera"
              >
                Autoriser la caméra
              </Button>
            )}
          </Surface>
        );

      case 4:
        return (
          <Surface style={styles.stepSurface}>
            <Title>Étape 4/4 - Confirmation</Title>
            
            <Card style={styles.confirmCard}>
              <Card.Content>
                <Paragraph><Text style={styles.label}>Site :</Text> {site.nom}</Paragraph>
                <Paragraph><Text style={styles.label}>Adresse :</Text> {site.adresse}</Paragraph>
                <Paragraph><Text style={styles.label}>Agent :</Text> {user?.prenom} {user?.nom}</Paragraph>
                <Paragraph><Text style={styles.label}>Date :</Text> {new Date().toLocaleString()}</Paragraph>
                
                {location && (
                  <Paragraph>
                    <Text style={styles.label}>Position :</Text> OK ✓
                  </Paragraph>
                )}
                
                {photo && (
                  <Paragraph>
                    <Text style={styles.label}>Photo :</Text> Prise ✓
                  </Paragraph>
                )}
              </Card.Content>
            </Card>

            <Button
              mode="contained"
              onPress={handleValidate}
              style={styles.stepButton}
              loading={isLoading}
              disabled={isLoading}
            >
              Valider définitivement
            </Button>
          </Surface>
        );
    }
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Chip icon="check-circle" mode="outlined" style={styles.stepChip}>
          Étape {step}/4
        </Chip>
      </View>

      {locationError && (
        <Surface style={styles.errorSurface}>
          <Text style={styles.errorText}>{locationError}</Text>
        </Surface>
      )}

      {renderStep()}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    padding: 20,
    alignItems: 'center',
  },
  stepChip: {
    backgroundColor: '#3498db',
  },
  stepSurface: {
    margin: 20,
    padding: 20,
    borderRadius: 10,
    backgroundColor: 'white',
  },
  stepButton: {
    marginTop: 20,
    paddingVertical: 8,
  },
  signatureContainer: {
    height: 300,
    marginTop: 20,
  },
  cameraContainer: {
    height: 400,
    marginTop: 20,
  },
  camera: {
    flex: 1,
    marginBottom: 20,
  },
  confirmCard: {
    marginVertical: 20,
    backgroundColor: '#f8f9fa',
  },
  label: {
    fontWeight: 'bold',
    color: '#2c3e50',
  },
  errorSurface: {
    margin: 20,
    padding: 10,
    backgroundColor: '#f8d7da',
    borderRadius: 5,
  },
  errorText: {
    color: '#721c24',
    textAlign: 'center',
  },
});