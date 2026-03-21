// mobile/src/screens/controleur/TourneeListScreen.tsx
import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  Alert,
  Platform,
} from 'react-native';
import {
  Text,
  Card,
  Button,
  ActivityIndicator,
  Chip,
  FAB,
  Menu,
} from 'react-native-paper';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useAuth } from '../../hooks/useAuth';
import { tourneeService, Tournee } from '../../services/tourneeService';
import { useFocusEffect } from '@react-navigation/native';
import * as Location from 'expo-location';
import DateTimePicker from '@react-native-community/datetimepicker';

type FilterType = 'all' | 'planifiee' | 'en_cours' | 'terminee' | 'archivee';

export const TourneeListScreen = ({ navigation }: any) => {
  const [tournees, setTournees] = useState<Tournee[]>([]);
  const [filteredTournees, setFilteredTournees] = useState<Tournee[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<FilterType>('all');
  const [dateFilter, setDateFilter] = useState<Date | null>(null);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const { user } = useAuth();
  const [menuVisible, setMenuVisible] = useState<{ [key: number]: boolean }>({});

  // ✅ Définir les fonctions avant leur utilisation
  const toggleMenu = (tourneeId: number) => {
    setMenuVisible(prev => ({
      ...prev,
      [tourneeId]: !prev[tourneeId]
    }));
  };

  const handleDeleteTournee = async (tournee: Tournee) => {
    const isControleur = user?.roles?.includes('ROLE_CONTROLEUR');
    
    if (isControleur && !tourneeService.canControleurDelete(tournee)) {
      Alert.alert(
        'Suppression impossible',
        'Un contrôleur ne peut supprimer que les tournées non démarrées (statut "planifiée").'
      );
      return;
    }

    Alert.alert(
      'Confirmation',
      `Voulez-vous vraiment supprimer la tournée "${tournee.nom || 'Sans nom'}" ?`,
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: async () => {
            try {
              await tourneeService.deleteTournee(tournee.id);
              loadTournees();
              Alert.alert('Succès', 'Tournée supprimée');
            } catch (error) {
              Alert.alert('Erreur', 'Impossible de supprimer la tournée');
            }
          },
        },
      ]
    );
  };

  const handleArchiveTournee = async (tournee: Tournee) => {
    if (!tourneeService.canArchive(tournee)) {
      Alert.alert(
        'Archivage impossible',
        'Seules les tournées terminées ou en cours peuvent être archivées.'
      );
      return;
    }

    Alert.alert(
      'Confirmation',
      `Voulez-vous archiver la tournée "${tournee.nom || 'Sans nom'}" ?`,
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Archiver',
          onPress: async () => {
            try {
              await tourneeService.archiveTournee(tournee.id);
              loadTournees();
              Alert.alert('Succès', 'Tournée archivée');
            } catch (error) {
              Alert.alert('Erreur', 'Impossible d\'archiver la tournée');
            }
          },
        },
      ]
    );
  };

  // ✅ Fonction de rendu d'une tournée
  const renderTourneeItem = (tournee: Tournee) => {
    const isControleur = user?.roles?.includes('ROLE_CONTROLEUR');
    const isAdmin = user?.roles?.includes('ROLE_ADMIN');
    const isSuperAdmin = user?.roles?.includes('ROLE_SUPERADMIN');

    return (
      <TouchableOpacity
        key={tournee.id}
        onPress={() => navigation.navigate('TourneeDetails', { tourneeId: tournee.id })}
        onLongPress={() => toggleMenu(tournee.id)}
        activeOpacity={0.7}
      >
        <Card style={styles.tourneeCard}>
          <Card.Content>
            {/* En-tête avec menu */}
            <View style={styles.cardHeader}>
              <View style={styles.dateContainer}>
                <MaterialCommunityIcons name="calendar" size={20} color="#666" />
                <Text style={styles.date}>{formatDate(tournee.dateDebut)}</Text>
              </View>
              
              {/* Menu d'actions */}
              <Menu
                visible={menuVisible[tournee.id] || false}
                onDismiss={() => toggleMenu(tournee.id)}
                anchor={
                  <TouchableOpacity onPress={() => toggleMenu(tournee.id)}>
                    <MaterialCommunityIcons name="dots-vertical" size={24} color="#666" />
                  </TouchableOpacity>
                }
              >
                {(isSuperAdmin || (isControleur && tourneeService.canControleurDelete(tournee))) && (
                  <Menu.Item
                    onPress={() => {
                      toggleMenu(tournee.id);
                      handleDeleteTournee(tournee);
                    }}
                    title="Supprimer"
                    leadingIcon="delete"
                    titleStyle={{ color: '#e74c3c' }}
                  />
                )}
                
                {((isAdmin && tourneeService.canArchive(tournee)) || 
                  (isSuperAdmin && tournee.statut !== 'archivee')) && (
                  <Menu.Item
                    onPress={() => {
                      toggleMenu(tournee.id);
                      handleArchiveTournee(tournee);
                    }}
                    title="Archiver"
                    leadingIcon="archive"
                  />
                )}
              </Menu>
            </View>

            {/* Chip de statut */}
            <Chip
              icon={getStatutIcon(tournee.statut)}
              style={[styles.statutChip, { backgroundColor: getStatutColor(tournee.statut) }]}
              textStyle={{ color: 'white', fontSize: 12 }}
            >
              {getStatutLabel(tournee.statut)}
            </Chip>

            {/* Infos supplémentaires */}
            <View style={styles.infoContainer}>
              <View style={styles.infoItem}>
                <MaterialCommunityIcons name="map-marker" size={16} color="#666" />
                <Text style={styles.infoText}>
                  {tournee.sites?.length || 0} site(s)
                </Text>
              </View>
              {tournee.distanceParcourue && tournee.distanceParcourue > 0 && (
                <View style={styles.infoItem}>
                  <MaterialCommunityIcons name="map-marker-distance" size={16} color="#666" />
                  <Text style={styles.infoText}>
                    {(tournee.distanceParcourue / 1000).toFixed(1)} km
                  </Text>
                </View>
              )}
            </View>

            {/* Contrôleur */}
            <View style={styles.controleurContainer}>
              <MaterialCommunityIcons name="account" size={16} color="#666" />
              <Text style={styles.controleurText}>
                {tournee.controleur?.prenom} {tournee.controleur?.nom}
              </Text>
            </View>

            {/* Bouton démarrer si planifiée */}
            {tournee.statut === 'planifiee' && (
              <Button
                mode="contained"
                onPress={() => handleStartTournee(tournee)}
                style={styles.startButton}
                icon="play"
                textColor="#ffffff"
              >
                Démarrer
              </Button>
            )}
          </Card.Content>
        </Card>
      </TouchableOpacity>
    );
  };

  useEffect(() => {
    loadTournees();
  }, []);

  useFocusEffect(
    React.useCallback(() => {
      loadTournees();
    }, [])
  );

  useEffect(() => {
    filterTournees();
  }, [filter, dateFilter, tournees]);

  const loadTournees = async () => {
    setLoading(true);
    try {
      console.log('📡 Chargement des tournées...');
      const data = await tourneeService.getMyTournees();
      console.log('✅ Tournées chargées:', data.length);
      setTournees(data);
    } catch (error) {
      console.error('Erreur chargement tournées:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadTournees();
  };

  const filterTournees = () => {
    let filtered = [...tournees];
    
    if (filter !== 'all') {
      filtered = filtered.filter(t => t.statut === filter);
    }
    
    if (dateFilter && isValidDate(dateFilter)) {
      const filterDateStr = formatDateToString(dateFilter);
      filtered = filtered.filter(t => {
        try {
          const tourneeDate = new Date(t.dateDebut);
          if (!isValidDate(tourneeDate)) return false;
          const tourneeDateStr = formatDateToString(tourneeDate);
          return tourneeDateStr === filterDateStr;
        } catch (e) {
          return false;
        }
      });
    }
    
    filtered.sort((a, b) => {
      try {
        return new Date(b.dateDebut).getTime() - new Date(a.dateDebut).getTime();
      } catch (e) {
        return 0;
      }
    });
    
    setFilteredTournees(filtered);
  };

  const isValidDate = (date: any): boolean => {
    return date instanceof Date && !isNaN(date.getTime());
  };

  const formatDateToString = (date: Date): string => {
    try {
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    } catch (e) {
      return '';
    }
  };

  const handleDateChange = (event: any, selectedDate?: Date) => {
    setShowDatePicker(false);
    if (selectedDate && isValidDate(selectedDate)) {
      setDateFilter(selectedDate);
    }
  };

  const clearDateFilter = () => {
    setDateFilter(null);
  };

  const getStatutColor = (statut: string) => {
    switch (statut) {
      case 'planifiee': return '#3498db';
      case 'en_cours': return '#f39c12';
      case 'terminee': return '#27ae60';
      case 'annulee': return '#e74c3c';
      default: return '#95a5a6';
    }
  };

  const getStatutIcon = (statut: string) => {
    switch (statut) {
      case 'planifiee': return 'calendar';
      case 'en_cours': return 'clock';
      case 'terminee': return 'check';
      case 'annulee': return 'close';
      default: return 'help';
    }
  };

  const getStatutLabel = (statut: string) => {
    switch (statut) {
      case 'planifiee': return 'Planifiée';
      case 'en_cours': return 'En cours';
      case 'terminee': return 'Terminée';
      case 'annulee': return 'Annulée';
      default: return statut;
    }
  };

  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString);
      if (!isValidDate(date)) return 'Date invalide';
      return date.toLocaleDateString('fr-FR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      });
    } catch (error) {
      return 'Date invalide';
    }
  };

  const formatFilterDate = (date: Date) => {
    try {
      return date.toLocaleDateString('fr-FR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      });
    } catch (error) {
      return 'Date invalide';
    }
  };

  const handleStartTournee = async (tournee: Tournee) => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Erreur', 'Permission de localisation requise');
        return;
      }
      
      const location = await Location.getCurrentPositionAsync({});
      await tourneeService.startTournee(tournee.id, {
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
      });
      
      loadTournees();
      navigation.navigate('Carte');
    } catch (error) {
      console.error('Erreur démarrage tournée:', error);
      Alert.alert('Erreur', 'Impossible de démarrer la tournée');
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
      <View style={styles.header}>
        <Text style={styles.title}>Mes tournées</Text>
        <Text style={styles.subtitle}>
          {filteredTournees.length} tournée{filteredTournees.length > 1 ? 's' : ''}
        </Text>
      </View>

      {/* Barre de filtres horizontale */}
      <View style={styles.filtersWrapper}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.filtersScroll}
          contentContainerStyle={styles.filtersContent}
        >
          <Chip
            selected={filter === 'all'}
            onPress={() => setFilter('all')}
            style={[styles.filterChip, filter === 'all' && styles.filterChipSelected]}
            textStyle={filter === 'all' ? styles.filterTextSelected : styles.filterText}
          >
            Toutes
          </Chip>
          <Chip
            selected={filter === 'planifiee'}
            onPress={() => setFilter('planifiee')}
            style={[styles.filterChip, filter === 'planifiee' && styles.filterChipSelected]}
            textStyle={filter === 'planifiee' ? styles.filterTextSelected : { color: '#3498db' }}
          >
            Planifiées
          </Chip>
          <Chip
            selected={filter === 'en_cours'}
            onPress={() => setFilter('en_cours')}
            style={[styles.filterChip, filter === 'en_cours' && styles.filterChipSelected]}
            textStyle={filter === 'en_cours' ? styles.filterTextSelected : { color: '#f39c12' }}
          >
            En cours
          </Chip>
          <Chip
            selected={filter === 'terminee'}
            onPress={() => setFilter('terminee')}
            style={[styles.filterChip, filter === 'terminee' && styles.filterChipSelected]}
            textStyle={filter === 'terminee' ? styles.filterTextSelected : { color: '#27ae60' }}
          >
            Terminées
          </Chip>

          <View style={styles.filterDivider} />

          <TouchableOpacity onPress={() => setShowDatePicker(true)}>
            <Chip
              icon="calendar"
              style={[styles.filterChip, styles.dateChip, dateFilter && styles.filterChipSelected]}
              textStyle={dateFilter ? styles.filterTextSelected : {}}
            >
              {dateFilter ? formatFilterDate(dateFilter) : 'Choisir une date'}
            </Chip>
          </TouchableOpacity>

          {dateFilter && (
            <Chip
              icon="close"
              style={[styles.filterChip, styles.clearChip]}
              onPress={clearDateFilter}
            >
              Effacer
            </Chip>
          )}
        </ScrollView>
      </View>

      {showDatePicker && (
        <DateTimePicker
          value={dateFilter || new Date()}
          mode="date"
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          onChange={handleDateChange}
        />
      )}

      <ScrollView
        style={styles.list}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {filteredTournees.length === 0 ? (
          <View style={styles.emptyContainer}>
            <MaterialCommunityIcons name="calendar-remove" size={80} color="#ccc" />
            <Text style={styles.emptyText}>Aucune tournée trouvée</Text>
            {dateFilter && (
              <Button mode="outlined" onPress={clearDateFilter} style={styles.clearButton}>
                Effacer les filtres
              </Button>
            )}
          </View>
        ) : (
          filteredTournees.map(renderTourneeItem)
        )}
        <View style={styles.bottomPadding} />
      </ScrollView>

      <FAB
        icon="plus"
        style={styles.fab}
        onPress={() => navigation.navigate('PlanTournee')}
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
    paddingBottom: 10,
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
  filtersWrapper: {
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
    paddingVertical: 12,
  },
  filtersScroll: {
    flexDirection: 'row',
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
  filterText: {
    fontSize: 13,
  },
  filterTextSelected: {
    color: 'white',
  },
  filterDivider: {
    width: 1,
    height: 24,
    backgroundColor: '#ddd',
    marginHorizontal: 8,
  },
  dateChip: {
    minWidth: 140,
  },
  clearChip: {
    backgroundColor: '#f8f8f8',
    borderColor: '#e74c3c',
  },
  list: {
    flex: 1,
    padding: 16,
  },
  tourneeCard: {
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
  dateContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  date: {
    marginLeft: 8,
    fontSize: 16,
    fontWeight: '500',
    color: '#2c3e50',
  },
  statutChip: {
    borderRadius: 8,
    marginBottom: 12,
    alignSelf: 'flex-start',
  },
  infoContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
    marginBottom: 12,
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  infoText: {
    marginLeft: 4,
    fontSize: 14,
    color: '#666',
  },
  controleurContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#eee',
  },
  controleurText: {
    marginLeft: 8,
    fontSize: 14,
    color: '#666',
  },
  startButton: {
    marginTop: 12,
    backgroundColor: '#27ae60',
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
    marginBottom: 20,
  },
  clearButton: {
    borderColor: '#2c3e50',
  },
  fab: {
    position: 'absolute',
    right: 16,
    bottom: 16,
    backgroundColor: '#2c3e50',
  },
  bottomPadding: {
    height: 80,
  },
});

export default TourneeListScreen;