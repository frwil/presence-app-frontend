// mobile/src/screens/superviseur/PresenceHistoryScreen.tsx
import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  Platform,
} from 'react-native';
import {
  Text,
  Card,
  ActivityIndicator,
  Searchbar,
  Chip,
  Button,
  Menu,
  Divider, 
  Avatar, 
  FAB,
} from 'react-native-paper';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { superviseurService } from '../../services/superviseurService';

type FilterType = 'tous' | 'validee' | 'en_attente' | 'anomalie';

export const PresenceSuperviseurHistoryScreen = ({ navigation }: any) => {
    const [presences, setPresences] = useState<any[]>([]);
    const [filteredPresences, setFilteredPresences] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [filter, setFilter] = useState<FilterType>('tous');
    const [showDatePicker, setShowDatePicker] = useState(false);
    const [selectedDate, setSelectedDate] = useState<Date | null>(null);
    const [showControleurMenu, setShowControleurMenu] = useState(false);
    const [selectedControleur, setSelectedControleur] = useState<any>(null);
    const [controleurs, setControleurs] = useState<any[]>([]);
    const [stats, setStats] = useState({
      total: 0,
      validees: 0,
      enAttente: 0,
      anomalies: 0,
    });
  
    useEffect(() => {
      loadData();
    }, []);
  
    useEffect(() => {
      filterPresences();
      calculateStats();
    }, [searchQuery, filter, selectedDate, selectedControleur, presences]);
  
    const loadData = async () => {
      try {
        const [presencesData, controleursData] = await Promise.all([
          superviseurService.getPresences(),
          superviseurService.getControleurs(),
        ]);
        setPresences(presencesData);
        setControleurs(controleursData);
      } catch (error) {
        console.error('Erreur chargement données:', error);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    };
  
    const onRefresh = () => {
      setRefreshing(true);
      loadData();
    };
  
    const filterPresences = () => {
      let filtered = [...presences];
  
      // Filtre par statut
      if (filter !== 'tous') {
        filtered = filtered.filter(p => p.statut === filter);
      }
  
      // Filtre par recherche (agent ou site)
      if (searchQuery) {
        filtered = filtered.filter(p => 
          p.agent.toLowerCase().includes(searchQuery.toLowerCase()) ||
          p.site.toLowerCase().includes(searchQuery.toLowerCase())
        );
      }
  
      // Filtre par date
      if (selectedDate) {
        const dateStr = selectedDate.toISOString().split('T')[0];
        filtered = filtered.filter(p => 
          p.date.startsWith(dateStr)
        );
      }
  
      // Filtre par contrôleur
      if (selectedControleur) {
        filtered = filtered.filter(p => p.agentId === selectedControleur.id);
      }
  
      setFilteredPresences(filtered);
    };
  
    const calculateStats = () => {
      const stats = {
        total: filteredPresences.length,
        validees: filteredPresences.filter(p => p.statut === 'validee').length,
        enAttente: filteredPresences.filter(p => p.statut === 'en_attente').length,
        anomalies: filteredPresences.filter(p => p.statut === 'anomalie').length,
      };
      setStats(stats);
    };
  
    const getStatutColor = (statut: string) => {
      switch (statut) {
        case 'validee': return '#27ae60';
        case 'en_attente': return '#f39c12';
        case 'anomalie': return '#e74c3c';
        default: return '#95a5a6';
      }
    };
  
    const getStatutIcon = (statut: string) => {
      switch (statut) {
        case 'validee': return 'check-circle';
        case 'en_attente': return 'clock';
        case 'anomalie': return 'alert-circle';
        default: return 'help-circle';
      }
    };
  
    const clearFilters = () => {
      setSearchQuery('');
      setFilter('tous');
      setSelectedDate(null);
      setSelectedControleur(null);
    };
  
    const handleDateChange = (event: any, date?: Date) => {
      setShowDatePicker(false);
      if (date) {
        setSelectedDate(date);
      }
    };
  
    const getInitials = (name: string) => {
      return name.split(' ').map(n => n[0]).join('').toUpperCase();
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
          <Text style={styles.title}>Historique des présences</Text>
          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{stats.total}</Text>
              <Text style={styles.statLabel}>Total</Text>
            </View>
            <View style={[styles.statItem, { backgroundColor: '#27ae60' }]}>
              <Text style={styles.statValueWhite}>{stats.validees}</Text>
              <Text style={styles.statLabelWhite}>Validées</Text>
            </View>
            <View style={[styles.statItem, { backgroundColor: '#f39c12' }]}>
              <Text style={styles.statValueWhite}>{stats.enAttente}</Text>
              <Text style={styles.statLabelWhite}>En attente</Text>
            </View>
            <View style={[styles.statItem, { backgroundColor: '#e74c3c' }]}>
              <Text style={styles.statValueWhite}>{stats.anomalies}</Text>
              <Text style={styles.statLabelWhite}>Anomalies</Text>
            </View>
          </View>
        </View>
  
        {/* Barre de recherche et filtres */}
        <View style={styles.searchContainer}>
          <Searchbar
            placeholder="Rechercher agent ou site..."
            onChangeText={setSearchQuery}
            value={searchQuery}
            style={styles.searchbar}
          />
          
          <ScrollView 
            horizontal 
            showsHorizontalScrollIndicator={false}
            style={styles.filtersScroll}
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
              selected={filter === 'validee'}
              onPress={() => setFilter('validee')}
              style={[styles.filterChip, filter === 'validee' && { backgroundColor: '#27ae60' }]}
              textStyle={filter === 'validee' ? styles.filterTextSelected : { color: '#27ae60' }}
            >
              Validées
            </Chip>
            <Chip
              selected={filter === 'en_attente'}
              onPress={() => setFilter('en_attente')}
              style={[styles.filterChip, filter === 'en_attente' && { backgroundColor: '#f39c12' }]}
              textStyle={filter === 'en_attente' ? styles.filterTextSelected : { color: '#f39c12' }}
            >
              En attente
            </Chip>
            <Chip
              selected={filter === 'anomalie'}
              onPress={() => setFilter('anomalie')}
              style={[styles.filterChip, filter === 'anomalie' && { backgroundColor: '#e74c3c' }]}
              textStyle={filter === 'anomalie' ? styles.filterTextSelected : { color: '#e74c3c' }}
            >
              Anomalies
            </Chip>
  
            <View style={styles.filterDivider} />
  
            {/* Filtre date */}
            <TouchableOpacity onPress={() => setShowDatePicker(true)}>
              <Chip
                icon="calendar"
                style={[styles.filterChip, styles.dateChip, selectedDate && styles.filterChipSelected]}
                textStyle={selectedDate ? styles.filterTextSelected : {}}
              >
                {selectedDate ? selectedDate.toLocaleDateString() : 'Date'}
              </Chip>
            </TouchableOpacity>
  
            {/* Filtre contrôleur */}
            <Menu
              visible={showControleurMenu}
              onDismiss={() => setShowControleurMenu(false)}
              anchor={
                <TouchableOpacity onPress={() => setShowControleurMenu(true)}>
                  <Chip
                    icon="account"
                    style={[styles.filterChip, selectedControleur && styles.filterChipSelected]}
                    textStyle={selectedControleur ? styles.filterTextSelected : {}}
                  >
                    {selectedControleur ? 
                      `${selectedControleur.prenom} ${selectedControleur.nom}` : 
                      'Contrôleur'}
                  </Chip>
                </TouchableOpacity>
              }
            >
              <Menu.Item 
                onPress={() => {
                  setSelectedControleur(null);
                  setShowControleurMenu(false);
                }} 
                title="Tous" 
              />
              <Divider />
              {controleurs.map(c => (
                <Menu.Item
                  key={c.id}
                  onPress={() => {
                    setSelectedControleur(c);
                    setShowControleurMenu(false);
                  }}
                  title={`${c.prenom} ${c.nom}`}
                />
              ))}
            </Menu>
  
            {/* Bouton effacer filtres */}
            {(searchQuery || filter !== 'tous' || selectedDate || selectedControleur) && (
              <Chip
                icon="close"
                style={[styles.filterChip, styles.clearChip]}
                onPress={clearFilters}
              >
                Effacer
              </Chip>
            )}
          </ScrollView>
        </View>
  
        {/* DatePicker */}
        {showDatePicker && (
          <DateTimePicker
            value={selectedDate || new Date()}
            mode="date"
            display={Platform.OS === 'ios' ? 'spinner' : 'default'}
            onChange={handleDateChange}
          />
        )}
  
        {/* Liste des présences */}
        <ScrollView
          style={styles.list}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
        >
          {filteredPresences.length === 0 ? (
            <Card style={styles.emptyCard}>
              <Card.Content>
                <MaterialCommunityIcons name="calendar-remove" size={50} color="#ccc" />
                <Text style={styles.emptyText}>Aucune présence trouvée</Text>
                {(searchQuery || filter !== 'tous' || selectedDate || selectedControleur) && (
                  <Button mode="outlined" onPress={clearFilters}>
                    Effacer les filtres
                  </Button>
                )}
              </Card.Content>
            </Card>
          ) : (
            filteredPresences.map((presence) => (
              <TouchableOpacity
                key={presence.id}
                onPress={() => navigation.navigate('PresenceDetails', { id: presence.id })}
              >
                <Card style={styles.presenceCard}>
                  <Card.Content>
                    <View style={styles.presenceHeader}>
                      <View style={styles.agentInfo}>
                        <Avatar.Text
                          size={40}
                          label={getInitials(presence.agent)}
                          style={{ backgroundColor: getStatutColor(presence.statut) }}
                        />
                        <View style={styles.agentDetails}>
                          <Text style={styles.agentName}>{presence.agent}</Text>
                          <Text style={styles.presenceDate}>
                            {new Date(presence.date).toLocaleString()}
                          </Text>
                        </View>
                      </View>
                      <Chip
                        icon={getStatutIcon(presence.statut)}
                        style={[styles.presenceChip, { backgroundColor: getStatutColor(presence.statut) }]}
                        textStyle={{ color: 'white' }}
                      >
                        {presence.statut}
                      </Chip>
                    </View>
  
                    <View style={styles.siteInfo}>
                      <MaterialCommunityIcons name="map-marker" size={16} color="#666" />
                      <Text style={styles.siteName}>{presence.site}</Text>
                    </View>
  
                    {presence.commentaire && (
                      <View style={styles.commentaire}>
                        <MaterialCommunityIcons name="comment" size={16} color="#666" />
                        <Text style={styles.commentaireText}>{presence.commentaire}</Text>
                      </View>
                    )}
  
                    {presence.photo && (
                      <TouchableOpacity style={styles.photoButton}>
                        <MaterialCommunityIcons name="image" size={16} color="#666" />
                        <Text style={styles.photoText}>Voir la photo</Text>
                      </TouchableOpacity>
                    )}
                  </Card.Content>
                </Card>
              </TouchableOpacity>
            ))
          )}
          <View style={styles.bottomPadding} />
        </ScrollView>
  
        {/* FAB pour exporter */}
        <FAB
          icon="export"
          style={styles.fab}
          onPress={() => navigation.navigate('Rapports', { presences: filteredPresences })}
          color="white"
          small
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
      backgroundColor: '#f0f0f0',
    },
    statValue: {
      fontSize: 18,
      fontWeight: 'bold',
      color: '#2c3e50',
    },
    statLabel: {
      fontSize: 11,
      color: '#666',
    },
    statValueWhite: {
      fontSize: 18,
      fontWeight: 'bold',
      color: 'white',
    },
    statLabelWhite: {
      fontSize: 11,
      color: 'white',
    },
    searchContainer: {
      padding: 16,
      backgroundColor: 'white',
    },
    searchbar: {
      marginBottom: 12,
      elevation: 2,
      borderRadius: 10,
    },
    filtersScroll: {
      flexDirection: 'row',
    },
    filtersContent: {
      alignItems: 'center',
      gap: 8,
    },
    filterChip: {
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
    filterDivider: {
      width: 1,
      height: 24,
      backgroundColor: '#ddd',
      marginHorizontal: 8,
    },
    dateChip: {
      minWidth: 100,
    },
    clearChip: {
      backgroundColor: '#f8f8f8',
      borderColor: '#e74c3c',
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
    presenceCard: {
      marginBottom: 12,
      borderRadius: 12,
      elevation: 2,
    },
    presenceHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 12,
    },
    agentInfo: {
      flexDirection: 'row',
      alignItems: 'center',
      flex: 1,
    },
    agentDetails: {
      marginLeft: 12,
      flex: 1,
    },
    agentName: {
      fontSize: 16,
      fontWeight: '500',
    },
    presenceDate: {
      fontSize: 12,
      color: '#666',
      marginTop: 2,
    },
    presenceChip: {
      height: 30,
    },
    siteInfo: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 8,
    },
    siteName: {
      marginLeft: 8,
      fontSize: 14,
      color: '#666',
    },
    commentaire: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 8,
      padding: 8,
      backgroundColor: '#f8f8f8',
      borderRadius: 8,
    },
    commentaireText: {
      marginLeft: 8,
      fontSize: 13,
      color: '#666',
      flex: 1,
    },
    photoButton: {
      flexDirection: 'row',
      alignItems: 'center',
      padding: 8,
      backgroundColor: '#f0f0f0',
      borderRadius: 8,
      alignSelf: 'flex-start',
    },
    photoText: {
      marginLeft: 8,
      fontSize: 13,
      color: '#2c3e50',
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