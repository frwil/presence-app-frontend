// mobile/src/screens/agent/QRScannerScreen.tsx
import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  Text,
  TouchableOpacity,
  Alert,
  Dimensions,
} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Button, ActivityIndicator, Card } from 'react-native-paper';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import * as Haptics from 'expo-haptics';
import { useFocusEffect } from '@react-navigation/native';

interface QRData {
  siteId: string;
  code: string;
  type: string;
  timestamp: number;
}

export const QRScannerScreen = ({ navigation, route }: any) => {
  const [permission, requestPermission] = useCameraPermissions();
  const [scanning, setScanning] = useState(true);
  const [flash, setFlash] = useState(false);
  const [lastScanned, setLastScanned] = useState<string | null>(null);

  // Réinitialiser le scanner quand l'écran est focus
  useFocusEffect(
    React.useCallback(() => {
      setScanning(true);
      setLastScanned(null);
      return () => {
        setScanning(false);
      };
    }, [])
  );

  if (!permission) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color="#2c3e50" />
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View style={styles.container}>
        <Card style={styles.permissionCard}>
          <Card.Content>
            <MaterialCommunityIcons name="camera-off" size={60} color="#e74c3c" style={styles.icon} />
            <Text style={styles.permissionTitle}>Caméra requise</Text>
            <Text style={styles.permissionText}>
              Nous avons besoin de la caméra pour scanner les QR codes des sites.
            </Text>
            <Button
              mode="contained"
              onPress={requestPermission}
              style={styles.permissionButton}
              icon="camera"
            >
              Autoriser la caméra
            </Button>
          </Card.Content>
        </Card>
      </View>
    );
  }

  const handleBarCodeScanned = ({ data }: { data: string }) => {
    if (!scanning) return;
    
    // Éviter les scans multiples du même code
    if (lastScanned === data) return;
    setLastScanned(data);
    
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    
    try {
      // Essayer de parser le QR code comme JSON
      let qrData: QRData;
      try {
        qrData = JSON.parse(data);
      } catch {
        // Si ce n'est pas du JSON, on traite comme un simple ID
        qrData = {
          siteId: data,
          code: data,
          type: 'simple',
          timestamp: Date.now(),
        };
      }
      
      // Vérifier que le QR code est valide
      if (!qrData.siteId) {
        throw new Error('QR code invalide');
      }
      
      // Arrêter le scan après un code trouvé
      setScanning(false);
      
      // Vibration de succès
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      
      // Naviguer vers la validation avec les données
      navigation.navigate('ValidatePresence', {
        siteId: qrData.siteId,
        qrData: qrData,
        fromScanner: true,
      });
      
    } catch (error) {
      Alert.alert(
        'QR Code invalide',
        'Le QR code scanné n\'est pas valide. Veuillez réessayer.',
        [
          {
            text: 'OK',
            onPress: () => {
              setLastScanned(null);
              setScanning(true);
            },
          },
        ]
      );
    }
  };

  const toggleFlash = () => {
    setFlash(!flash);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  return (
    <View style={styles.container}>
      <CameraView
        style={styles.camera}
        facing="back"
        barcodeScannerSettings={{
          barcodeTypes: ['qr', 'pdf417', 'aztec'],
        }}
        onBarcodeScanned={handleBarCodeScanned}
        enableTorch={flash}
      >
        <View style={styles.overlay}>
          <View style={styles.topBar}>
            <TouchableOpacity
              style={styles.closeButton}
              onPress={() => navigation.goBack()}
            >
              <MaterialCommunityIcons name="close" size={30} color="white" />
            </TouchableOpacity>
            
            <TouchableOpacity
              style={[styles.flashButton, flash && styles.flashActive]}
              onPress={toggleFlash}
            >
              <MaterialCommunityIcons
                name={flash ? 'flash' : 'flash-off'}
                size={24}
                color="white"
              />
            </TouchableOpacity>
          </View>

          <View style={styles.scanArea}>
            <View style={styles.scanFrame}>
              <View style={[styles.corner, styles.cornerTL]} />
              <View style={[styles.corner, styles.cornerTR]} />
              <View style={[styles.corner, styles.cornerBL]} />
              <View style={[styles.corner, styles.cornerBR]} />
            </View>
            
            <Text style={styles.scanText}>
              Placez le QR code dans le cadre
            </Text>
          </View>

          <View style={styles.bottomBar}>
            <Text style={styles.bottomText}>
              Scannez le QR code affiché sur le site
            </Text>
          </View>
        </View>
      </CameraView>
    </View>
  );
};

const { width } = Dimensions.get('window');
const scanSize = width * 0.7;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  camera: {
    flex: 1,
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'space-between',
    padding: 20,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 20,
  },
  closeButton: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  flashButton: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  flashActive: {
    backgroundColor: '#f39c12',
  },
  scanArea: {
    alignItems: 'center',
  },
  scanFrame: {
    width: scanSize,
    height: scanSize,
    position: 'relative',
  },
  corner: {
    position: 'absolute',
    width: 30,
    height: 30,
    borderColor: '#fff',
  },
  cornerTL: {
    top: 0,
    left: 0,
    borderTopWidth: 4,
    borderLeftWidth: 4,
  },
  cornerTR: {
    top: 0,
    right: 0,
    borderTopWidth: 4,
    borderRightWidth: 4,
  },
  cornerBL: {
    bottom: 0,
    left: 0,
    borderBottomWidth: 4,
    borderLeftWidth: 4,
  },
  cornerBR: {
    bottom: 0,
    right: 0,
    borderBottomWidth: 4,
    borderRightWidth: 4,
  },
  scanText: {
    color: 'white',
    fontSize: 16,
    marginTop: 20,
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 25,
  },
  bottomBar: {
    alignItems: 'center',
    paddingBottom: 30,
  },
  bottomText: {
    color: 'white',
    fontSize: 14,
    textAlign: 'center',
  },
  permissionCard: {
    margin: 20,
    padding: 20,
    borderRadius: 12,
    elevation: 4,
  },
  icon: {
    textAlign: 'center',
    marginBottom: 20,
  },
  permissionTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 10,
    color: '#2c3e50',
  },
  permissionText: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 20,
    color: '#666',
  },
  permissionButton: {
    backgroundColor: '#2c3e50',
    paddingVertical: 8,
  },
});