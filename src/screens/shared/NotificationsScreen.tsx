// mobile/src/screens/shared/NotificationsScreen.tsx
import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  Alert,
} from 'react-native';
import {
  Text,
  Card,
  ActivityIndicator,
  Chip,
  Button,
  IconButton,
  Avatar,
  Divider,
  FAB,
} from 'react-native-paper';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useFocusEffect } from '@react-navigation/native';
import { superviseurService } from '../../services/superviseurService';
import { useAuth } from '../../hooks/useAuth';
import * as Haptics from 'expo-haptics';

type NotificationType = 
  | 'tournee_rappel' 
  | 'tournee_debut' 
  | 'tournee_fin' 
  | 'validation' 
  | 'anomalie' 
  | 'retard' 
  | 'systeme';

type NotificationPriorite = 'basse' | 'moyenne' | 'haute' | 'critique';

interface Notification {
  id: number;
  type: NotificationType;
  titre: string;
  message: string;
  date: string;
  lu: boolean;
  priorite: NotificationPriorite;
  lien?: {
    ecran: string;
    params: any;
  };
  action?: {
    texte: string;
    handler: () => void;
  };
  expediteur?: {
    id: number;
    nom: string;
    prenom: string;
    avatar?: string;
  };
}

export const NotificationsScreen = ({ navigation }: any) => {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [filteredNotifications, setFilteredNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<'toutes' | 'non_lues' | 'lues'>('toutes');
  const [stats, setStats] = useState({
    total: 0,
    nonLues: 0,
    critiques: 0,
  });

  useFocusEffect(
    React.useCallback(() => {
      loadNotifications();
    }, [])
  );

  useEffect(() => {
    filterNotifications();
    calculateStats();
  }, [notifications, filter]);

  const loadNotifications = async () => {
    try {
      const data = await superviseurService.getNotifications();
      setNotifications(data);
    } catch (error) {
      console.error('Erreur chargement notifications:', error);
      // Données mockées pour le développement
      setNotifications(mockNotifications);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadNotifications();
  };

  const filterNotifications = () => {
    let filtered = [...notifications];

    if (filter === 'non_lues') {
      filtered = filtered.filter(n => !n.lu);
    } else if (filter === 'lues') {
      filtered = filtered.filter(n => n.lu);
    }

    // Trier par date (plus récent en premier)
    filtered.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    setFilteredNotifications(filtered);
  };

  const calculateStats = () => {
    const stats = {
      total: notifications.length,
      nonLues: notifications.filter(n => !n.lu).length,
      critiques: notifications.filter(n => n.priorite === 'critique' && !n.lu).length,
    };
    setStats(stats);
  };

  const handleMarkAsRead = async (id: number) => {
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      await superviseurService.markNotificationAsRead(id);
      setNotifications(notifications.map(n => 
        n.id === id ? { ...n, lu: true } : n
      ));
    } catch (error) {
      console.error('Erreur marquage notification:', error);
    }
  };

  const handleMarkAllAsRead = async () => {
    Alert.alert(
      'Marquer tout comme lu',
      'Voulez-vous marquer toutes les notifications comme lues ?',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Confirmer',
          onPress: async () => {
            try {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              await superviseurService.markAllAsRead();
              setNotifications(notifications.map(n => ({ ...n, lu: true })));
            } catch (error) {
              console.error('Erreur marquage tout:', error);
            }
          },
        },
      ]
    );
  };

  const handleNotificationPress = (notification: Notification) => {
    // Marquer comme lu
    if (!notification.lu) {
      handleMarkAsRead(notification.id);
    }

    // Navigation si lien présent
    if (notification.lien) {
      navigation.navigate(notification.lien.ecran, notification.lien.params);
    } else if (notification.action) {
      notification.action.handler();
    }
  };

  const getTimeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'À l\'instant';
    if (diffMins < 60) return `Il y a ${diffMins} min`;
    if (diffHours < 24) return `Il y a ${diffHours} h`;
    if (diffDays === 1) return 'Hier';
    return `Il y a ${diffDays} jours`;
  };

  const getTypeIcon = (type: NotificationType) => {
    switch (type) {
      case 'tournee_rappel': return 'calendar-clock';
      case 'tournee_debut': return 'play-circle';
      case 'tournee_fin': return 'stop-circle';
      case 'validation': return 'check-circle';
      case 'anomalie': return 'alert-circle';
      case 'retard': return 'clock-alert';
      case 'systeme': return 'cog';
      default: return 'bell';
    }
  };

  const getTypeColor = (type: NotificationType) => {
    switch (type) {
      case 'tournee_rappel': return '#3498db';
      case 'tournee_debut': return '#27ae60';
      case 'tournee_fin': return '#95a5a6';
      case 'validation': return '#27ae60';
      case 'anomalie': return '#e74c3c';
      case 'retard': return '#f39c12';
      case 'systeme': return '#2c3e50';
      default: return '#95a5a6';
    }
  };

  const getPrioriteColor = (priorite: NotificationPriorite) => {
    switch (priorite) {
      case 'basse': return '#3498db';
      case 'moyenne': return '#f39c12';
      case 'haute': return '#e67e22';
      case 'critique': return '#e74c3c';
      default: return '#95a5a6';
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
    <View style={styles.container}>
      {/* En-tête avec statistiques */}
      <View style={styles.header}>
        <Text style={styles.title}>Notifications</Text>
        <View style={styles.statsRow}>
          <View style={[styles.statItem, { backgroundColor: '#2c3e50' }]}>
            <Text style={styles.statValue}>{stats.total}</Text>
            <Text style={styles.statLabel}>Total</Text>
          </View>
          <View style={[styles.statItem, { backgroundColor: '#f39c12' }]}>
            <Text style={styles.statValue}>{stats.nonLues}</Text>
            <Text style={styles.statLabel}>Non lues</Text>
          </View>
          <View style={[styles.statItem, { backgroundColor: '#e74c3c' }]}>
            <Text style={styles.statValue}>{stats.critiques}</Text>
            <Text style={styles.statLabel}>Critiques</Text>
          </View>
        </View>
      </View>

      {/* Filtres */}
      <View style={styles.filtersContainer}>
        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filtersContent}
        >
          <Chip
            selected={filter === 'toutes'}
            onPress={() => setFilter('toutes')}
            style={[styles.filterChip, filter === 'toutes' && styles.filterChipSelected]}
            textStyle={filter === 'toutes' ? styles.filterTextSelected : {}}
          >
            Toutes
          </Chip>
          <Chip
            selected={filter === 'non_lues'}
            onPress={() => setFilter('non_lues')}
            style={[styles.filterChip, filter === 'non_lues' && styles.filterChipSelected]}
            textStyle={filter === 'non_lues' ? styles.filterTextSelected : { color: '#f39c12' }}
          >
            Non lues
          </Chip>
          <Chip
            selected={filter === 'lues'}
            onPress={() => setFilter('lues')}
            style={[styles.filterChip, filter === 'lues' && styles.filterChipSelected]}
            textStyle={filter === 'lues' ? styles.filterTextSelected : { color: '#95a5a6' }}
          >
            Lues
          </Chip>

          {stats.nonLues > 0 && (
            <Button
              mode="text"
              onPress={handleMarkAllAsRead}
              icon="check-all"
              style={styles.markAllButton}
            >
              Tout marquer comme lu
            </Button>
          )}
        </ScrollView>
      </View>

      {/* Liste des notifications */}
      <ScrollView
        style={styles.list}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {filteredNotifications.length === 0 ? (
          <Card style={styles.emptyCard}>
            <Card.Content>
              <MaterialCommunityIcons name="bell-off" size={50} color="#ccc" />
              <Text style={styles.emptyText}>Aucune notification</Text>
              {filter !== 'toutes' && (
                <Button mode="outlined" onPress={() => setFilter('toutes')}>
                  Voir toutes
                </Button>
              )}
            </Card.Content>
          </Card>
        ) : (
          filteredNotifications.map((notification, index) => (
            <TouchableOpacity
              key={notification.id}
              onPress={() => handleNotificationPress(notification)}
              onLongPress={() => !notification.lu && handleMarkAsRead(notification.id)}
              activeOpacity={0.7}
            >
              <Card style={[
                styles.notificationCard,
                !notification.lu && styles.notificationNonLue,
                notification.priorite === 'critique' && styles.notificationCritique,
              ]}>
                <Card.Content>
                  <View style={styles.notificationHeader}>
                    <View style={styles.headerLeft}>
                      <View style={[styles.typeIcon, { backgroundColor: getTypeColor(notification.type) }]}>
                        <MaterialCommunityIcons name={getTypeIcon(notification.type)} size={20} color="white" />
                      </View>
                      <View style={styles.headerText}>
                        <Text style={styles.notificationTitre}>{notification.titre}</Text>
                        <Text style={styles.notificationDate}>{getTimeAgo(notification.date)}</Text>
                      </View>
                    </View>
                    <View style={styles.headerRight}>
                      {!notification.lu && (
                        <View style={styles.nonLuIndicator} />
                      )}
                      <Chip
                        style={[styles.prioriteChip, { backgroundColor: getPrioriteColor(notification.priorite) }]}
                        textStyle={{ color: 'white', fontSize: 10 }}
                      >
                        {notification.priorite}
                      </Chip>
                    </View>
                  </View>

                  <Text style={styles.notificationMessage}>{notification.message}</Text>

                  {notification.expediteur && (
                    <View style={styles.expediteur}>
                      <Avatar.Text
                        size={24}
                        label={`${notification.expediteur.prenom[0]}${notification.expediteur.nom[0]}`}
                        style={{ backgroundColor: '#2c3e50' }}
                      />
                      <Text style={styles.expediteurNom}>
                        {notification.expediteur.prenom} {notification.expediteur.nom}
                      </Text>
                    </View>
                  )}

                  {notification.action && (
                    <Button
                      mode="text"
                      onPress={notification.action.handler}
                      style={styles.actionButton}
                    >
                      {notification.action.texte}
                    </Button>
                  )}

                  {notification.lien && (
                    <View style={styles.lienInfo}>
                      <MaterialCommunityIcons name="link" size={14} color="#3498db" />
                      <Text style={styles.lienText}>Cliquez pour voir les détails</Text>
                    </View>
                  )}
                </Card.Content>
              </Card>
            </TouchableOpacity>
          ))
        )}
        <View style={styles.bottomPadding} />
      </ScrollView>

      {/* FAB pour marquer tout comme lu */}
      {stats.nonLues > 0 && (
        <FAB
          icon="check-all"
          style={styles.fab}
          onPress={handleMarkAllAsRead}
          color="white"
          small
        />
      )}
    </View>
  );
};

