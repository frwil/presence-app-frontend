// mobile/src/screens/controleur/ValidateSiteScreen.tsx
import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  Alert,
  TouchableOpacity,
  Image,
} from 'react-native';
import {
  Text,
  Card,
  Button,
  ActivityIndicator,
  TextInput,
  IconButton,
  HelperText,
} from 'react-native-paper';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import * as ImagePicker from 'expo-image-picker';
import { useLocation } from '../../hooks/useLocation';
import { useAuth } from '../../hooks/useAuth';
import { tourneeService } from '../../services/tourneeService';
import api from "../../services/api";


export const ValidateSiteScreen = ({ route, navigation }: any) => {
  // ✅ Récupération des paramètres (incluant les coordonnées du site)
  const { 
    tourneeId, 
    siteId, 
    siteNom, 
    siteAdresse, 
    siteLatitude, 
    siteLongitude,
    ordre 
  } = route.params;
  
  const { user } = useAuth();
  
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [pinCode, setPinCode] = useState(['', '', '', '', '']);
  const [photo, setPhoto] = useState<string | null>(null);
  const [showQRScanner, setShowQRScanner] = useState(false);
  const [geoStatus, setGeoStatus] = useState<'en_attente' | 'acquise' | 'erreur'>('en_attente');
  const [pinError, setPinError] = useState<string | null>(null);
  
  const pinInputs = useRef<Array<React.ElementRef<typeof TextInput> | null>>([]);
  
  const { location, getCurrentLocation, calculateDistance } = useLocation();
  const [cameraPermission, requestCameraPermission] = useCameraPermissions();

  // ✅ Géolocalisation en arrière-plan
  useEffect(() => {
    const getGeo = async () => {
      try {
        const loc = await getCurrentLocation();
        if (loc) {
          setGeoStatus('acquise');
          console.log('📍 Position acquise:', loc);
          
          // Calculer la distance si les coordonnées du site sont disponibles
          if (siteLatitude && siteLongitude) {
            const distance = calculateDistance(
              loc.latitude,
              loc.longitude,
              siteLatitude,
              siteLongitude
            );
            console.log(`📏 Distance du site: ${Math.round(distance)}m`);
          }
        } else {
          setGeoStatus('erreur');
        }
      } catch (error) {
        console.error('❌ Erreur géolocalisation:', error);
        setGeoStatus('erreur');
      }
    };
    
    getGeo();
  }, []);

  const handleQRScan = async () => {
    if (!cameraPermission?.granted) {
      const permission = await requestCameraPermission();
      if (!permission.granted) {
        Alert.alert('Erreur', 'Permission caméra requise');
        return;
      }
    }
    setShowQRScanner(true);
  };

  const handleQRCodeScanned = async ({ data }: { data: string }) => {
    setShowQRScanner(false);
    
    try {
      const qrData = JSON.parse(data);
      
      if (qrData.siteId === siteId) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        Alert.alert('Succès', 'QR code valide');
        setStep(2);
      } else {
        Alert.alert('Erreur', 'QR code invalide pour ce site');
      }
    } catch (error) {
      Alert.alert('Erreur', 'Format de QR code invalide');
    }
  };

  // ✅ Gestion du code PIN
  const handlePinChange = (text: string, index: number) => {
    const newPin = [...pinCode];
    
    // Ne garder que les chiffres
    const cleaned = text.replace(/[^0-9]/g, '');
    
    if (cleaned.length <= 1) {
      newPin[index] = cleaned;
      setPinCode(newPin);
      setPinError(null);
      
      // Auto-focus suivant
      if (cleaned && index < 4) {
        pinInputs.current[index + 1]?.focus();
      }
    }
  };

  const handlePinKeyPress = (e: any, index: number) => {
    // Gérer la touche backspace
    if (e.nativeEvent.key === 'Backspace' && !pinCode[index] && index > 0) {
      pinInputs.current[index - 1]?.focus();
    }
  };

  const isPinComplete = () => {
    return pinCode.every(digit => digit.length === 1);
  };

  const getPinString = () => {
    return pinCode.join('');
  };

  // ✅ Vérification du PIN via API
  const verifyPin = async (pin: string): Promise<boolean> => {
    try {
      // Utiliser votre instance api déjà configurée avec axios
      const response = await api.post(`/users/${user?.id}/verify-pin`, { pin });
      return response.data.valid === true;
    } catch (error) {
      console.error('❌ Erreur vérification PIN:', error);
      return false;
    }
  };

  // ✅ Prise de photo avec expo-camera
  const handleTakePhoto = async () => {
    if (!cameraPermission?.granted) {
      const permission = await requestCameraPermission();
      if (!permission.granted) {
        Alert.alert('Erreur', 'Permission caméra requise');
        return;
      }
    }

    // Utiliser ImagePicker pour la prise de photo
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      quality: 0.8,
      base64: true, // Pour envoyer l'image en base64
    });

    if (!result.canceled && result.assets[0]) {
      setPhoto(result.assets[0].base64 || null);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
  };

  // ✅ Validation finale
  const handleValidate = async () => {
    // Vérifier le code PIN
    if (!isPinComplete()) {
      setPinError('Veuillez saisir votre code PIN à 5 chiffres');
      return;
    }

    if (!photo) {
      Alert.alert('Erreur', 'La photo de contrôle est obligatoire');
      return;
    }

    setLoading(true);
    try {
      // Vérifier le PIN via API
      const enteredPin = getPinString();
      const isPinValid = await verifyPin(enteredPin);
      
      if (!isPinValid) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        setPinError('Code PIN incorrect');
        setLoading(false);
        return;
      }

      // Préparer les données de validation
      const validationData: any = {
        signature: `PIN:${enteredPin}`,
        photo: photo,
        timestamp: new Date().toISOString(),
      };

      // Ajouter la géolocalisation si disponible
      if (location) {
        validationData.geolocalisation = {
          latitude: location.latitude,
          longitude: location.longitude,
          accuracy: location.accuracy,
        };
        
        // Ajouter la distance si les coordonnées du site sont disponibles
        if (siteLatitude && siteLongitude) {
          validationData.distance = calculateDistance(
            location.latitude,
            location.longitude,
            siteLatitude,
            siteLongitude
          );
        }
      }

      // Appel API de validation
      await tourneeService.validateSite(tourneeId, siteId, validationData);
      
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert(
        'Succès',
        `Site validé avec succès${location ? '' : ' (sans géolocalisation)'}`,
        [
          {
            text: 'OK',
            onPress: () => navigation.navigate('TourneeDetails', { tourneeId }),
          },
        ]
      );
    } catch (error) {
      console.error('❌ Erreur validation:', error);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert('Erreur', 'Impossible de valider le site');
    } finally {
      setLoading(false);
    }
  };

  // Rendu du scanner QR
  if (showQRScanner) {
    return (
      <View style={styles.container}>
        <CameraView
          onBarcodeScanned={handleQRCodeScanned}
          style={StyleSheet.absoluteFillObject}
          barcodeScannerSettings={{
            barcodeTypes: ['qr'],
          }}
        />
        <TouchableOpacity
          style={styles.closeScanner}
          onPress={() => setShowQRScanner(false)}
        >
          <IconButton icon="close" size={30} iconColor="white" />
        </TouchableOpacity>
        <View style={styles.scannerOverlay}>
          <View style={styles.scannerFrame} />
          <Text style={styles.scannerText}>
            Scannez le QR code du site
          </Text>
        </View>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <Card style={styles.card}>
        <Card.Content>
          <Text style={styles.title}>Validation du site</Text>
          <Text style={styles.subtitle}>{siteNom}</Text>
          <Text style={styles.address}>{siteAdresse}</Text>
          <Text style={styles.ordre}>Ordre de visite: {ordre}</Text>
          
          {/* Indicateur géolocalisation */}
          <View style={styles.geoIndicator}>
            <MaterialCommunityIcons 
              name={geoStatus === 'acquise' ? 'check-circle' : 'alert-circle'} 
              size={20} 
              color={geoStatus === 'acquise' ? '#27ae60' : '#f39c12'} 
            />
            <Text style={[
              styles.geoText,
              geoStatus === 'acquise' ? styles.geoSuccess : styles.geoWarning
            ]}>
              {geoStatus === 'acquise' ? 'Position acquise' : 
               geoStatus === 'erreur' ? 'Position non disponible' : 
               'Acquisition de la position...'}
            </Text>
          </View>

          {/* Afficher la distance si disponible */}
          {location && siteLatitude && siteLongitude && (
            <View style={styles.distanceIndicator}>
              <MaterialCommunityIcons name="map-marker-distance" size={20} color="#666" />
              <Text style={styles.distanceText}>
                Distance: {Math.round(calculateDistance(
                  location.latitude,
                  location.longitude,
                  siteLatitude,
                  siteLongitude
                ))}m
              </Text>
            </View>
          )}
        </Card.Content>
      </Card>

      {/* Étape 1: Scan QR Code */}
      {step === 1 && (
        <Card style={styles.card}>
          <Card.Title title="Étape 1: Scanner le QR code" />
          <Card.Content>
            <Button
              mode="contained"
              onPress={handleQRScan}
              icon="qrcode-scan"
              style={styles.button}
            >
              Scanner le QR code
            </Button>
          </Card.Content>
        </Card>
      )}

      {/* Étape 2: Code PIN 5 chiffres */}
      {step === 2 && (
        <Card style={styles.card}>
          <Card.Title title="Étape 2: Code PIN confidentiel" />
          <Card.Content>
            <Text style={styles.pinLabel}>
              Saisissez votre code PIN à 5 chiffres
            </Text>
            
            <View style={styles.pinContainer}>
              {pinCode.map((digit, index) => (
                <TextInput
                  key={index}
                  ref={(ref:any) => pinInputs.current[index] = ref}
                  mode="outlined"
                  value={digit}
                  onChangeText={(text) => handlePinChange(text, index)}
                  onKeyPress={(e) => handlePinKeyPress(e, index)}
                  keyboardType="numeric"
                  maxLength={1}
                  style={styles.pinInput}
                  secureTextEntry
                  textAlign="center"
                  error={!!pinError}
                />
              ))}
            </View>

            {pinError && (
              <HelperText type="error" visible={true}>
                {pinError}
              </HelperText>
            )}

            <HelperText type="info" visible={true}>
              Code confidentiel (5 chiffres)
            </HelperText>

            <Button
              mode="contained"
              onPress={() => setStep(3)}
              style={styles.button}
              disabled={!isPinComplete()}
              textColor="#ffffff"
            >
              Valider le code PIN
            </Button>
          </Card.Content>
        </Card>
      )}

      {/* Étape 3: Photo obligatoire */}
      {step === 3 && (
        <Card style={styles.card}>
          <Card.Title title="Étape 3: Photo de contrôle" />
          <Card.Content>
            {!photo ? (
              <View>
                <Text style={styles.photoObligatoire}>
                  ⚠️ Photo obligatoire
                </Text>
                <Button
                  mode="contained"
                  onPress={handleTakePhoto}
                  icon="camera"
                  style={styles.button}
                >
                  Prendre une photo
                </Button>
              </View>
            ) : (
              <View>
                <View style={styles.photoSuccess}>
                  <MaterialCommunityIcons name="check-circle" size={30} color="#27ae60" />
                  <Text style={styles.successText}>Photo prise</Text>
                </View>
                <Button
                  mode="contained"
                  onPress={() => setStep(4)}
                  style={styles.button}
                >
                  Continuer
                </Button>
              </View>
            )}
          </Card.Content>
        </Card>
      )}

      {/* Étape 4: Validation finale */}
      {step === 4 && (
        <Card style={styles.card}>
          <Card.Title title="Étape 4: Confirmation" />
          <Card.Content>
            <View style={styles.summaryContainer}>
              <View style={styles.summaryItem}>
                <MaterialCommunityIcons name="qrcode" size={20} color="#27ae60" />
                <Text style={styles.summaryText}>QR code validé</Text>
              </View>
              <View style={styles.summaryItem}>
                <MaterialCommunityIcons name="lock" size={20} color="#27ae60" />
                <Text style={styles.summaryText}>Code PIN saisi</Text>
              </View>
              <View style={styles.summaryItem}>
                <MaterialCommunityIcons name="camera" size={20} color="#27ae60" />
                <Text style={styles.summaryText}>Photo prise</Text>
              </View>
              <View style={styles.summaryItem}>
                <MaterialCommunityIcons 
                  name={geoStatus === 'acquise' ? 'map-marker' : 'map-marker-off'} 
                  size={20} 
                  color={geoStatus === 'acquise' ? '#27ae60' : '#f39c12'} 
                />
                <Text style={[
                  styles.summaryText,
                  geoStatus !== 'acquise' && styles.textWarning
                ]}>
                  {geoStatus === 'acquise' ? 'Position enregistrée' : 'Position non disponible'}
                </Text>
              </View>
            </View>

            <Button
              mode="contained"
              onPress={handleValidate}
              loading={loading}
              disabled={loading}
              style={[styles.button, styles.validateButton]}
              icon="check"
            >
              Valider la présence
            </Button>
          </Card.Content>
        </Card>
      )}

      <Button
        mode="outlined"
        onPress={() => navigation.goBack()}
        style={styles.cancelButton}
      >
        Annuler
      </Button>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  card: {
    margin: 16,
    marginTop: 8,
    marginBottom: 8,
    borderRadius: 12,
    elevation: 2,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 18,
    color: '#2c3e50',
    marginBottom: 4,
  },
  address: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
  ordre: {
    fontSize: 14,
    color: '#666',
    marginTop: 8,
  },
  geoIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
    padding: 8,
    backgroundColor: '#f8f8f8',
    borderRadius: 8,
  },
  geoText: {
    marginLeft: 8,
    fontSize: 14,
  },
  geoSuccess: {
    color: '#27ae60',
  },
  geoWarning: {
    color: '#f39c12',
  },
  distanceIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    padding: 8,
    backgroundColor: '#f0f0f0',
    borderRadius: 8,
  },
  distanceText: {
    marginLeft: 8,
    fontSize: 14,
    color: '#666',
  },
  pinLabel: {
    fontSize: 16,
    marginBottom: 16,
    textAlign: 'center',
  },
  pinContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: 8,
  },
  pinInput: {
    width: 45,
    height: 55,
    marginHorizontal: 4,
    fontSize: 20,
  },
  button: {
    marginTop: 16,
    backgroundColor: '#2c3e50',
    color:'#ffffff',
  },
  validateButton: {
    backgroundColor: '#27ae60',
  },
  cancelButton: {
    margin: 16,
    marginTop: 0,
    borderColor: '#e74c3c',
  },
  photoObligatoire: {
    color: '#e74c3c',
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 16,
  },
  photoSuccess: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  successText: {
    color: '#27ae60',
    fontSize: 16,
    marginLeft: 8,
  },
  summaryContainer: {
    marginBottom: 16,
  },
  summaryItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 6,
  },
  summaryText: {
    marginLeft: 12,
    fontSize: 16,
    color: '#2c3e50',
  },
  textWarning: {
    color: '#f39c12',
  },
  closeScanner: {
    position: 'absolute',
    top: 40,
    right: 20,
    zIndex: 10,
    backgroundColor: 'rgba(0,0,0,0.6)',
    borderRadius: 30,
  },
  scannerOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scannerFrame: {
    width: 250,
    height: 250,
    borderWidth: 2,
    borderColor: '#fff',
    backgroundColor: 'transparent',
    borderRadius: 12,
  },
  scannerText: {
    color: 'white',
    fontSize: 16,
    marginTop: 20,
    backgroundColor: 'rgba(0,0,0,0.6)',
    padding: 10,
    borderRadius: 8,
  },
});