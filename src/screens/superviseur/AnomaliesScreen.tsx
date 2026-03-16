// mobile/src/screens/superviseur/AnomaliesScreen.tsx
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
  ActivityIndicator,
  Searchbar,
  Chip,
  Button,
  Menu,
  Divider,
  Avatar,
  Dialog,
  Portal,
  TextInput,
  IconButton,
  FAB, // ✅ AJOUTER FAB
} from 'react-native-paper';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { superviseurService } from '../../services/superviseurService';

type AnomalieStatut = 'toutes' | 'en_cours' | 'resolue' | 'ignoree';
type AnomalieType = 'geolocalisation' | 'qr_code' | 'pin' | 'photo' | 'horaire' | 'autre';
type AnomalieSeverite = 'basse' | 'moyenne' | 'haute' | 'critique';
type AnomalieStatutReel = 'en_cours' | 'resolue' | 'ignoree';

interface Anomalie {
  id: number;
  type: AnomalieType;
  titre: string;
  description: string;
  statut: AnomalieStatutReel;
  severite: AnomalieSeverite;
  date: string;
  agent: {
    id: number;
    nom: string;
    prenom: string;
  };
  site: {
    id: number;
    nom: string;
  };
  tourneeId?: number;
  commentaire?: string;
  photo?: string;
}

