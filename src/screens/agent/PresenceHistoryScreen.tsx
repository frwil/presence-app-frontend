// mobile/src/screens/agent/PresenceHistoryScreen.tsx
import React, { useState, useEffect } from 'react';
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
  Chip,
  Searchbar,
  Menu,
  Divider,
} from 'react-native-paper';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import * as Haptics from 'expo-haptics';
import { useFocusEffect } from '@react-navigation/native';

interface Presence {
  id: string;
  siteNom: string;
  siteAdresse: string;
  dateDebut: string;
  dateFin?: string;
  statut: 'validee' | 'en_attente' | 'rejetee' | 'en_cours';
  controleur?: string;
  signature?: boolean;
  photo?: boolean;
  distance?: number;
}

type FilterType = 'all' | 'validee' | 'en_attente' | 'rejetee';
type PeriodType = 'all' | 'today' | 'week' | 'month';

export const PresenceHistoryScreen = ({ navigation }: any) => {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterVisible, setFilterVisible] = useState(false);
  const [periodVisible, setPeriodVisible] = useState(false);
  const [filter, setFilter] = useState<FilterType>('all');
  const [period, setPeriod] = useState<PeriodType>('all');
  const [presences, setPresences] = useState<Presence[]>([]);
  const [filteredPresences, setFilteredPresences] = useState<Presence[]>([]);

  useEffect(() => {
    loadPresences();
  }, []);

  useFocusEffect(
    React.useCallback(() => {
      loadPresences();
    }, [])
  );

  useEffect(() => {
    applyFilters();
  }, [searchQuery, filter, period, presences]);

  const loadPresences = async () => {
    setLoading(true);
    try {
      // Simulation API - À remplacer par appel réel
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      const mockPresences: Presence[] = [
        {
          id: '1',
          siteNom: 'Résidence Les Jardins',
          siteAdresse: '15 rue des Lilas, 75012 Paris',
          dateDebut: new Date().toISOString(),
          statut: 'validee',
          controleur: 'Jean Martin',
          signature: true,
          photo: true,
          distance: 25,
        },
        {
          id: '2',
          siteNom: 'Entreprise TechCorp',
          siteAdresse: '45 avenue de la République, 75011 Paris',
          dateDebut: new Date(Date.now() - 86400000).toISOString(),
          statut: 'en_attente',
          signature: true,
          photo: false,
        },
        {
          id: '3',
          siteNom: 'Centre Commercial',
          siteAdresse: '12 boulevard Haussmann, 75009 Paris',
          dateDebut: new Date(Date.now() - 172800000).toISOString(),
          dateFin: new Date(Date.now() - 172800000 + 3600000).toISOString(),
          statut: 'validee',
          controleur: 'Marie Dubois',
          signature: true,
          photo: true,
          distance: 12,
        },
        {
          id: '4',
          siteNom: 'Chantier Tour Eiffel',
          siteAdresse: 'Champ de Mars, 75007 Paris',
          dateDebut: new Date(Date.now() - 259200000).toISOString(),
          statut: 'rejetee',
          signature: true,
          photo: true,
        },
        {
          id: '5',
          siteNom: 'Mairie du 12e',
          siteAdresse: '130 avenue Daumesnil, 75012 Paris',
          dateDebut: new Date(Date.now() - 345600000).toISOString(),
          statut: 'validee',
          controleur: 'Pierre Durand',
          signature: true,
          photo: false,
        },
      ];
      
      setPresences(mockPresences);
    } catch (error) {
      console.error('Erreur chargement historique:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadPresences();
  };

  const applyFilters = () => {
    let filtered = [...presences];

    // Filtre par recherche
    if (searchQuery) {
      filtered = filtered.filter(p =>
        p.siteNom.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.siteAdresse.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    // Filtre par statut
    if (filter !== 'all') {
      filtered = filtered.filter(p => p.statut === filter);
    }

    // Filtre par période
    if (period !== 'all') {
      const now = new Date();
      const today = new Date(now.setHours(0, 0, 0, 0));
      const weekAgo = new Date(now.setDate(now.getDate() - 7));
      const monthAgo = new Date(now.setMonth(now.getMonth() - 1));

      filtered = filtered.filter(p => {
        const date = new Date(p.dateDebut);
        switch (period) {
          case 'today':
            return date >= today;
          case 'week':
            return date >= weekAgo;
          case 'month':
            return date >= monthAgo;
          default:
            return true;
        }
      });
    }

    // Trier par date (plus récent en premier)
    filtered.sort((a, b) => new Date(b.dateDebut).getTime() - new Date(a.dateDebut).getTime());

    setFilteredPresences(filtered);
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
    return date.toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatDuration = (debut: string, fin?: string) => {
    if (!fin) return 'En cours';
    
    const start = new Date(debut).getTime();
    const end = new Date(fin).getTime();
    const duration = Math.round((end - start) / 60000); // minutes
    
    if (duration < 60) {
      return `${duration} min`;
    } else {
      const hours = Math.floor(duration / 60);
      const minutes = duration % 60;
      return `${hours}h${minutes > 0 ? minutes : ''}`;
    }
  };

  const getFilterLabel = (filter: FilterType) => {
    switch (filter) {
      case 'all': return 'Tous';
      case 'validee': return 'Validées';
      case 'en_attente': return 'En attente';
      case 'rejetee': return 'Rejetées';
    }
  };

  const getPeriodLabel = (period: PeriodType) => {
    switch (period) {
      case 'all': return 'Toutes';
      case 'today': return "Aujourd'hui";
      case 'week': return '7 derniers jours';
      case 'month': return '30 derniers jours';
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
      {/* En-tête avec titre et stats */}
      <View style={styles.header}>
        <Text style={styles.title}>Historique</Text>
        <Text style={styles.subtitle}>
          {filteredPresences.length} présence{filteredPresences.length > 1 ? 's' : ''}
        </Text>
      </View>

      {/* Barre de recherche et filtres */}
      <View style={styles.searchContainer}>
        <Searchbar
          placeholder="Rechercher un site..."
          onChangeText={setSearchQuery}
          value={searchQuery}
          style={styles.searchbar}
        />
        
        <View style={styles.filterRow}>
          <Menu
            visible={filterVisible}
            onDismiss={() => setFilterVisible(false)}
            anchor={
              <Button
                mode="outlined"
                onPress={() => setFilterVisible(true)}
                style={styles.filterButton}
                icon="filter"
              >
                {getFilterLabel(filter)}
              </Button>
            }
          >
            <Menu.Item onPress={() => { setFilter('all'); setFilterVisible(false); }} title="Tous" />
            <Divider />
            <Menu.Item onPress={() => { setFilter('validee'); setFilterVisible(false); }} title="Validées" />
            <Menu.Item onPress={() => { setFilter('en_attente'); setFilterVisible(false); }} title="En attente" />
            <Menu.Item onPress={() => { setFilter('rejetee'); setFilterVisible(false); }} title="Rejetées" />
          </Menu>

          <Menu
            visible={periodVisible}
            onDismiss={() => setPeriodVisible(false)}
            anchor={
              <Button
                mode="outlined"
                onPress={() => setPeriodVisible(true)}
                style={styles.filterButton}
                icon="calendar"
              >
                {getPeriodLabel(period)}
              </Button>
            }
          >
            <Menu.Item onPress={() => { setPeriod('all'); setPeriodVisible(false); }} title="Toutes" />
            <Divider />
            <Menu.Item onPress={() => { setPeriod('today'); setPeriodVisible(false); }} title="Aujourd'hui" />
            <Menu.Item onPress={() => { setPeriod('week'); setPeriodVisible(false); }} title="7 derniers jours" />
            <Menu.Item onPress={() => { setPeriod('month'); setPeriodVisible(false); }} title="30 derniers jours" />
          </Menu>
        </View>
      </View>

      {/* Liste des présences */}
      <ScrollView
        style={styles.list}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {filteredPresences.length === 0 ? (
          <View style={styles.emptyContainer}>
            <MaterialCommunityIcons name="calendar-remove" size={80} color="#ccc" />
            <Text style={styles.emptyText}>Aucune présence trouvée</Text>
          </View>
        ) : (
          filteredPresences.map((presence) => (
            <TouchableOpacity
              key={presence.id}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                navigation.navigate('PresenceDetail', { presenceId: presence.id });
              }}
            >
              <Card style={styles.presenceCard}>
                <Card.Content>
                  <View style={styles.cardHeader}>
                    <View style={styles.siteInfo}>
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
                      {presence.statut}
                    </Chip>
                  </View>

                  <View style={styles.detailsGrid}>
                    <View style={styles.detailItem}>
                      <MaterialCommunityIcons name="clock-outline" size={16} color="#666" />
                      <Text style={styles.detailText}>
                        {formatDate(presence.dateDebut)}
                      </Text>
                    </View>

                    {presence.dateFin && (
                      <View style={styles.detailItem}>
                        <MaterialCommunityIcons name="timer-outline" size={16} color="#666" />
                        <Text style={styles.detailText}>
                          {formatDuration(presence.dateDebut, presence.dateFin)}
                        </Text>
                      </View>
                    )}

                    {presence.controleur && (
                      <View style={styles.detailItem}>
                        <MaterialCommunityIcons name="account-check" size={16} color="#666" />
                        <Text style={styles.detailText}>
                          {presence.controleur}
                        </Text>
                      </View>
                    )}

                    <View style={styles.badgeContainer}>
                      {presence.signature && (
                        <Chip icon="pencil" style={styles.badge} textStyle={styles.badgeText}>
                          Signé
                        </Chip>
                      )}
                      {presence.photo && (
                        <Chip icon="camera" style={styles.badge} textStyle={styles.badgeText}>
                          Photo
                        </Chip>
                      )}
                      {presence.distance && (
                        <Chip icon="map-marker-distance" style={styles.badge} textStyle={styles.badgeText}>
                          {presence.distance}m
                        </Chip>
                      )}
                    </View>
                  </View>
                </Card.Content>
              </Card>
            </TouchableOpacity>
          ))
        )}
        <View style={styles.bottomPadding} />
      </ScrollView>
    </View>
  );
};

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
    paddingBottom: 10,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#2c3e50',
  },
  subtitle: {
    fontSize: 14,
    color: '#666',
    marginTop: 4,
  },
  searchContainer: {
    padding: 16,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  searchbar: {
    elevation: 2,
    borderRadius: 10,
    marginBottom: 12,
  },
  filterRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  filterButton: {
    flex: 1,
    marginHorizontal: 4,
    borderColor: '#2c3e50',
  },
  list: {
    flex: 1,
    padding: 16,
  },
  presenceCard: {
    marginBottom: 12,
    borderRadius: 12,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  siteInfo: {
    flex: 1,
    marginRight: 8,
  },
  siteName: {
    fontSize: 16,
    fontWeight: 'bold',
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
  detailsGrid: {
    marginTop: 4,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 2,
  },
  detailText: {
    marginLeft: 8,
    fontSize: 12,
    color: '#666',
    flex: 1,
  },
  badgeContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 8,
  },
  badge: {
    marginRight: 8,
    marginBottom: 4,
    backgroundColor: '#ecf0f1',
    height: 24,
  },
  badgeText: {
    fontSize: 10,
    color: '#2c3e50',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 50,
  },
  emptyText: {
    fontSize: 16,
    color: '#999',
    marginTop: 10,
  },
  bottomPadding: {
    height: 80,
  },
});