// mobile/src/components/SyncStatus.tsx
import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { Text, ActivityIndicator, Badge } from 'react-native-paper';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useNetworkSync } from '../hooks/useNetworkSync';

interface SyncStatusProps {
  onPress?: () => void;
  showLabel?: boolean;
}

export const SyncStatus: React.FC<SyncStatusProps> = ({ onPress, showLabel = true }) => {
  const { isConnected, isSyncing, pendingCount, sync } = useNetworkSync();

  const handlePress = async () => {
    if (isConnected && pendingCount > 0 && !isSyncing) {
      if (onPress) onPress();
      await sync();
    }
  };

  if (isSyncing) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="small" color="#2c3e50" />
        {showLabel && <Text style={styles.label}>Synchronisation...</Text>}
      </View>
    );
  }

  if (!isConnected) {
    return (
      <View style={styles.container}>
        <MaterialCommunityIcons name="wifi-off" size={20} color="#e74c3c" />
        {showLabel && <Text style={[styles.label, styles.offline]}>Hors ligne</Text>}
      </View>
    );
  }

  if (pendingCount > 0) {
    return (
      <TouchableOpacity onPress={handlePress} style={styles.container}>
        <View style={styles.badgeContainer}>
          <MaterialCommunityIcons name="cloud-upload" size={20} color="#f39c12" />
          <Badge style={styles.badge}>{pendingCount}</Badge>
        </View>
        {showLabel && <Text style={[styles.label, styles.pending]}>En attente de sync</Text>}
      </TouchableOpacity>
    );
  }

  return (
    <View style={styles.container}>
      <MaterialCommunityIcons name="cloud-check" size={20} color="#27ae60" />
      {showLabel && <Text style={styles.label}>Synchronisé</Text>}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  label: {
    marginLeft: 6,
    fontSize: 12,
    color: '#666',
  },
  offline: {
    color: '#e74c3c',
  },
  pending: {
    color: '#f39c12',
  },
  badgeContainer: {
    position: 'relative',
  },
  badge: {
    position: 'absolute',
    top: -8,
    right: -8,
    backgroundColor: '#e74c3c',
    fontSize: 10,
    minWidth: 18,
    height: 18,
  },
});