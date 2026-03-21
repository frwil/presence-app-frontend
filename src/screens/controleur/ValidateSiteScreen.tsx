// mobile/src/screens/controleur/ValidateSiteScreen.tsx
import React, { useState, useEffect, useRef } from "react";
import {
  View,
  StyleSheet,
  ScrollView,
  Alert,
  TouchableOpacity,
  BackHandler,
} from "react-native";
import {
  Text,
  Card,
  Button,
  ActivityIndicator,
  TextInput,
  IconButton,
  HelperText,
} from "react-native-paper";
import MaterialCommunityIcons from "react-native-vector-icons/MaterialCommunityIcons";
import { CameraView, useCameraPermissions } from "expo-camera";
import * as Haptics from "expo-haptics";
import * as ImagePicker from "expo-image-picker";
import * as ImageManipulator from "expo-image-manipulator";
import * as FileSystem from 'expo-file-system';
import { useLocation } from "../../hooks/useLocation";
import { useAuth } from "../../hooks/useAuth";
import api from "../../services/api";
import { useFocusEffect } from "@react-navigation/native";
import { localDB } from "../../services/LocalDatabase";
import { useNetworkSync } from "../../hooks/useNetworkSync";

export const ValidateSiteScreen = ({ route, navigation }: any) => {
  const {
    tourneeId,
    siteId,
    siteNom,
    siteAdresse,
    siteLatitude,
    siteLongitude,
    ordre,
  } = route.params;

  const { user } = useAuth();
  const { isConnected, sync } = useNetworkSync();

  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [pinCode, setPinCode] = useState(["", "", "", "", ""]);
  const [photo, setPhoto] = useState<string | null>(null);
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [showQRScanner, setShowQRScanner] = useState(false);
  const [geoStatus, setGeoStatus] = useState<"en_attente" | "acquise" | "erreur">("en_attente");
  const [pinError, setPinError] = useState<string | null>(null);
  const [commentaire, setCommentaire] = useState("");
  const [presenceStatut, setPresenceStatut] = useState<'present' | 'absent' | null>(null);
  const [motifAbsence, setMotifAbsence] = useState("");
  const [validationComplete, setValidationComplete] = useState(false);

  const pinInputs = useRef<Array<React.ElementRef<typeof TextInput> | null>>([]);

  const { location, getCurrentLocation, calculateDistance } = useLocation();
  const [cameraPermission, requestCameraPermission] = useCameraPermissions();

  // ✅ Bloquer le retour physique et navigation
  useEffect(() => {
    const backHandler = BackHandler.addEventListener('hardwareBackPress', () => {
      if (validationComplete) {
        return true;
      }
      return false;
    });

    return () => backHandler.remove();
  }, [validationComplete]);

  // ✅ Bloquer la navigation par swipe/retour
  useFocusEffect(
    React.useCallback(() => {
      if (validationComplete) {
        navigation.setOptions({
          gestureEnabled: false,
          headerLeft: () => null,
        });
      } else {
        navigation.setOptions({
          gestureEnabled: true,
        });
      }
    }, [validationComplete, navigation])
  );

  useEffect(() => {
    const getGeo = async () => {
      try {
        const loc = await getCurrentLocation();
        if (loc) {
          setGeoStatus("acquise");
          console.log("📍 Position acquise:", loc);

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
          setGeoStatus("erreur");
        }
      } catch (error) {
        console.error("❌ Erreur géolocalisation:", error);
        setGeoStatus("erreur");
      }
    };

    getGeo();
  }, []);

  const handleQRScan = async () => {
    if (!cameraPermission?.granted) {
      const permission = await requestCameraPermission();
      if (!permission.granted) {
        Alert.alert("Erreur", "Permission caméra requise");
        return;
      }
    }
    setShowQRScanner(true);
  };

  const handleQRCodeScanned = async ({ data }: { data: string }) => {
    setShowQRScanner(false);

    try {
      const qrData = JSON.parse(data);
      console.log(qrData, siteId);

      if (qrData.siteId === siteId) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        Alert.alert("Succès", "QR code valide");
        setStep(2);
      } else {
        Alert.alert("Erreur", "QR code invalide pour ce site");
      }
    } catch (error) {
      Alert.alert("Erreur", "Format de QR code invalide");
    }
  };

  const handlePinChange = (text: string, index: number) => {
    const newPin = [...pinCode];
    const cleaned = text.replace(/[^0-9]/g, "");

    if (cleaned.length <= 1) {
      newPin[index] = cleaned;
      setPinCode(newPin);
      setPinError(null);

      if (cleaned && index < 4) {
        pinInputs.current[index + 1]?.focus();
      }
    }
  };

  const handlePinKeyPress = (e: any, index: number) => {
    if (e.nativeEvent.key === "Backspace" && !pinCode[index] && index > 0) {
      pinInputs.current[index - 1]?.focus();
    }
  };

  const isPinComplete = () => {
    return pinCode.every((digit) => digit.length === 1);
  };

  const getPinString = () => {
    return pinCode.join("");
  };

  const verifyPin = async (pin: string): Promise<boolean> => {
    try {
      const response = await api.post(`/users/${user?.id}/verify-pin`, { pin });
      console.log(response);
      return response.data.valid === true;
    } catch (error) {
      console.error("❌ Erreur vérification PIN:", error);
      return false;
    }
  };

  const handleTakePhoto = async () => {
    if (!cameraPermission?.granted) {
      const permission = await requestCameraPermission();
      if (!permission.granted) {
        Alert.alert("Erreur", "Permission caméra requise");
        return;
      }
    }

    try {
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        quality: 0.8,
        base64: false,
      });

      if (!result.canceled && result.assets[0]) {
        const asset = result.assets[0];

        const manipulatedImage = await ImageManipulator.manipulateAsync(
          asset.uri,
          [{ resize: { width: 1024 } }],
          {
            compress: 0.6,
            format: ImageManipulator.SaveFormat.JPEG,
          }
        );

        console.log("📸 Photo optimisée:", {
          uri: manipulatedImage.uri,
          width: manipulatedImage.width,
          height: manipulatedImage.height,
        });

        setPhotoUri(manipulatedImage.uri);
        setPhoto("photo_placeholder");
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
    } catch (error) {
      console.error("❌ Erreur prise de photo:", error);
      Alert.alert("Erreur", "Impossible de prendre la photo");
    }
  };

  // ✅ Sauvegarde locale en mode hors ligne
  const saveLocalPresence = async (pin: string): Promise<void> => {
    if (!photoUri || !presenceStatut) {
      throw new Error("Données de validation incomplètes");
    }
  
    // ✅ Assertion de type pour contourner l'erreur de typage
    const fs = FileSystem as any;
    const documentsPath = fs.documentDirectory;
    
    if (!documentsPath) {
      throw new Error("Impossible d'accéder au répertoire des documents");
    }
    
    const photoDir = documentsPath + 'offline_photos/';
    
    try {
      const dirInfo = await fs.getInfoAsync(photoDir);
      if (!dirInfo.exists) {
        await fs.makeDirectoryAsync(photoDir, { intermediates: true });
        console.log('📁 Dossier offline_photos créé');
      }
  
      // Copier la photo localement
      const filename = `validation_${tourneeId}_${siteId}_${Date.now()}.jpg`;
      const localPhotoUri = photoDir + filename;
      
      await fs.copyAsync({
        from: photoUri,
        to: localPhotoUri
      });
      console.log('📸 Photo copiée localement:', localPhotoUri);
  
      // Calculer la distance si disponible
      let distance = undefined;
      let geolocalisationValide = undefined;
      if (location && siteLatitude && siteLongitude) {
        distance = calculateDistance(
          location.latitude,
          location.longitude,
          siteLatitude,
          siteLongitude
        );
        geolocalisationValide = distance <= 100;
      }
  
      // Sauvegarder dans la base locale
      await localDB.saveOfflinePresence({
        tourneeId,
        siteId,
        statut: presenceStatut,
        dateArrivee: new Date().toISOString(),
        motifAbsence: presenceStatut === 'absent' ? motifAbsence : undefined,
        commentaire: commentaire || undefined,
        photoUri: localPhotoUri,
        latitude: location?.latitude,
        longitude: location?.longitude,
        accuracy: location?.accuracy,
        distance,
        geolocalisationValide,
        pinHash: pin,
        synced: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      });
  
      console.log('💾 Présence sauvegardée localement');
    } catch (error) {
      console.error('❌ Erreur lors de la sauvegarde locale:', error);
      throw error;
    }
  };

  const uploadPhoto = async (
    tourneeId: number,
    siteId: number,
    pinCode: string
  ): Promise<string> => {
    if (!photoUri || !presenceStatut) {
      throw new Error("Données de validation incomplètes");
    }

    const formData = new FormData();
    const filename = `validation_${tourneeId}_${siteId}_${Date.now()}.jpg`;

    // @ts-ignore
    formData.append("photo", {
      uri: photoUri,
      type: "image/jpeg",
      name: filename,
    });

    const metadata: any = {
      timestamp: new Date().toISOString(),
      source: "mobile_app",
      statut: presenceStatut,
      pin: pinCode,
    };

    if (presenceStatut === 'absent') {
      if (!motifAbsence.trim()) {
        throw new Error("Le motif d'absence est obligatoire");
      }
      metadata.motifAbsence = motifAbsence.trim();
    }

    if (location) {
      metadata.latitude = location.latitude;
      metadata.longitude = location.longitude;
      metadata.accuracy = location.accuracy;

      if (siteLatitude && siteLongitude) {
        const distance = calculateDistance(
          location.latitude,
          location.longitude,
          siteLatitude,
          siteLongitude
        );
        metadata.distance = distance;
        metadata.geolocalisationValide = distance <= 100;
      }
    }

    if (commentaire.trim()) {
      metadata.commentaire = commentaire.trim();
    }

    formData.append("metadata", JSON.stringify(metadata));

    try {
      const response = await api.post(
        `/tournees/${tourneeId}/sites/${siteId}/photo`,
        formData,
        {
          headers: { "Content-Type": "multipart/form-data" },
          timeout: 30000,
        }
      );
      return response.data.filename;
    } catch (error) {
      console.error("❌ Upload error:", error);
      throw error;
    }
  };

  const handleValidate = async () => {
    if (!isPinComplete()) {
      setPinError("Veuillez saisir votre code PIN");
      return;
    }

    if (!photoUri) {
      Alert.alert("Erreur", "La photo est obligatoire");
      return;
    }

    if (!presenceStatut) {
      Alert.alert("Erreur", "Veuillez indiquer si l'agent est présent ou absent");
      return;
    }

    if (presenceStatut === 'absent' && !motifAbsence.trim()) {
      Alert.alert("Erreur", "Veuillez indiquer le motif d'absence");
      return;
    }

    setLoading(true);
    try {
      const enteredPin = getPinString();

      // Vérifier le PIN
      const isPinValid = await verifyPin(enteredPin);
      if (!isPinValid) {
        setPinError("Code PIN incorrect");
        setLoading(false);
        return;
      }

      let savedOffline = false;

      if (isConnected) {
        // ✅ Connecté: upload direct
        await uploadPhoto(tourneeId, siteId, enteredPin);
        console.log("✅ Présence enregistrée en ligne");
      } else {
        // ✅ Hors ligne: sauvegarde locale
        await saveLocalPresence(enteredPin);
        savedOffline = true;
        console.log("💾 Présence sauvegardée localement (hors ligne)");
      }

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setValidationComplete(true);

      const successMessage = presenceStatut === 'present' 
        ? "Présence validée avec succès" 
        : "Absence enregistrée avec succès";
      
      const offlineMessage = savedOffline 
        ? "\n\n📱 Mode hors ligne: la donnée sera synchronisée automatiquement dès que la connexion sera rétablie."
        : "";

      Alert.alert(
        "Succès",
        `${successMessage}${offlineMessage}`,
        [
          {
            text: "OK",
            onPress: () => {
              navigation.replace("TourneeDetails", { tourneeId });
            },
          },
        ]
      );
    } catch (error: any) {
      console.error("❌ Erreur:", error);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);

      const errorMessage =
        error.response?.data?.message ||
        error.response?.data?.error ||
        error.message ||
        "Impossible de valider le site";

      Alert.alert("Erreur", errorMessage);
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
          barcodeScannerSettings={{ barcodeTypes: ["qr"] }}
        />
        <TouchableOpacity
          style={styles.closeScanner}
          onPress={() => setShowQRScanner(false)}
        >
          <IconButton icon="close" size={30} iconColor="white" />
        </TouchableOpacity>
        <View style={styles.scannerOverlay}>
          <View style={styles.scannerFrame} />
          <Text style={styles.scannerText}>Scannez le QR code du site</Text>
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

          {/* ✅ Indicateur de connexion */}
          <View style={[styles.geoIndicator, { backgroundColor: isConnected ? '#e8f5e9' : '#fff3e0' }]}>
            <MaterialCommunityIcons
              name={isConnected ? "wifi" : "wifi-off"}
              size={20}
              color={isConnected ? "#27ae60" : "#f39c12"}
            />
            <Text style={[styles.geoText, { color: isConnected ? "#27ae60" : "#f39c12" }]}>
              {isConnected ? "Connecté" : "Mode hors ligne"}
            </Text>
          </View>

          <View style={styles.geoIndicator}>
            <MaterialCommunityIcons
              name={geoStatus === "acquise" ? "check-circle" : "alert-circle"}
              size={20}
              color={geoStatus === "acquise" ? "#27ae60" : "#f39c12"}
            />
            <Text
              style={[
                styles.geoText,
                geoStatus === "acquise" ? styles.geoSuccess : styles.geoWarning,
              ]}
            >
              {geoStatus === "acquise"
                ? "Position acquise"
                : geoStatus === "erreur"
                ? "Position non disponible"
                : "Acquisition de la position..."}
            </Text>
          </View>

          {location && siteLatitude && siteLongitude && (
            <View style={styles.distanceIndicator}>
              <MaterialCommunityIcons
                name="map-marker-distance"
                size={20}
                color="#666"
              />
              <Text style={styles.distanceText}>
                Distance: {Math.round(
                  calculateDistance(
                    location.latitude,
                    location.longitude,
                    siteLatitude,
                    siteLongitude
                  )
                )}m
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
              textColor="#ffffff"
            >
              Scanner le QR code
            </Button>
          </Card.Content>
        </Card>
      )}

      {/* Étape 2: Code PIN contrôleur */}
      {step === 2 && (
        <Card style={styles.card}>
          <Card.Title title="Étape 2: Code PIN contrôleur" />
          <Card.Content>
            <Text style={styles.pinLabel}>
              Saisissez votre code PIN à 5 chiffres
            </Text>

            <View style={styles.pinContainer}>
              {pinCode.map((digit, index) => (
                <TextInput
                  key={index}
                  ref={(ref: any) => (pinInputs.current[index] = ref)}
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
              Code confidentiel du contrôleur (5 chiffres)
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

      {/* Étape 3: Statut présence + Photo + Commentaire */}
      {step === 3 && (
        <Card style={styles.card}>
          <Card.Title title="Étape 3: Validation de présence" />
          <Card.Content>
            <Text style={styles.sectionTitle}>👤 Statut de l'agent</Text>
            <View style={styles.choiceContainer}>
              <TouchableOpacity
                style={[
                  styles.choiceButton,
                  presenceStatut === 'present' && styles.choiceButtonSelected,
                  { backgroundColor: presenceStatut === 'present' ? '#27ae60' : '#f0f0f0' }
                ]}
                onPress={() => {
                  setPresenceStatut('present');
                  setMotifAbsence('');
                }}
              >
                <MaterialCommunityIcons 
                  name="check-circle" 
                  size={24} 
                  color={presenceStatut === 'present' ? 'white' : '#666'} 
                />
                <Text style={[
                  styles.choiceText,
                  presenceStatut === 'present' && styles.choiceTextSelected
                ]}>Présent</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.choiceButton,
                  presenceStatut === 'absent' && styles.choiceButtonSelected,
                  { backgroundColor: presenceStatut === 'absent' ? '#e74c3c' : '#f0f0f0' }
                ]}
                onPress={() => setPresenceStatut('absent')}
              >
                <MaterialCommunityIcons 
                  name="close-circle" 
                  size={24} 
                  color={presenceStatut === 'absent' ? 'white' : '#666'} 
                />
                <Text style={[
                  styles.choiceText,
                  presenceStatut === 'absent' && styles.choiceTextSelected
                ]}>Absent</Text>
              </TouchableOpacity>
            </View>

            {presenceStatut === 'absent' && (
              <View style={styles.motifSection}>
                <Text style={styles.sectionTitle}>📝 Motif d'absence *</Text>
                <TextInput
                  mode="outlined"
                  value={motifAbsence}
                  onChangeText={setMotifAbsence}
                  placeholder="Ex: Congé, Maladie, Déplacement, Grève..."
                  multiline
                  numberOfLines={2}
                  style={styles.motifInput}
                />
              </View>
            )}

            <Text style={styles.sectionTitle}>📸 Photo de contrôle *</Text>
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
                  textColor="#ffffff"
                >
                  Prendre une photo
                </Button>
              </View>
            ) : (
              <View style={styles.photoSuccess}>
                <MaterialCommunityIcons
                  name="check-circle"
                  size={30}
                  color="#27ae60"
                />
                <Text style={styles.successText}>Photo prise</Text>
              </View>
            )}

            <View style={styles.commentaireSection}>
              <Text style={styles.sectionTitle}>💬 Commentaire (optionnel)</Text>
              <TextInput
                mode="outlined"
                value={commentaire}
                onChangeText={setCommentaire}
                placeholder="Ajouter un commentaire..."
                multiline
                numberOfLines={3}
                style={styles.commentaireInput}
              />
            </View>

            <Button
              mode="contained"
              onPress={() => setStep(4)}
              style={styles.button}
              disabled={!photo || !presenceStatut || (presenceStatut === 'absent' && !motifAbsence.trim())}
              textColor="#ffffff"
            >
              Continuer
            </Button>
          </Card.Content>
        </Card>
      )}

      {/* Étape 4: Confirmation */}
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
                <Text style={styles.summaryText}>Code PIN contrôleur saisi</Text>
              </View>
              <View style={styles.summaryItem}>
                <MaterialCommunityIcons
                  name={presenceStatut === 'present' ? 'check-circle' : 'close-circle'}
                  size={20}
                  color={presenceStatut === 'present' ? '#27ae60' : '#e74c3c'}
                />
                <Text style={styles.summaryText}>
                  Agent {presenceStatut === 'present' ? 'PRÉSENT' : 'ABSENT'}
                </Text>
              </View>
              {presenceStatut === 'absent' && motifAbsence && (
                <View style={styles.summaryItem}>
                  <MaterialCommunityIcons name="message-text" size={20} color="#e74c3c" />
                  <Text style={styles.summaryText}>Motif: {motifAbsence}</Text>
                </View>
              )}
              <View style={styles.summaryItem}>
                <MaterialCommunityIcons name="camera" size={20} color="#27ae60" />
                <Text style={styles.summaryText}>Photo prise</Text>
              </View>
              {commentaire ? (
                <View style={styles.summaryItem}>
                  <MaterialCommunityIcons name="comment-text" size={20} color="#27ae60" />
                  <Text style={styles.summaryText}>Commentaire ajouté</Text>
                </View>
              ) : null}
              <View style={styles.summaryItem}>
                <MaterialCommunityIcons
                  name={geoStatus === "acquise" ? "map-marker" : "map-marker-off"}
                  size={20}
                  color={geoStatus === "acquise" ? "#27ae60" : "#f39c12"}
                />
                <Text
                  style={[
                    styles.summaryText,
                    geoStatus !== "acquise" && styles.textWarning,
                  ]}
                >
                  {geoStatus === "acquise"
                    ? "Position enregistrée"
                    : "Position non disponible"}
                </Text>
              </View>
              {!isConnected && (
                <View style={[styles.summaryItem, styles.offlineWarning]}>
                  <MaterialCommunityIcons name="wifi-off" size={20} color="#f39c12" />
                  <Text style={[styles.summaryText, { color: "#f39c12" }]}>
                    Mode hors ligne - Données sauvegardées localement
                  </Text>
                </View>
              )}
            </View>

            <Button
              mode="contained"
              onPress={handleValidate}
              loading={loading}
              disabled={loading}
              style={[styles.button, styles.validateButton]}
              icon="check"
              textColor="#ffffff"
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
        textColor="#e74c3c"
      >
        Annuler
      </Button>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f5f5f5",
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
    fontWeight: "bold",
    color: "#2c3e50",
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 18,
    color: "#2c3e50",
    marginBottom: 4,
  },
  address: {
    fontSize: 14,
    color: "#666",
    marginBottom: 4,
  },
  ordre: {
    fontSize: 14,
    color: "#666",
    marginTop: 8,
  },
  geoIndicator: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 12,
    padding: 8,
    backgroundColor: "#f8f8f8",
    borderRadius: 8,
  },
  geoText: {
    marginLeft: 8,
    fontSize: 14,
  },
  geoSuccess: {
    color: "#27ae60",
  },
  geoWarning: {
    color: "#f39c12",
  },
  distanceIndicator: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 8,
    padding: 8,
    backgroundColor: "#f0f0f0",
    borderRadius: 8,
  },
  distanceText: {
    marginLeft: 8,
    fontSize: 14,
    color: "#666",
  },
  pinLabel: {
    fontSize: 16,
    marginBottom: 16,
    textAlign: "center",
  },
  pinContainer: {
    flexDirection: "row",
    justifyContent: "center",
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
    backgroundColor: "#2c3e50",
  },
  validateButton: {
    backgroundColor: "#27ae60",
  },
  cancelButton: {
    margin: 16,
    marginTop: 0,
    borderColor: "#e74c3c",
  },
  photoObligatoire: {
    color: "#e74c3c",
    fontSize: 16,
    textAlign: "center",
    marginBottom: 16,
  },
  photoSuccess: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  successText: {
    color: "#27ae60",
    fontSize: 16,
    marginLeft: 8,
  },
  summaryContainer: {
    marginBottom: 16,
  },
  summaryItem: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 6,
  },
  summaryText: {
    marginLeft: 12,
    fontSize: 16,
    color: "#2c3e50",
  },
  textWarning: {
    color: "#f39c12",
  },
  offlineWarning: {
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: "#f0f0f0",
  },
  closeScanner: {
    position: "absolute",
    top: 40,
    right: 20,
    zIndex: 10,
    backgroundColor: "rgba(0,0,0,0.6)",
    borderRadius: 30,
  },
  scannerOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: "center",
    alignItems: "center",
  },
  scannerFrame: {
    width: 250,
    height: 250,
    borderWidth: 2,
    borderColor: "#fff",
    backgroundColor: "transparent",
    borderRadius: 12,
  },
  scannerText: {
    color: "white",
    fontSize: 16,
    marginTop: 20,
    backgroundColor: "rgba(0,0,0,0.6)",
    padding: 10,
    borderRadius: 8,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#2c3e50",
    marginTop: 16,
    marginBottom: 8,
  },
  commentaireSection: {
    marginTop: 16,
    borderTopWidth: 1,
    borderTopColor: "#f0f0f0",
    paddingTop: 16,
  },
  commentaireInput: {
    backgroundColor: "#fff",
    marginBottom: 8,
  },
  choiceContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginVertical: 16,
  },
  choiceButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    flex: 0.45,
    justifyContent: 'center',
  },
  choiceButtonSelected: {
    elevation: 3,
  },
  choiceText: {
    marginLeft: 8,
    fontSize: 16,
    color: '#666',
  },
  choiceTextSelected: {
    color: 'white',
    fontWeight: 'bold',
  },
  motifSection: {
    marginTop: 16,
    marginBottom: 16,
    padding: 16,
    backgroundColor: '#fff3f3',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e74c3c',
  },
  motifInput: {
    backgroundColor: '#fff',
    marginTop: 8,
  },
});

export default ValidateSiteScreen;