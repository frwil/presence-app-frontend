// mobile/src/screens/superviseur/ControleurListScreen.tsx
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
  ActivityIndicator,
  Searchbar,
  Chip,
  Avatar,
  Button,
  FAB,
} from 'react-native-paper';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useFocusEffect } from '@react-navigation/native';
import { superviseurService } from '../../services/superviseurService';

interface Controleur {
  id: number;
  nom: string;
  prenom: string;
  email: string;
  telephone?: string;
  actif: boolean;
  enTournee: boolean;
  tourneeEnCours?: {
    id: number;
    nom: string;
    progression: number;
  };
  stats: {
    tournees: number;
    sitesVisites: number;
    tauxCompletion: number;
  };
  derniereActivite?: string;
}

export const ControleurListScreen = ({ navigation }: any) => {
  const [controleurs, setControleurs] = useState<Controleur[]>([]);
  const [filteredControleurs, setFilteredControleurs] = useState<Controleur[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState<'tous' | 'actifs' | 'en_tournee'>('tous');

  useFocusEffect(
    React.useCallback(() => {
      loadControleurs();
    }, [])
  );

  useEffect(() => {
    filterControleurs();
  }, [searchQuery, controleurs, filter]);

  const loadControleurs = async () => {
    try {
      const response = await superviseurService.getControleurs();
      
      // ✅ Vérifier que response.data existe et est un tableau
      if (response && Array.isArray(response.data)) {
        setControleurs(response.data);
      } else if (Array.isArray(response)) {
        // Si la réponse est directement un tableau
        setControleurs(response);
      } else {
        console.error('Format de réponse inattendu:', response);
        setControleurs([]);
      }
    } catch (error) {
      console.error('Erreur chargement contrôleurs:', error);
      setControleurs([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadControleurs();
  };

  const filterControleurs = () => {
    // ✅ Vérifier que controleurs est un tableau
    if (!Array.isArray(controleurs)) {
      setFilteredControleurs([]);
      return;
    }

    let filtered = [...controleurs];

    // Filtre par statut
    if (filter === 'actifs') {
      filtered = filtered.filter(c => c.actif);
    } else if (filter === 'en_tournee') {
      filtered = filtered.filter(c => c.enTournee);
    }

    // Filtre par recherche
    if (searchQuery) {
      filtered = filtered.filter(c => 
        c.nom?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.prenom?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.email?.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    setFilteredControleurs(filtered);
  };

  const getStatutColor = (controleur: Controleur) => {
    if (!controleur.actif) return '#95a5a6';
    if (controleur.enTournee) return '#f39c12';
    return '#27ae60';
  };

  const getStatutLabel = (controleur: Controleur) => {
    if (!controleur.actif) return 'Inactif';
    if (controleur.enTournee) return 'En tournée';
    return 'Disponible';
  };

  const getInitials = (controleur: Controleur) => {
    return `${controleur.prenom?.[0] || ''}${controleur.nom?.[0] || ''}`.toUpperCase();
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
      {/* En-tête */}
      <View style={styles.header}>
        <Text style={styles.title}>Contrôleurs</Text>
        <Text style={styles.subtitle}>
          {Array.isArray(filteredControleurs) ? filteredControleurs.length : 0} contrôleur(s)
        </Text>
      </View>

      {/* Barre de recherche */}
      <View style={styles.searchContainer}>
        <Searchbar
          placeholder="Rechercher un contrôleur..."
          onChangeText={setSearchQuery}
          value={searchQuery}
          style={styles.searchbar}
        />
      </View>

      {/* Filtres */}
      <ScrollView 
        horizontal 
        showsHorizontalScrollIndicator={false}
        style={styles.filtersContainer}
        contentContainerStyle={styles.filtersContent}
      >
        <Chip
          selected={filter === 'tous'}
          onPress={() => setFilter('tous')}
          style={[styles.filterChip, filter === 'tous' && styles.filterChipSelected]}
          textStyle={filter === 'tous' ? styles.filterTextSelected : {}}
        >
          Tous
        </Chip>
        <Chip
          selected={filter === 'actifs'}
          onPress={() => setFilter('actifs')}
          style={[styles.filterChip, filter === 'actifs' && styles.filterChipSelected]}
          textStyle={filter === 'actifs' ? styles.filterTextSelected : { color: '#27ae60' }}
        >
          Actifs
        </Chip>
        <Chip
          selected={filter === 'en_tournee'}
          onPress={() => setFilter('en_tournee')}
          style={[styles.filterChip, filter === 'en_tournee' && styles.filterChipSelected]}
          textStyle={filter === 'en_tournee' ? styles.filterTextSelected : { color: '#f39c12' }}
        >
          En tournée
        </Chip>
      </ScrollView>

      {/* Liste des contrôleurs */}
      <ScrollView
        style={styles.list}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {!Array.isArray(filteredControleurs) || filteredControleurs.length === 0 ? (
          <View style={styles.emptyContainer}>
            <MaterialCommunityIcons name="account-off" size={60} color="#ccc" />
            <Text style={styles.emptyText}>Aucun contrôleur trouvé</Text>
          </View>
        ) : (
          filteredControleurs.map((controleur) => (
            <TouchableOpacity
              key={controleur.id}
              onPress={() => navigation.navigate('ControleurDetails', { id: controleur.id })}
            >
              <Card style={styles.controleurCard}>
                <Card.Content>
                  <View style={styles.cardHeader}>
                    <View style={styles.controleurInfo}>
                      <Avatar.Text
                        size={50}
                        label={getInitials(controleur)}
                        style={{ backgroundColor: getStatutColor(controleur) }}
                      />
                      <View style={styles.controleurDetails}>
                        <Text style={styles.controleurName}>
                          {controleur.prenom} {controleur.nom}
                        </Text>
                        <Text style={styles.controleurEmail}>{controleur.email}</Text>
                      </View>
                    </View>
                    <Chip
                      style={[styles.statusChip, { backgroundColor: getStatutColor(controleur) }]}
                      textStyle={{ color: 'white' }}
                    >
                      {getStatutLabel(controleur)}
                    </Chip>
                  </View>

                  {/* Tournée en cours */}
                  {controleur.enTournee && controleur.tourneeEnCours && (
                    <View style={styles.currentTournee}>
                      <Text style={styles.tourneeName}>{controleur.tourneeEnCours.nom}</Text>
                      <View style={styles.progressContainer}>
                        <View style={styles.progressBar}>
                          <View 
                            style={[
                              styles.progressFill, 
                              { width: `${controleur.tourneeEnCours.progression}%` }
                            ]} 
                          />
                        </View>
                        <Text style={styles.progressText}>
                          {controleur.tourneeEnCours.progression}%
                        </Text>
                      </View>
                    </View>
                  )}

                  {/* Statistiques */}
                  <View style={styles.statsContainer}>
                    <View style={styles.statItem}>
                      <MaterialCommunityIcons name="map-marker-path" size={20} color="#666" />
                      <Text style={styles.statValue}>{controleur.stats.tournees || 0}</Text>
                      <Text style={styles.statLabel}>tournées</Text>
                    </View>
                    <View style={styles.statItem}>
                      <MaterialCommunityIcons name="flag-checkered" size={20} color="#666" />
                      <Text style={styles.statValue}>{controleur.stats.sitesVisites || 0}</Text>
                      <Text style={styles.statLabel}>visites</Text>
                    </View>
                    <View style={styles.statItem}>
                      <MaterialCommunityIcons name="percent" size={20} color="#666" />
                      <Text style={styles.statValue}>{controleur.stats.tauxCompletion || 0}%</Text>
                      <Text style={styles.statLabel}>réussite</Text>
                    </View>
                  </View>

                  {/* Dernière activité */}
                  {controleur.derniereActivite && (
                    <View style={styles.lastActivity}>
                      <MaterialCommunityIcons name="clock-outline" size={16} color="#999" />
                      <Text style={styles.lastActivityText}>
                        Dernière activité: {new Date(controleur.derniereActivite).toLocaleString()}
                      </Text>
                    </View>
                  )}
                </Card.Content>
              </Card>
            </TouchableOpacity>
          ))
        )}
        <View style={styles.bottomPadding} />
      </ScrollView>

      {/* FAB pour ajouter/modifier */}
      <FAB
        icon="plus"
        style={styles.fab}
        onPress={() => navigation.navigate('UserManagement')}
        color="white"
      />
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
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  title: {
    fontSize: 24,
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
  },
  searchbar: {
    elevation: 2,
    borderRadius: 10,
  },
  filtersContainer: {
    backgroundColor: 'white',
    paddingVertical: 12,
    maxHeight: 60
  },
  filtersContent: {
    paddingHorizontal: 16,
    gap: 8,
    alignItems: 'center',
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
  list: {
    flex: 1,
    padding: 16,
  },
  controleurCard: {
    marginBottom: 16,
    borderRadius: 12,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  controleurInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  controleurDetails: {
    marginLeft: 12,
    flex: 1,
  },
  controleurName: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  controleurEmail: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  statusChip: {
    height: 30,
    borderRadius: 8,
  },
  currentTournee: {
    backgroundColor: '#f8f9fa',
    padding: 12,
    borderRadius: 8,
    marginBottom: 12,
  },
  tourneeName: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  progressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  progressBar: {
    flex: 1,
    height: 8,
    backgroundColor: '#e0e0e0',
    borderRadius: 4,
    marginRight: 8,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#27ae60',
    borderRadius: 4,
  },
  progressText: {
    fontSize: 12,
    color: '#666',
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 12,
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 16,
    fontWeight: 'bold',
    marginTop: 4,
  },
  statLabel: {
    fontSize: 11,
    color: '#666',
  },
  lastActivity: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#eee',
  },
  lastActivityText: {
    marginLeft: 4,
    fontSize: 12,
    color: '#999',
  },
  fab: {
    position: 'absolute',
    right: 16,
    bottom: 16,
    backgroundColor: '#2c3e50',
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