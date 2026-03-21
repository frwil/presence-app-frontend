// mobile/src/screens/superviseur/ControleurDetailsScreen.tsx
import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  RefreshControl,
  Alert,
  TouchableOpacity,
  Linking,
} from 'react-native';
import {
  Text,
  Card,
  ActivityIndicator,
  Chip,
  Button,
  List,
  Avatar,
  IconButton,
  Title,
  Divider,
} from 'react-native-paper';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { superviseurService } from '../../services/superviseurService';

export const ControleurDetailsScreen = ({ route, navigation }: any) => {
  // ✅ Vérification que route.params existe
  const id = route?.params?.id;
  
  const [controleur, setControleur] = useState<any>(null);
  const [tournees, setTournees] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState('info');

  useEffect(() => {
    // ✅ Vérifier que l'ID est présent
    if (!id) {
      Alert.alert('Erreur', 'ID du contrôleur manquant');
      navigation.goBack();
      return;
    }
    
    loadData();
  }, []);

  const loadData = async () => {
    if (!id) return;
    
    try {
      const [details, historique] = await Promise.all([
        superviseurService.getControleurDetails(id),
        superviseurService.getControleurTournees(id),
      ]);
      
      console.log('📦 Détails chargés:', details);
      console.log('📦 Tournées chargées:', historique);
      
      setControleur(details);
      setTournees(Array.isArray(historique) ? historique : []);
    } catch (error) {
      console.error('Erreur chargement détails:', error);
      Alert.alert('Erreur', 'Impossible de charger les détails');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  const getStatutColor = () => {
    if (!controleur) return '#95a5a6';
    if (!controleur.actif) return '#95a5a6';
    if (controleur.enTournee) return '#f39c12';
    return '#27ae60';
  };
  console.log(controleur.stats);

  const getStatutLabel = () => {
    if (!controleur) return 'Chargement...';
    if (!controleur.actif) return 'Inactif';
    if (controleur.enTournee) return 'En tournée';
    return 'Disponible';
  };

  const handleTourneePress = (tournee: any) => {
    if (tournee?.id) {
      navigation.navigate('TourneeDetails', { id: tournee.id });
    } else {
      console.warn('Tournée sans ID:', tournee);
      Alert.alert('Erreur', 'Impossible d\'afficher les détails de cette tournée');
    }
  };

  if (!id) {
    return (
      <View style={styles.errorContainer}>
        <MaterialCommunityIcons name="alert-circle" size={60} color="#e74c3c" />
        <Text style={styles.errorText}>ID du contrôleur manquant</Text>
        <Button mode="contained" onPress={() => navigation.goBack()}>
          Retour
        </Button>
      </View>
    );
  }

  if (loading && !refreshing) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#2c3e50" />
      </View>
    );
  }

  if (!controleur) {
    return (
      <View style={styles.errorContainer}>
        <MaterialCommunityIcons name="alert-circle" size={60} color="#e74c3c" />
        <Text style={styles.errorText}>Contrôleur non trouvé</Text>
        <Button mode="contained" onPress={() => navigation.goBack()}>
          Retour
        </Button>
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
      {/* En-tête avec photo et infos principales */}
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <Avatar.Text
            size={80}
            label={`${controleur.prenom?.[0] || ''}${controleur.nom?.[0] || ''}`}
            style={{ backgroundColor: getStatutColor() }}
          />
          <View style={styles.headerInfo}>
            <Text style={styles.name}>{controleur.prenom} {controleur.nom}</Text>
            <Text style={styles.email}>{controleur.email}</Text>
            <Chip
              style={[styles.statusChip, { backgroundColor: getStatutColor() }]}
              textStyle={{ color: 'white' }}
            >
              {getStatutLabel()}
            </Chip>
          </View>
        </View>
        
        {/* Boutons d'action rapide */}
        <View style={styles.headerActions}>
          <IconButton
            icon="phone"
            mode="contained"
            onPress={() => Linking.openURL(`tel:${controleur.telephone}`)}
            disabled={!controleur.telephone}
            containerColor="#2c3e50"
            iconColor="white"
            size={24}
          />
          <IconButton
            icon="email"
            mode="contained"
            onPress={() => Linking.openURL(`mailto:${controleur.email}`)}
            containerColor="#2c3e50"
            iconColor="white"
            size={24}
          />
          <IconButton
            icon="message"
            mode="contained"
            onPress={() => {/* Ouvrir chat */}}
            containerColor="#2c3e50"
            iconColor="white"
            size={24}
          />
        </View>
      </View>

      {/* Statistiques rapides */}
      <View style={styles.statsGrid}>
        <Card style={styles.statCard}>
          <Card.Content>
            <Text style={styles.statValue}>{controleur.tournees?.length || 0}</Text>
            <Text style={styles.statLabel}>Tournées</Text>
          </Card.Content>
        </Card>
        <Card style={styles.statCard}>
          <Card.Content>
            <Text style={styles.statValue}>{controleur.tournees?.sitesVisites || 0}</Text>
            <Text style={styles.statLabel}>Visites</Text>
          </Card.Content>
        </Card>
        <Card style={styles.statCard}>
          <Card.Content>
            <Text style={styles.statValue}>{controleur.stats?.tauxCompletion || 0}%</Text>
            <Text style={styles.statLabel}>Réussite</Text>
          </Card.Content>
        </Card>
      </View>

      {/* Onglets */}
      <View style={styles.tabs}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'info' && styles.activeTab]}
          onPress={() => setActiveTab('info')}
        >
          <Text style={[styles.tabText, activeTab === 'info' && styles.activeTabText]}>
            Informations
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'tournees' && styles.activeTab]}
          onPress={() => setActiveTab('tournees')}
        >
          <Text style={[styles.tabText, activeTab === 'tournees' && styles.activeTabText]}>
            Tournées
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'stats' && styles.activeTab]}
          onPress={() => setActiveTab('stats')}
        >
          <Text style={[styles.tabText, activeTab === 'stats' && styles.activeTabText]}>
            Statistiques
          </Text>
        </TouchableOpacity>
      </View>

      {/* Contenu des onglets */}
      {activeTab === 'info' && (
        <Card style={styles.infoCard}>
          <Card.Content>
            <List.Item
              title="Téléphone"
              description={controleur.telephone || 'Non renseigné'}
              left={props => <List.Icon {...props} icon="phone" />}
            />
            <Divider />
            <List.Item
              title="Email"
              description={controleur.email}
              left={props => <List.Icon {...props} icon="email" />}
            />
            <Divider />
            <List.Item
              title="Dernière connexion"
              description={controleur.derniereConnexion ? new Date(controleur.derniereConnexion).toLocaleString() : 'N/A'}
              left={props => <List.Icon {...props} icon="clock" />}
            />
            <Divider />
            <List.Item
              title="Code PIN"
              description={controleur.pinCode || 'Non défini'}
              left={props => <List.Icon {...props} icon="lock" />}
            />
          </Card.Content>
        </Card>
      )}

      {activeTab === 'tournees' && (
        <View>
          {!tournees || tournees.length === 0 ? (
            <Card style={styles.emptyCard}>
              <Card.Content>
                <Text style={styles.emptyText}>Aucune tournée</Text>
              </Card.Content>
            </Card>
          ) : (
            tournees.map((tournee) => {
              if (!tournee) return null;
              const key = tournee.id || `tournee-${Math.random()}`;
              
              return (
                <TouchableOpacity
                  key={key}
                  onPress={() => handleTourneePress(tournee)}
                  disabled={!tournee.id}
                >
                  <Card style={[styles.tourneeCard, !tournee.id && styles.disabledCard]}>
                    <Card.Content>
                      <View style={styles.tourneeHeader}>
                        <Text style={styles.tourneeNom}>{tournee.nom || 'Tournée sans nom'}</Text>
                        {tournee.statut && (
                          <Chip
                            style={[
                              styles.tourneeStatut,
                              { backgroundColor: tournee.statut === 'terminee' ? '#27ae60' : '#f39c12' }
                            ]}
                            textStyle={{ color: 'white' }}
                          >
                            {tournee.statut}
                          </Chip>
                        )}
                      </View>
                      <Text style={styles.tourneeDate}>
                        {tournee.dateDebut ? new Date(tournee.dateDebut).toLocaleDateString() : 'Date inconnue'}
                      </Text>
                      <View style={styles.tourneeStats}>
                        <Text>{tournee.sitesVisites || 0}/{tournee.sitesTotal || 0} sites</Text>
                        <Text>{tournee.distance || 0} km</Text>
                      </View>
                    </Card.Content>
                  </Card>
                </TouchableOpacity>
              );
            })
          )}
        </View>
      )}

      {activeTab === 'stats' && (
        <Card style={styles.statsCard}>
          <Card.Content>
            <Title>Performance</Title>
            
            {/* ✅ Statistiques détaillées depuis l'objet stats */}
            <View style={styles.performanceItem}>
              <Text>Présences validées</Text>
              <Text style={styles.performanceValue}>
                {controleur.stats?.validees ?? 0}
              </Text>
            </View>
            
            <View style={styles.performanceItem}>
              <Text>Anomalies signalées</Text>
              <Text style={styles.performanceValue}>
                {controleur.stats?.anomalies ?? 0}
              </Text>
            </View>
            
            {/* ✅ Si ces champs n'existent pas dans votre API, utilisez des valeurs calculées */}
            <View style={styles.performanceItem}>
              <Text>Total présences</Text>
              <Text style={styles.performanceValue}>
                {controleur.stats?.presences ?? 0}
              </Text>
            </View>
            
            <View style={styles.performanceItem}>
              <Text>Tournées réalisées</Text>
              <Text style={styles.performanceValue}>
                {controleur.stats?.tournees ?? 0}
              </Text>
            </View>
            
            <View style={styles.performanceItem}>
              <Text>Sites visités</Text>
              <Text style={styles.performanceValue}>
                {controleur.stats?.sitesVisites ?? 0}
              </Text>
            </View>
          </Card.Content>
        </Card>
      )}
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
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  errorText: {
    fontSize: 18,
    color: '#666',
    marginTop: 10,
    marginBottom: 20,
  },
  header: {
    backgroundColor: 'white',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerInfo: {
    marginLeft: 16,
    flex: 1,
  },
  name: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#2c3e50',
  },
  email: {
    fontSize: 14,
    color: '#666',
    marginTop: 4,
    marginBottom: 8,
  },
  statusChip: {
    alignSelf: 'flex-start',
    height: 30,
  },
  headerActions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#eee',
  },
  statsGrid: {
    flexDirection: 'row',
    padding: 16,
    justifyContent: 'space-between',
  },
  statCard: {
    flex: 1,
    marginHorizontal: 4,
    borderRadius: 12,
    elevation: 2,
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#2c3e50',
    textAlign: 'center',
  },
  statLabel: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
    marginTop: 4,
  },
  tabs: {
    flexDirection: 'row',
    backgroundColor: 'white',
    marginHorizontal: 16,
    borderRadius: 8,
    padding: 4,
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: 6,
  },
  activeTab: {
    backgroundColor: '#2c3e50',
  },
  tabText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#666',
  },
  activeTabText: {
    color: 'white',
  },
  infoCard: {
    margin: 16,
    marginTop: 8,
    borderRadius: 12,
    elevation: 2,
  },
  emptyCard: {
    margin: 16,
    padding: 20,
    alignItems: 'center',
    borderRadius: 12,
  },
  emptyText: {
    color: '#666',
    fontSize: 16,
  },
  tourneeCard: {
    marginHorizontal: 16,
    marginBottom: 8,
    borderRadius: 12,
    elevation: 2,
  },
  disabledCard: {
    opacity: 0.5,
  },
  tourneeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  tourneeNom: {
    fontSize: 16,
    fontWeight: '600',
    flex: 1,
  },
  tourneeStatut: {
    height: 30,
  },
  tourneeDate: {
    fontSize: 13,
    color: '#666',
    marginBottom: 8,
  },
  tourneeStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  statsCard: {
    margin: 16,
    marginTop: 8,
    borderRadius: 12,
    elevation: 2,
  },
  performanceItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  performanceValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2c3e50',
  },
});