export const AnomaliesScreen = ({ navigation }: any) => {
  const [anomalies, setAnomalies] = useState<Anomalie[]>([]);
  const [filteredAnomalies, setFilteredAnomalies] = useState<Anomalie[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statutFilter, setStatutFilter] = useState<AnomalieStatut>('toutes');
  const [typeFilter, setTypeFilter] = useState<AnomalieType | 'tous'>('tous');
  const [showStatutMenu, setShowStatutMenu] = useState(false); // ✅ AJOUTER état
  const [showTypeMenu, setShowTypeMenu] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [selectedAnomalie, setSelectedAnomalie] = useState<Anomalie | null>(null);
  const [dialogVisible, setDialogVisible] = useState(false);
  const [resolutionComment, setResolutionComment] = useState('');
  const [stats, setStats] = useState({
    total: 0,
    enCours: 0,
    resolues: 0,
    ignorees: 0,
    critiques: 0,
  });

  useEffect(() => {
    loadAnomalies();
  }, []);

  useEffect(() => {
    filterAnomalies();
    calculateStats();
  }, [searchQuery, statutFilter, typeFilter, selectedDate, anomalies]);

  const loadAnomalies = async () => {
    try {
      const data = await superviseurService.getAnomalies();
      setAnomalies(data);
    } catch (error) {
      console.error('Erreur chargement anomalies:', error);
      // Données mockées pour le développement avec les bons types
      const mockData: Anomalie[] = [
        {
          id: 1,
          type: 'geolocalisation',
          titre: 'Position hors zone',
          description: 'Le contrôleur était à plus de 100m du site lors de la validation',
          statut: 'en_cours',
          severite: 'haute',
          date: new Date().toISOString(),
          agent: { id: 1, nom: 'Dupont', prenom: 'Jean' },
          site: { id: 5, nom: 'Résidence Les Jardins' },
          tourneeId: 101,
        },
        {
          id: 2,
          type: 'pin',
          titre: 'Code PIN incorrect',
          description: 'Tentative de validation avec un code PIN erroné',
          statut: 'en_cours',
          severite: 'critique',
          date: new Date(Date.now() - 3600000).toISOString(),
          agent: { id: 2, nom: 'Martin', prenom: 'Marie' },
          site: { id: 8, nom: 'Entreprise TechCorp' },
          tourneeId: 102,
        },
        {
          id: 3,
          type: 'photo',
          titre: 'Photo manquante',
          description: 'Validation effectuée sans photo de contrôle',
          statut: 'resolue',
          severite: 'moyenne',
          date: new Date(Date.now() - 86400000).toISOString(),
          agent: { id: 3, nom: 'Durand', prenom: 'Pierre' },
          site: { id: 12, nom: 'Centre Commercial' },
          tourneeId: 103,
          commentaire: 'Rappel des procédures effectué',
        },
        {
          id: 4,
          type: 'qr_code',
          titre: 'QR code invalide',
          description: 'Le QR code scanné ne correspond pas au site',
          statut: 'ignoree',
          severite: 'basse',
          date: new Date(Date.now() - 172800000).toISOString(),
          agent: { id: 1, nom: 'Dupont', prenom: 'Jean' },
          site: { id: 5, nom: 'Résidence Les Jardins' },
          tourneeId: 104,
        },
      ];
      setAnomalies(mockData);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadAnomalies();
  };

  const filterAnomalies = () => {
    let filtered = [...anomalies];

    // Filtre par statut
    if (statutFilter !== 'toutes') {
      filtered = filtered.filter(a => a.statut === statutFilter);
    }

    // Filtre par type
    if (typeFilter !== 'tous') {
      filtered = filtered.filter(a => a.type === typeFilter);
    }

    // Filtre par recherche
    if (searchQuery) {
      filtered = filtered.filter(a => 
        a.titre.toLowerCase().includes(searchQuery.toLowerCase()) ||
        a.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        `${a.agent.prenom} ${a.agent.nom}`.toLowerCase().includes(searchQuery.toLowerCase()) ||
        a.site.nom.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    // Filtre par date
    if (selectedDate) {
      const dateStr = selectedDate.toISOString().split('T')[0];
      filtered = filtered.filter(a => 
        a.date.startsWith(dateStr)
      );
    }

    setFilteredAnomalies(filtered);
  };

  const calculateStats = () => {
    const stats = {
      total: filteredAnomalies.length,
      enCours: filteredAnomalies.filter(a => a.statut === 'en_cours').length,
      resolues: filteredAnomalies.filter(a => a.statut === 'resolue').length,
      ignorees: filteredAnomalies.filter(a => a.statut === 'ignoree').length,
      critiques: filteredAnomalies.filter(a => a.severite === 'critique').length,
    };
    setStats(stats);
  };

  const getSeveriteColor = (severite: AnomalieSeverite) => {
    switch (severite) {
      case 'basse': return '#3498db';
      case 'moyenne': return '#f39c12';
      case 'haute': return '#e67e22';
      case 'critique': return '#e74c3c';
      default: return '#95a5a6';
    }
  };

  const getStatutColor = (statut: AnomalieStatutReel) => {
    switch (statut) {
      case 'en_cours': return '#f39c12';
      case 'resolue': return '#27ae60';
      case 'ignoree': return '#95a5a6';
      default: return '#95a5a6';
    }
  };

  const getTypeIcon = (type: AnomalieType) => {
    switch (type) {
      case 'geolocalisation': return 'map-marker';
      case 'qr_code': return 'qrcode';
      case 'pin': return 'lock';
      case 'photo': return 'camera';
      case 'horaire': return 'clock';
      case 'autre': return 'alert';
      default: return 'help';
    }
  };

  const getTypeLabel = (type: AnomalieType) => {
    switch (type) {
      case 'geolocalisation': return 'Géolocalisation';
      case 'qr_code': return 'QR Code';
      case 'pin': return 'Code PIN';
      case 'photo': return 'Photo';
      case 'horaire': return 'Horaire';
      case 'autre': return 'Autre';
      default: return 'Inconnu';
    }
  };

  const handleResoudre = (anomalie: Anomalie) => {
    setSelectedAnomalie(anomalie);
    setResolutionComment('');
    setDialogVisible(true);
  };

  const handleIgnore = (anomalie: Anomalie) => {
    Alert.alert(
      'Ignorer l\'anomalie',
      'Êtes-vous sûr de vouloir ignorer cette anomalie ?',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Ignorer',
          style: 'destructive',
          onPress: async () => {
            try {
              await superviseurService.resoudreAnomalie(anomalie.id, 'Anomalie ignorée');
              loadAnomalies();
              Alert.alert('Succès', 'Anomalie ignorée');
            } catch (error) {
              Alert.alert('Erreur', 'Impossible d\'ignorer l\'anomalie');
            }
          },
        },
      ]
    );
  };

  const handleResoudreSubmit = async () => {
    if (!selectedAnomalie) return;

    try {
      await superviseurService.resoudreAnomalie(selectedAnomalie.id, resolutionComment);
      setDialogVisible(false);
      loadAnomalies();
      Alert.alert('Succès', 'Anomalie résolue');
    } catch (error) {
      Alert.alert('Erreur', 'Impossible de résoudre l\'anomalie');
    }
  };

  const clearFilters = () => {
    setSearchQuery('');
    setStatutFilter('toutes');
    setTypeFilter('tous');
    setSelectedDate(null);
  };

  const handleDateChange = (event: any, date?: Date) => {
    setShowDatePicker(false);
    if (date) {
      setSelectedDate(date);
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
        <Text style={styles.title}>Anomalies</Text>
        <View style={styles.statsRow}>
          <View style={[styles.statItem, { backgroundColor: '#f39c12' }]}>
            <Text style={styles.statValue}>{stats.enCours}</Text>
            <Text style={styles.statLabel}>En cours</Text>
          </View>
          <View style={[styles.statItem, { backgroundColor: '#27ae60' }]}>
            <Text style={styles.statValue}>{stats.resolues}</Text>
            <Text style={styles.statLabel}>Résolues</Text>
          </View>
          <View style={[styles.statItem, { backgroundColor: '#95a5a6' }]}>
            <Text style={styles.statValue}>{stats.ignorees}</Text>
            <Text style={styles.statLabel}>Ignorées</Text>
          </View>
          <View style={[styles.statItem, { backgroundColor: '#e74c3c' }]}>
            <Text style={styles.statValue}>{stats.critiques}</Text>
            <Text style={styles.statLabel}>Critiques</Text>
          </View>
        </View>
      </View>

      {/* Barre de recherche et filtres */}
      <View style={styles.searchContainer}>
        <Searchbar
          placeholder="Rechercher une anomalie..."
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
          {/* Filtre statut */}
          <Menu
            visible={showStatutMenu}
            onDismiss={() => setShowStatutMenu(false)}
            anchor={
              <TouchableOpacity onPress={() => setShowStatutMenu(true)}>
                <Chip
                  icon="flag"
                  style={[styles.filterChip, statutFilter !== 'toutes' && styles.filterChipSelected]}
                  textStyle={statutFilter !== 'toutes' ? styles.filterTextSelected : {}}
                >
                  {statutFilter === 'toutes' ? 'Statut' : 
                   statutFilter === 'en_cours' ? 'En cours' :
                   statutFilter === 'resolue' ? 'Résolues' : 'Ignorées'}
                </Chip>
              </TouchableOpacity>
            }
          >
            <Menu.Item onPress={() => { setStatutFilter('toutes'); setShowStatutMenu(false); }} title="Tous" />
            <Divider />
            <Menu.Item onPress={() => { setStatutFilter('en_cours'); setShowStatutMenu(false); }} title="En cours" />
            <Menu.Item onPress={() => { setStatutFilter('resolue'); setShowStatutMenu(false); }} title="Résolues" />
            <Menu.Item onPress={() => { setStatutFilter('ignoree'); setShowStatutMenu(false); }} title="Ignorées" />
          </Menu>

          {/* Filtre type */}
          <Menu
            visible={showTypeMenu}
            onDismiss={() => setShowTypeMenu(false)}
            anchor={
              <TouchableOpacity onPress={() => setShowTypeMenu(true)}>
                <Chip
                  icon="tag"
                  style={[styles.filterChip, typeFilter !== 'tous' && styles.filterChipSelected]}
                  textStyle={typeFilter !== 'tous' ? styles.filterTextSelected : {}}
                >
                  {typeFilter === 'tous' ? 'Type' : getTypeLabel(typeFilter)}
                </Chip>
              </TouchableOpacity>
            }
          >
            <Menu.Item onPress={() => { setTypeFilter('tous'); setShowTypeMenu(false); }} title="Tous" />
            <Divider />
            <Menu.Item onPress={() => { setTypeFilter('geolocalisation'); setShowTypeMenu(false); }} title="Géolocalisation" />
            <Menu.Item onPress={() => { setTypeFilter('qr_code'); setShowTypeMenu(false); }} title="QR Code" />
            <Menu.Item onPress={() => { setTypeFilter('pin'); setShowTypeMenu(false); }} title="Code PIN" />
            <Menu.Item onPress={() => { setTypeFilter('photo'); setShowTypeMenu(false); }} title="Photo" />
            <Menu.Item onPress={() => { setTypeFilter('horaire'); setShowTypeMenu(false); }} title="Horaire" />
            <Menu.Item onPress={() => { setTypeFilter('autre'); setShowTypeMenu(false); }} title="Autre" />
          </Menu>

          {/* Filtre date */}
          <TouchableOpacity onPress={() => setShowDatePicker(true)}>
            <Chip
              icon="calendar"
              style={[styles.filterChip, selectedDate && styles.filterChipSelected]}
              textStyle={selectedDate ? styles.filterTextSelected : {}}
            >
              {selectedDate ? selectedDate.toLocaleDateString() : 'Date'}
            </Chip>
          </TouchableOpacity>

          {/* Bouton effacer filtres */}
          {(searchQuery || statutFilter !== 'toutes' || typeFilter !== 'tous' || selectedDate) && (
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

      {/* Liste des anomalies */}
      <ScrollView
        style={styles.list}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {filteredAnomalies.length === 0 ? (
          <Card style={styles.emptyCard}>
            <Card.Content>
              <MaterialCommunityIcons name="check-circle" size={50} color="#27ae60" />
              <Text style={styles.emptyText}>Aucune anomalie trouvée</Text>
              {(searchQuery || statutFilter !== 'toutes' || typeFilter !== 'tous' || selectedDate) && (
                <Button mode="outlined" onPress={clearFilters}>
                  Effacer les filtres
                </Button>
              )}
            </Card.Content>
          </Card>
        ) : (
          filteredAnomalies.map((anomalie) => (
            <Card key={anomalie.id} style={styles.anomalieCard}>
              <Card.Content>
                <View style={styles.cardHeader}>
                  <View style={styles.headerLeft}>
                    <View style={[styles.typeIcon, { backgroundColor: getSeveriteColor(anomalie.severite) }]}>
                      <MaterialCommunityIcons name={getTypeIcon(anomalie.type)} size={20} color="white" />
                    </View>
                    <View style={styles.headerText}>
                      <Text style={styles.anomalieTitre}>{anomalie.titre}</Text>
                      <Text style={styles.anomalieType}>{getTypeLabel(anomalie.type)}</Text>
                    </View>
                  </View>
                  <View style={styles.headerRight}>
                    <Chip
                      style={[styles.severiteChip, { backgroundColor: getSeveriteColor(anomalie.severite) }]}
                      textStyle={{ color: 'white', fontSize: 11 }}
                    >
                      {anomalie.severite}
                    </Chip>
                    <Chip
                      style={[styles.statutChip, { backgroundColor: getStatutColor(anomalie.statut) }]}
                      textStyle={{ color: 'white', fontSize: 11 }}
                    >
                      {anomalie.statut === 'en_cours' ? 'En cours' :
                       anomalie.statut === 'resolue' ? 'Résolue' : 'Ignorée'}
                    </Chip>
                  </View>
                </View>

                <Text style={styles.description}>{anomalie.description}</Text>

                <View style={styles.details}>
                  <View style={styles.detailRow}>
                    <MaterialCommunityIcons name="account" size={16} color="#666" />
                    <Text style={styles.detailText}>
                      {anomalie.agent.prenom} {anomalie.agent.nom}
                    </Text>
                  </View>
                  <View style={styles.detailRow}>
                    <MaterialCommunityIcons name="map-marker" size={16} color="#666" />
                    <Text style={styles.detailText}>{anomalie.site.nom}</Text>
                  </View>
                  <View style={styles.detailRow}>
                    <MaterialCommunityIcons name="clock" size={16} color="#666" />
                    <Text style={styles.detailText}>
                      {new Date(anomalie.date).toLocaleString()}
                    </Text>
                  </View>
                  {anomalie.tourneeId && (
                    <TouchableOpacity
                      onPress={() => navigation.navigate('TourneeDetails', { id: anomalie.tourneeId })}
                    >
                      <View style={styles.detailRow}>
                        <MaterialCommunityIcons name="map-marker-path" size={16} color="#3498db" />
                        <Text style={[styles.detailText, styles.linkText]}>
                          Voir la tournée #{anomalie.tourneeId}
                        </Text>
                      </View>
                    </TouchableOpacity>
                  )}
                </View>

                {anomalie.commentaire && (
                  <View style={styles.commentaire}>
                    <MaterialCommunityIcons name="comment" size={16} color="#666" />
                    <Text style={styles.commentaireText}>{anomalie.commentaire}</Text>
                  </View>
                )}

                {anomalie.statut === 'en_cours' && (
                  <View style={styles.actions}>
                    <Button
                      mode="contained"
                      onPress={() => handleResoudre(anomalie)}
                      style={[styles.actionButton, styles.resoudreButton]}
                      icon="check"
                    >
                      Résoudre
                    </Button>
                    <Button
                      mode="outlined"
                      onPress={() => handleIgnore(anomalie)}
                      style={[styles.actionButton, styles.ignorerButton]}
                      textColor="#e74c3c"
                    >
                      Ignorer
                    </Button>
                  </View>
                )}

                {anomalie.photo && (
                  <TouchableOpacity style={styles.photoButton}>
                    <MaterialCommunityIcons name="image" size={16} color="#666" />
                    <Text style={styles.photoText}>Voir la photo</Text>
                  </TouchableOpacity>
                )}
              </Card.Content>
            </Card>
          ))
        )}
        <View style={styles.bottomPadding} />
      </ScrollView>

      {/* Dialogue de résolution */}
      <Portal>
        <Dialog visible={dialogVisible} onDismiss={() => setDialogVisible(false)}>
          <Dialog.Title>Résoudre l'anomalie</Dialog.Title>
          <Dialog.Content>
            <TextInput
              label="Commentaire de résolution"
              value={resolutionComment}
              onChangeText={setResolutionComment}
              mode="outlined"
              multiline
              numberOfLines={3}
              style={styles.dialogInput}
            />
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setDialogVisible(false)}>Annuler</Button>
            <Button onPress={handleResoudreSubmit}>Confirmer</Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>

      {/* FAB pour ajouter/modifier */}
      <FAB
        icon="filter"
        style={styles.fab}
        onPress={clearFilters}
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
  anomalieCard: {
    marginBottom: 16,
    borderRadius: 12,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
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
  anomalieTitre: {
    fontSize: 16,
    fontWeight: '600',
  },
  anomalieType: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  headerRight: {
    flexDirection: 'row',
    gap: 4,
  },
  severiteChip: {
    height: 24,
  },
  statutChip: {
    height: 24,
  },
  description: {
    fontSize: 14,
    color: '#666',
    marginBottom: 12,
  },
  details: {
    marginBottom: 12,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 2,
  },
  detailText: {
    marginLeft: 8,
    fontSize: 13,
    color: '#666',
  },
  linkText: {
    color: '#3498db',
    textDecorationLine: 'underline',
  },
  commentaire: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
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
  actions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
    gap: 8,
  },
  actionButton: {
    flex: 1,
  },
  resoudreButton: {
    backgroundColor: '#27ae60',
  },
  ignorerButton: {
    borderColor: '#e74c3c',
  },
  photoButton: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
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
  dialogInput: {
    backgroundColor: 'white',
    minHeight: 100,
  },
  fab: {
    position: 'absolute',
    right: 16,
    bottom: 16,
    backgroundColor: '#2c3e50',
  },
});