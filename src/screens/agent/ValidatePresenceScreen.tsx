import React, { useState, useEffect } from 'react';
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
  Card,
  ActivityIndicator,
  Chip,
  Divider,
} from 'react-native-paper';
import Signature from 'react-native-signature-canvas';
import { useBiometry } from '../../hooks/useBiometry';
import { useLocation } from '../../hooks/useLocation';
import * as Haptics from 'expo-haptics';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { LinearGradient } from 'expo-linear-gradient';

const signatureWebStyle = `
  .m-signature-pad {
    box-shadow: none;
    border: none;
  }
  .m-signature-pad--body {
    border: none;
  }
  .m-signature-pad--footer {
    display: none;
  }
`;
export const ValidatePresenceScreen = ({ route, navigation }: any) => {
  const { siteId, qrData } = route.params;
  
  const [step, setStep] = useState<'location' | 'biometry' | 'signature' | 'success'>('location');
  const [signature, setSignature] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [site, setSite] = useState<any>(null);

  const { isBiometricAvailable, authenticate } = useBiometry();
  const { location, getCurrentLocation, calculateDistance } = useLocation();

  useEffect(() => {
    loadSiteDetails();
  }, []);

  const loadSiteDetails = async () => {
    // Simulation - À remplacer par appel API
    setSite({
      id: siteId,
      nom: 'Résidence Les Jardins',
      adresse: '15 rue des Lilas, 75012 Paris',
      agent: {
        nom: 'Dupont',
        prenom: 'Jean',
      },
    });
  };

  const handleLocationCheck = async () => {
    setLoading(true);
    try {
      const currentLocation = await getCurrentLocation();
      
      if (!currentLocation || !site) {
        Alert.alert('Erreur', 'Impossible de vérifier votre position');
        return;
      }

      const distance = calculateDistance(
        currentLocation.latitude,
        currentLocation.longitude,
        site.latitude,
        site.longitude
      );

      if (distance > 50) {
        Alert.alert(
          'Position incorrecte',
          'Vous n\'êtes pas à proximité du site. Veuillez vous rapprocher.',
          [{ text: 'OK' }]
        );
        return;
      }

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setStep('biometry');
    } catch (error) {
      Alert.alert('Erreur', 'Échec de la vérification de position');
    } finally {
      setLoading(false);
    }
  };

  const handleBiometryCheck = async () => {
    if (!isBiometricAvailable) {
      Alert.alert(
        'Biométrie non disponible',
        'Votre appareil ne supporte pas la biométrie. Utilisez la signature uniquement.'
      );
      setStep('signature');
      return;
    }

    setLoading(true);
    const result = await authenticate('Authentifiez-vous pour valider votre présence');
    
    if (result.success) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setStep('signature');
    } else {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert('Échec', result.error || 'Authentification échouée');
    }
    setLoading(false);
  };

  const handleSignature = (signatureData: string) => {
    setSignature(signatureData);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  };

  const handleSubmit = async () => {
    if (!signature) {
      Alert.alert('Erreur', 'Veuillez signer pour valider');
      return;
    }

    setLoading(true);
    try {
      // Simulation appel API
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      setStep('success');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      
      // Retour à l'accueil après 3 secondes
      setTimeout(() => {
        navigation.popToTop();
      }, 3000);
    } catch (error) {
      Alert.alert('Erreur', 'Échec de la validation');
    } finally {
      setLoading(false);
    }
  };

  const renderStep = () => {
    switch (step) {
      case 'location':
        return (
          <Card style={styles.card}>
            <Card.Content>
              <View style={styles.iconContainer}>
                <MaterialCommunityIcons name="map-marker" size={60} color="#2c3e50" />
              </View>
              <Text style={styles.stepTitle}>Vérification de position</Text>
              <Text style={styles.stepDescription}>
                Nous vérifions que vous êtes bien sur le site
              </Text>
              
              <Button
                mode="contained"
                onPress={handleLocationCheck}
                loading={loading}
                style={styles.button}
                icon="crosshairs-gps"
              >
                Vérifier ma position
              </Button>
            </Card.Content>
          </Card>
        );

      case 'biometry':
        return (
          <Card style={styles.card}>
            <Card.Content>
              <View style={styles.iconContainer}>
                <MaterialCommunityIcons name="fingerprint" size={60} color="#2c3e50" />
              </View>
              <Text style={styles.stepTitle}>Authentification biométrique</Text>
              <Text style={styles.stepDescription}>
                Utilisez votre empreinte digitale ou FaceID pour vous authentifier
              </Text>
              
              <Button
                mode="contained"
                onPress={handleBiometryCheck}
                loading={loading}
                style={styles.button}
                icon="fingerprint"
              >
                S'authentifier
              </Button>
            </Card.Content>
          </Card>
        );

      case 'signature':
        return (
          <View style={styles.signatureContainer}>
            <Card style={styles.card}>
              <Card.Content>
                <Text style={styles.stepTitle}>Signature numérique</Text>
                <Text style={styles.stepDescription}>
                  Signez pour confirmer votre présence
                </Text>
              </Card.Content>
            </Card>

            <View style={styles.signaturePad}>
              <Signature
                onOK={handleSignature}
                descriptionText="Signez ici"
                clearText="Effacer"
                confirmText="Valider"
                webStyle={signatureWebStyle}
              />
            </View>

            {signature && (
              <Button
                mode="contained"
                onPress={handleSubmit}
                loading={loading}
                style={styles.validateButton}
                icon="check"
              >
                Confirmer la présence
              </Button>
            )}
          </View>
        );

      case 'success':
        return (
          <LinearGradient
            colors={['#27ae60', '#2ecc71']}
            style={styles.successContainer}
          >
            <MaterialCommunityIcons name="check-circle" size={100} color="white" />
            <Text style={styles.successTitle}>Présence validée !</Text>
            <Text style={styles.successMessage}>
              Votre présence a été enregistrée avec succès
            </Text>
            <ActivityIndicator color="white" style={styles.successLoader} />
          </LinearGradient>
        );
    }
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Chip icon="shield" style={styles.siteChip}>
          {site?.nom || 'Chargement...'}
        </Chip>
        <Text style={styles.agentName}>
          {site?.agent?.prenom} {site?.agent?.nom}
        </Text>
      </View>

      <Divider />

      <View style={styles.content}>
        {renderStep()}
      </View>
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
  siteChip: {
    marginBottom: 8,
  },
  agentName: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  content: {
    flex: 1,
    padding: 16,
  },
  card: {
    borderRadius: 12,
    elevation: 2,
  },
  iconContainer: {
    alignItems: 'center',
    marginVertical: 20,
  },
  stepTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 8,
  },
  stepDescription: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginBottom: 24,
  },
  button: {
    marginTop: 16,
    backgroundColor: '#2c3e50',
  },
  signatureContainer: {
    flex: 1,
  },
  signaturePad: {
    height: 300,
    marginVertical: 16,
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#ddd',
  },
  validateButton: {
    marginTop: 16,
    backgroundColor: '#27ae60',
  },
  successContainer: {
    borderRadius: 12,
    padding: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  successTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: 'white',
    marginTop: 16,
    marginBottom: 8,
  },
  successMessage: {
    fontSize: 16,
    color: 'white',
    textAlign: 'center',
    opacity: 0.9,
  },
  successLoader: {
    marginTop: 20,
  },
});