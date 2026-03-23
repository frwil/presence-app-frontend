// mobile/src/components/SyncStatus.tsx
import React from 'react';
import { View, StyleSheet, TouchableOpacity, Modal, ActivityIndicator as RNActivityIndicator } from 'react-native';
import { Text, ActivityIndicator, Badge, ProgressBar, Button } from 'react-native-paper';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useOfflineSync } from '../hooks/useOfflineSync';

interface SyncStatusProps {
  onPress?: () => void;
  showLabel?: boolean;
  showProgress?: boolean;
}

export const SyncStatus: React.FC<SyncStatusProps> = ({ 
  onPress, 
  showLabel = true,
  showProgress = false 
}) => {
  const { 
    isConnected, 
    isSyncing, 
    pendingCount, 
    syncProgress, 
    lastSync, 
    sync 
  } = useOfflineSync();

  const [showModal, setShowModal] = React.useState(false);

  const formatLastSync = (dateStr: string | null) => {
    if (!dateStr) return 'Jamais';
    const date = new Date(dateStr);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (minutes < 1) return 'À l\'instant';
    if (minutes < 60) return `Il y a ${minutes} min`;
    if (hours < 24) return `Il y a ${hours} h`;
    return `Il y a ${days} j`;
  };

  const getProgressPercentage = () => {
    if (!syncProgress || syncProgress.total === 0) return 0;
    return (syncProgress.current / syncProgress.total) * 100;
  };

  const handlePress = async () => {
    if (isConnected && pendingCount > 0 && !isSyncing) {
      if (onPress) onPress();
      await sync();
    } else if (showProgress) {
      setShowModal(true);
    }
  };

  // État de synchronisation
  if (isSyncing && syncProgress) {
    return (
      <>
        <TouchableOpacity onPress={() => setShowModal(true)} style={styles.container}>
          <View style={[styles.statusContainer, styles.syncing]}>
            <ActivityIndicator size="small" color="#2c3e50" />
            {showLabel && (
              <View style={styles.labelContainer}>
                <Text style={styles.label}>Synchronisation...</Text>
                <Text style={styles.progressText}>
                  {Math.round(getProgressPercentage())}%
                </Text>
              </View>
            )}
          </View>
        </TouchableOpacity>

        <Modal
          visible={showModal}
          transparent
          animationType="fade"
          onRequestClose={() => setShowModal(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <Text style={styles.modalTitle}>Synchronisation en cours</Text>
              <View style={styles.progressContainer}>
                <ProgressBar 
                  progress={getProgressPercentage() / 100} 
                  color="#27ae60"
                  style={styles.progressBar}
                />
                <Text style={styles.modalProgressText}>
                  {syncProgress.message} ({syncProgress.current}/{syncProgress.total})
                </Text>
              </View>
              <View style={styles.modalDetails}>
                <Text style={styles.modalDetailText}>
                  Téléchargement des données...
                </Text>
              </View>
              <Button 
                mode="text" 
                onPress={() => setShowModal(false)}
                style={styles.modalButton}
              >
                Minimiser
              </Button>
            </View>
          </View>
        </Modal>
      </>
    );
  }

  // Mode hors ligne
  if (!isConnected) {
    return (
      <TouchableOpacity onPress={handlePress} style={styles.container}>
        <View style={[styles.statusContainer, styles.offline]}>
          <MaterialCommunityIcons name="wifi-off" size={18} color="#e74c3c" />
          {showLabel && (
            <>
              <Text style={[styles.label, styles.offlineText]}>Hors ligne</Text>
              {pendingCount > 0 && (
                <Badge style={styles.pendingBadge}>{pendingCount}</Badge>
              )}
            </>
          )}
        </View>
      </TouchableOpacity>
    );
  }

  // En attente de synchronisation
  if (pendingCount > 0) {
    return (
      <TouchableOpacity onPress={handlePress} style={styles.container}>
        <View style={[styles.statusContainer, styles.pending]}>
          <View style={styles.badgeContainer}>
            <MaterialCommunityIcons name="cloud-upload" size={18} color="#f39c12" />
            <Badge style={styles.badge}>{pendingCount}</Badge>
          </View>
          {showLabel && (
            <Text style={[styles.label, styles.pendingText]}>
              {pendingCount} élément{pendingCount > 1 ? 's' : ''} à synchroniser
            </Text>
          )}
        </View>
      </TouchableOpacity>
    );
  }

  // Synchronisé
  return (
    <TouchableOpacity onPress={handlePress} style={styles.container}>
      <View style={[styles.statusContainer, styles.synced]}>
        <MaterialCommunityIcons name="cloud-check" size={18} color="#27ae60" />
        {showLabel && (
          <Text style={[styles.label, styles.syncedText]}>
            {lastSync ? `Sync ${formatLastSync(lastSync)}` : 'Synchronisé'}
          </Text>
        )}
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 4,
  },
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 16,
  },
  labelContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 6,
  },
  label: {
    fontSize: 12,
    fontWeight: '500',
    marginLeft: 6,
  },
  progressText: {
    fontSize: 10,
    color: '#2c3e50',
    marginLeft: 4,
  },
  syncing: {
    backgroundColor: '#f0f0f0',
  },
  offline: {
    backgroundColor: '#fff3e0',
  },
  offlineText: {
    color: '#e74c3c',
  },
  pending: {
    backgroundColor: '#fff3e0',
  },
  pendingText: {
    color: '#f39c12',
  },
  synced: {
    backgroundColor: '#e8f5e9',
  },
  syncedText: {
    color: '#27ae60',
  },
  badgeContainer: {
    position: 'relative',
  },
  badge: {
    position: 'absolute',
    top: -10,
    right: -10,
    backgroundColor: '#e74c3c',
    fontSize: 10,
    minWidth: 18,
    height: 18,
  },
  pendingBadge: {
    marginLeft: 6,
    backgroundColor: '#e74c3c',
    fontSize: 10,
    minWidth: 18,
    height: 18,
  },
  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 20,
    width: '85%',
    maxWidth: 320,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 16,
    textAlign: 'center',
  },
  progressContainer: {
    marginBottom: 16,
  },
  progressBar: {
    height: 8,
    borderRadius: 4,
    marginBottom: 8,
  },
  modalProgressText: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
  },
  modalDetails: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  modalDetailText: {
    fontSize: 12,
    color: '#999',
    textAlign: 'center',
  },
  modalButton: {
    marginTop: 16,
  },
});

export default SyncStatus;