// Données mockées pour le développement
const mockNotifications: Notification[] = [
  {
    id: 1,
    type: 'tournee_rappel',
    titre: 'Tournée dans 30 minutes',
    message: 'Votre tournée "Paris Centre" commence dans 30 minutes',
    date: new Date(Date.now() - 15 * 60000).toISOString(),
    lu: false,
    priorite: 'haute',
    lien: {
      ecran: 'TourneeDetails',
      params: { id: 101 },
    },
  },
  {
    id: 2,
    type: 'validation',
    titre: 'Site validé avec succès',
    message: 'Jean Dupont a validé le site "Résidence Les Jardins"',
    date: new Date(Date.now() - 2 * 3600000).toISOString(),
    lu: true,
    priorite: 'basse',
    expediteur: {
      id: 1,
      nom: 'Dupont',
      prenom: 'Jean',
    },
    lien: {
      ecran: 'PresenceDetails',
      params: { id: 1 },
    },
  },
  {
    id: 3,
    type: 'anomalie',
    titre: 'Anomalie détectée',
    message: 'Position hors zone lors de la validation du site "Centre Commercial"',
    date: new Date(Date.now() - 5 * 3600000).toISOString(),
    lu: false,
    priorite: 'critique',
    expediteur: {
      id: 3,
      nom: 'Durand',
      prenom: 'Pierre',
    },
    lien: {
      ecran: 'AnomalieDetails',
      params: { id: 4 },
    },
    action: {
      texte: 'Résoudre',
      handler: () => console.log('Résoudre anomalie'),
    },
  },
  {
    id: 4,
    type: 'retard',
    titre: 'Retard signalé',
    message: 'Marie Martin a 15 minutes de retard sur sa tournée',
    date: new Date(Date.now() - 24 * 3600000).toISOString(),
    lu: false,
    priorite: 'moyenne',
    expediteur: {
      id: 2,
      nom: 'Martin',
      prenom: 'Marie',
    },
    lien: {
      ecran: 'TourneeDetails',
      params: { id: 102 },
    },
  },
  {
    id: 5,
    type: 'systeme',
    titre: 'Mise à jour disponible',
    message: 'Une nouvelle version de l\'application est disponible',
    date: new Date(Date.now() - 3 * 86400000).toISOString(),
    lu: true,
    priorite: 'basse',
    action: {
      texte: 'Mettre à jour',
      handler: () => console.log('Mise à jour'),
    },
  },
];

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
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 16,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
    padding: 8,
    borderRadius: 8,
    marginHorizontal: 2,
  },
  statValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: 'white',
  },
  statLabel: {
    fontSize: 11,
    color: 'white',
  },
  filtersContainer: {
    backgroundColor: 'white',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  filtersContent: {
    paddingHorizontal: 16,
    alignItems: 'center',
    gap: 8,
  },
  filterChip: {
    marginRight: 4,
    backgroundColor: 'white',
    borderWidth: 1,
    borderColor: '#ddd',
    height: 36,
  },
  filterChipSelected: {
    backgroundColor: '#2c3e50',
    borderColor: '#2c3e50',
  },
  filterTextSelected: {
    color: 'white',
  },
  markAllButton: {
    marginLeft: 8,
  },
  list: {
    flex: 1,
    padding: 16,
  },
  emptyCard: {
    padding: 40,
    alignItems: 'center',
    borderRadius: 12,
  },
  emptyText: {
    textAlign: 'center',
    color: '#666',
    marginTop: 16,
    marginBottom: 20,
  },
  notificationCard: {
    marginBottom: 12,
    borderRadius: 12,
    elevation: 2,
  },
  notificationNonLue: {
    backgroundColor: '#f0f7ff',
    borderLeftWidth: 4,
    borderLeftColor: '#3498db',
  },
  notificationCritique: {
    borderLeftWidth: 4,
    borderLeftColor: '#e74c3c',
  },
  notificationHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  typeIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  headerText: {
    flex: 1,
  },
  notificationTitre: {
    fontSize: 16,
    fontWeight: '600',
  },
  notificationDate: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  nonLuIndicator: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#3498db',
  },
  prioriteChip: {
    height: 24,
  },
  notificationMessage: {
    fontSize: 14,
    color: '#666',
    marginBottom: 12,
    lineHeight: 20,
  },
  expediteur: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  expediteurNom: {
    marginLeft: 8,
    fontSize: 13,
    color: '#666',
  },
  actionButton: {
    alignSelf: 'flex-start',
    marginTop: 4,
  },
  lienInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    padding: 8,
    backgroundColor: '#e8f4fd',
    borderRadius: 8,
  },
  lienText: {
    marginLeft: 8,
    fontSize: 12,
    color: '#3498db',
  },
  bottomPadding: {
    height: 80,
  },
  fab: {
    position: 'absolute',
    right: 16,
    bottom: 16,
    backgroundColor: '#2c3e50',
  },
});