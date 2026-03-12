// mobile/src/screens/agent/AgentDashboardScreen.tsx
import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
} from 'react-native';
import {
  Text,
  Card,
  Button,
  ActivityIndicator,
  Avatar,
  Chip,
} from 'react-native-paper';
import { CustomHeader } from '../../components/CustomHeader';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useAuth } from '../../hooks/useAuth';
import { agentService, AgentPresence, AgentStats } from '../../services/agentService';
import { useFocusEffect } from '@react-navigation/native';
import * as Location from 'expo-location';
import { LinearGradient } from 'expo-linear-gradient';

export const AgentDashboardScreen = ({ navigation }: any) => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [currentLocation, setCurrentLocation] = useState<any>(null);
  const [todayPresences, setTodayPresences] = useState<AgentPresence[]>([]);
  const [recentPresences, setRecentPresences] = useState<AgentPresence[]>([]);
  const [stats, setStats] = useState<AgentStats>({
    total: 0,
    validees: 0,
    enAttente: 0,
    rejetees: 0,
    mois: 0,
  });

  useEffect(() => {
    loadData();
    getCurrentLocation();
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [])
  );

  const getCurrentLocation = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === 'granted') {
        const location = await Location.getCurrentPositionAsync({});
        setCurrentLocation(location);
      }
    } catch (error) {
      console.error("Erreur géolocalisation:", error);
    }
  };

  const loadData = async () => {
    setLoading(true);
    try {
      console.log('📡 Chargement des données agent...');
      
      // Charger les données en parallèle
      const [presences, statsData] = await Promise.all([
        agentService.getMyPresences(),
        agentService.getMyStats(),
      ]);

      console.log('✅ Données chargées:', presences.length, 'présences');
      
      // Filtrer les présences du jour
      const today = new Date().toISOString().split('T')[0];
      const todayPres = presences.filter(p => 
        p.dateDebut.startsWith(today) || p.statut === 'en_attente'
      );
      
      // Prendre les 3 dernières présences pour l'historique
      const recent = presences
        .filter(p => p.statut !== 'en_attente')
        .sort((a, b) => new Date(b.dateDebut).getTime() - new Date(a.dateDebut).getTime())
        .slice(0, 3);

      setTodayPresences(todayPres);
      setRecentPresences(recent);
      setStats(statsData);
      
    } catch (error) {
      console.error('❌ Erreur chargement données:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
    const R = 6371e3; // Rayon de la Terre en mètres
    const φ1 = (lat1 * Math.PI) / 180;
    const φ2 = (lat2 * Math.PI) / 180;
    const Δφ = ((lat2 - lat1) * Math.PI) / 180;
    const Δλ = ((lon2 - lon1) * Math.PI) / 180;

    const a = Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
              Math.cos(φ1) * Math.cos(φ2) *
              Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return R * c; // Distance en mètres
  };

  const getStatutColor = (statut: string) => {
    switch (statut) {
      case 'validee': return '#27ae60';
      case 'en_attente': return '#f39c12';
      case 'rejetee': return '#e74c3c';
      case 'en_cours': return '#3498db';
      default: return '#95a5a6';
    }
  };

  const getStatutIcon = (statut: string) => {
    switch (statut) {
      case 'validee': return 'check-circle';
      case 'en_attente': return 'clock';
      case 'rejetee': return 'close-circle';
      case 'en_cours': return 'play-circle';
      default: return 'help-circle';
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString('fr-FR', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatDay = (dateString: string) => {
    const date = new Date(dateString);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (date.toDateString() === today.toDateString()) {
      return "Aujourd'hui";
    } else if (date.toDateString() === yesterday.toDateString()) {
      return "Hier";
    } else {
      return date.toLocaleDateString('fr-FR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      });
    }
  };

  if (loading && !refreshing) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#2c3e50" />
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    >
      {/* En-tête avec profil */}
      <LinearGradient
        colors={['#2c3e50', '#3498db']}
        style={styles.header}
      >
        <View style={styles.profileRow}>
          <Avatar.Text
            size={70}
            label={`${user?.prenom?.[0] || ''}${user?.nom?.[0] || ''}`}
            style={styles.avatar}
          />
          <View style={styles.profileInfo}>
            <Text style={styles.greeting}>Bonjour,</Text>
            <Text style={styles.userName}>{user?.prenom} {user?.nom}</Text>
            <Chip icon="shield-account" style={styles.roleChip}>
              Agent
            </Chip>
          </View>
        </View>
      </LinearGradient>
      <CustomHeader navigation={navigation} title="" />
      {/* Cartes de statistiques */}
      <View style={styles.statsGrid}>
        <Card style={[styles.statCard, { backgroundColor: '#3498db' }]}>
          <Card.Content>
            <MaterialCommunityIcons name="calendar-check" size={30} color="white" />
            <Text style={styles.statNumber}>{stats.total}</Text>
            <Text style={styles.statLabel}>Total</Text>
          </Card.Content>
        </Card>

        <Card style={[styles.statCard, { backgroundColor: '#27ae60' }]}>
          <Card.Content>
            <MaterialCommunityIcons name="check-circle" size={30} color="white" />
            <Text style={styles.statNumber}>{stats.validees}</Text>
            <Text style={styles.statLabel}>Validées</Text>
          </Card.Content>
        </Card>

        <Card style={[styles.statCard, { backgroundColor: '#f39c12' }]}>
          <Card.Content>
            <MaterialCommunityIcons name="clock" size={30} color="white" />
            <Text style={styles.statNumber}>{stats.enAttente}</Text>
            <Text style={styles.statLabel}>En attente</Text>
          </Card.Content>
        </Card>

        <Card style={[styles.statCard, { backgroundColor: '#9b59b6' }]}>
          <Card.Content>
            <MaterialCommunityIcons name="calendar-month" size={30} color="white" />
            <Text style={styles.statNumber}>{stats.mois}</Text>
            <Text style={styles.statLabel}>Ce mois</Text>
          </Card.Content>
        </Card>
      </View>

      {/* Présences du jour */}
      <Card style={styles.sectionCard}>
        <Card.Title
          title="À valider aujourd'hui"
          titleStyle={styles.sectionTitle}
          left={(props) => <MaterialCommunityIcons {...props} name="calendar-today" />}
        />
        <Card.Content>
          {todayPresences.length === 0 ? (
            <Text style={styles.emptyText}>Aucune présence à valider aujourd'hui</Text>
          ) : (
            todayPresences.map((presence) => (
              <TouchableOpacity
                key={presence.id}
                onPress={() => navigation.navigate('ValidatePresence', {
                  presenceId: presence.id,
                  site: {
                    id: presence.siteId,
                    nom: presence.siteNom,
                    adresse: presence.siteAdresse,
                    latitude: presence.siteLatitude,
                    longitude: presence.siteLongitude,
                  }
                })}
              >
                <Card style={styles.presenceCard}>
                  <Card.Content>
                    <View style={styles.presenceHeader}>
                      <View style={styles.presenceInfo}>
                        <Text style={styles.siteName}>{presence.siteNom}</Text>
                        <Text style={styles.siteAddress} numberOfLines={1}>
                          {presence.siteAdresse}
                        </Text>
                      </View>
                      <Chip
                        icon={getStatutIcon(presence.statut)}
                        style={[styles.statusChip, { backgroundColor: getStatutColor(presence.statut) }]}
                        textStyle={{ color: 'white' }}
                      >
                        {presence.statut === 'en_attente' ? 'À valider' : presence.statut}
                      </Chip>
                    </View>
                    <View style={styles.presenceFooter}>
                      <View style={styles.timeInfo}>
                        <MaterialCommunityIcons name="clock-outline" size={16} color="#666" />
                        <Text style={styles.timeText}>
                          {formatDate(presence.dateDebut)}
                        </Text>
                      </View>
                      {presence.statut === 'en_attente' && (
                        <Button
                          mode="contained"
                          onPress={() => navigation.navigate('ValidatePresence', {
                            presenceId: presence.id,
                            site: {
                              id: presence.siteId,
                              nom: presence.siteNom,
                              adresse: presence.siteAdresse,
                            }
                          })}
                          style={styles.validateButton}
                          labelStyle={styles.validateButtonLabel}
                        >
                          Valider
                        </Button>
                      )}
                    </View>
                  </Card.Content>
                </Card>
              </TouchableOpacity>
            ))
          )}
        </Card.Content>
      </Card>

      {/* Historique récent */}
      {recentPresences.length > 0 && (
        <Card style={styles.sectionCard}>
          <Card.Title
            title="Dernières présences"
            titleStyle={styles.sectionTitle}
            left={(props) => <MaterialCommunityIcons {...props} name="history" />}
          />
          <Card.Content>
            {recentPresences.map((presence) => (
              <TouchableOpacity
                key={presence.id}
                onPress={() => navigation.navigate('PresenceHistory')}
              >
                <View style={styles.historyItem}>
                  <View style={styles.historyInfo}>
                    <Text style={styles.historySite}>{presence.siteNom}</Text>
                    <Text style={styles.historyDate}>
                      {formatDay(presence.dateDebut)} à {formatDate(presence.dateDebut)}
                    </Text>
                  </View>
                  <Chip
                    icon={getStatutIcon(presence.statut)}
                    style={[styles.historyChip, { backgroundColor: getStatutColor(presence.statut) }]}
                    textStyle={{ color: 'white', fontSize: 12 }}
                  >
                    {presence.statut}
                  </Chip>
                </View>
              </TouchableOpacity>
            ))}
          </Card.Content>
        </Card>
      )}

      {/* Actions rapides */}
      <View style={styles.quickActions}>
        <Button
          mode="contained"
          onPress={() => navigation.navigate('QRScanner')}
          style={[styles.actionButton, { backgroundColor: '#2c3e50' }]}
          icon="qrcode-scan"
        >
          Scanner QR
        </Button>
        <Button
          mode="outlined"
          onPress={() => navigation.navigate('PresenceHistory')}
          style={styles.actionButton}
          icon="history"
        >
          Voir tout
        </Button>
      </View>
    </ScrollView>
  );
};

// Styles (inchangés)
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    padding: 20,
    paddingTop: 40,
    paddingBottom: 30,
  },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    marginRight: 16,
  },
  profileInfo: {
    flex: 1,
  },
  greeting: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 14,
  },
  userName: {
    color: 'white',
    fontSize: 22,
    fontWeight: 'bold',
    marginVertical: 4,
  },
  roleChip: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignSelf: 'flex-start',
    height: 35,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 8,
    marginTop: -10,
  },
  statCard: {
    width: '48%',
    margin: '1%',
    borderRadius: 12,
    elevation: 4,
  },
  statNumber: {
    fontSize: 28,
    fontWeight: 'bold',
    color: 'white',
    marginTop: 8,
  },
  statLabel: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
  },
  sectionCard: {
    margin: 16,
    marginTop: 8,
    marginBottom: 8,
    borderRadius: 12,
    elevation: 2,
  },
  sectionTitle: {
    color: '#2c3e50',
    fontWeight: 'bold',
  },
  presenceCard: {
    marginBottom: 12,
    borderRadius: 10,
    backgroundColor: '#f8f9fa',
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  presenceHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  presenceInfo: {
    flex: 1,
    marginRight: 8,
  },
  siteName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 2,
  },
  siteAddress: {
    fontSize: 12,
    color: '#666',
  },
  statusChip: {
    height: 28,
  },
  presenceFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  timeInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  timeText: {
    marginLeft: 4,
    fontSize: 12,
    color: '#666',
  },
  validateButton: {
    backgroundColor: '#27ae60',
    borderRadius: 8,
    height: 32,
  },
  validateButtonLabel: {
    fontSize: 12,
    marginHorizontal: 8,
  },
  historyItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  historyInfo: {
    flex: 1,
  },
  historySite: {
    fontSize: 14,
    fontWeight: '500',
    color: '#2c3e50',
  },
  historyDate: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  historyChip: {
    height: 24,
    marginLeft: 8,
  },
  quickActions: {
    flexDirection: 'row',
    padding: 16,
    paddingTop: 8,
    justifyContent: 'space-around',
  },
  actionButton: {
    flex: 1,
    marginHorizontal: 8,
  },
  emptyText: {
    textAlign: 'center',
    color: '#666',
    padding: 20,
  },
});