// mobile/src/screens/superviseur/DashboardScreen.tsx
import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  RefreshControl,
  Dimensions,
  Alert,
  Platform,
} from 'react-native';
import {
  Text,
  Card,
  ActivityIndicator,
  Chip,
  Button,
  List,
  Avatar,
  Badge,
  IconButton,
} from 'react-native-paper';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { LineChart, PieChart } from 'react-native-chart-kit';
import { useFocusEffect } from '@react-navigation/native';
import { superviseurService } from '../../services/superviseurService';
import { useAuth } from '../../hooks/useAuth';

interface DashboardStats {
  totalPresences: number;
  validees: number;
  enAttente: number;
  anomalies: number;
  tauxValidation: number;
  tourneesEnCours: number;
  controleursActifs: number;
}

interface PresenceRecente {
  id: number;
  agent: string;
  agentId: number;
  site: string;
  siteId: number;
  date: string;
  statut: 'validee' | 'en_attente' | 'anomalie';
  tourneeId?: number;
}

interface AgentPerformance {
  id: number;
  nom: string;
  prenom: string;
  presences: number;
  taux: number;
  actif: boolean;
  tourneeEnCours?: string;
}

export const DashboardScreen = ({ navigation }: any) => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [stats, setStats] = useState<DashboardStats>({
    totalPresences: 0,
    validees: 0,
    enAttente: 0,
    anomalies: 0,
    tauxValidation: 0,
    tourneesEnCours: 0,
    controleursActifs: 0,
  });
  const [recentPresences, setRecentPresences] = useState<PresenceRecente[]>([]);
  const [agents, setAgents] = useState<AgentPerformance[]>([]);
  const [activiteHebdo, setActiviteHebdo] = useState<number[]>([]);
  const [periode, setPeriode] = useState<'semaine' | 'mois'>('semaine');

  useFocusEffect(
    React.useCallback(() => {
      loadData();
    }, [])
  );

  const loadData = async () => {
    try {
      // Charger les statistiques globales
      const statsData = await superviseurService.getDashboardStats();
      setStats(statsData);

      // Charger les présences récentes
      const recentes = await superviseurService.getRecentPresences(10);
      setRecentPresences(Array.isArray(recentes) ? recentes : []);

      // Charger les performances des agents
      const agentsData = await superviseurService.getAgentsPerformance();
      setAgents(Array.isArray(agentsData) ? agentsData : []);

      // Charger l'activité hebdomadaire
      const activite = await superviseurService.getActiviteHebdomadaire();
      setActiviteHebdo(Array.isArray(activite) ? activite : [0, 0, 0, 0, 0, 0, 0]);
    } catch (error) {
      console.error('❌ Erreur chargement dashboard:', error);
      Alert.alert(
        'Erreur',
        'Impossible de charger les données du tableau de bord'
      );
      setRecentPresences([]);
      setAgents([]);
      setActiviteHebdo([0, 0, 0, 0, 0, 0, 0]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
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

  // ✅ Fonction pour formater les données du graphique
  const getChartData = () => {
    return {
      labels: periode === 'semaine' 
        ? ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim']
        : ['S1', 'S2', 'S3', 'S4'],
      datasets: [
        {
          data: activiteHebdo.length ? activiteHebdo : [0, 0, 0, 0, 0, 0, 0],
          color: (opacity = 1) => `rgba(44, 62, 80, ${opacity})`,
          strokeWidth: 2,
        },
      ],
    };
  };

  // ✅ Fonction pour formater les données du camembert
  const getPieData = () => {
    return [
      {
        name: 'Validées',
        population: stats.validees,
        color: '#27ae60',
        legendFontColor: '#2c3e50',
      },
      {
        name: 'En attente',
        population: stats.enAttente,
        color: '#f39c12',
        legendFontColor: '#2c3e50',
      },
      {
        name: 'Anomalies',
        population: stats.anomalies,
        color: '#e74c3c',
        legendFontColor: '#2c3e50',
      },
    ].filter(item => item.population > 0);
  };

  // ✅ Handlers de navigation
  const handleNavigateToTournees = () => {
    navigation.navigate('TourneeList');
  };

  const handleNavigateToControleurDetails = (agent: AgentPerformance) => {
    navigation.getParent()?.navigate('ControleurDetails', { id: agent.id });
  };

  const handleNavigateToPresenceDetails = (presence: PresenceRecente) => {
    navigation.getParent()?.navigate('PresenceDetails', { id: presence.id });
  };

  const handleNavigateToPresenceHistory = () => {
    navigation.navigate('Presences');
  };

  const handleNavigateToControleurList = () => {
    navigation.navigate('Controleurs');
  };

  const handleNavigateToRapports = () => {
    navigation.navigate('Rapports');
  };

  const handleNavigateToNotifications = () => {
    navigation.navigate('Notifications');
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
      contentContainerStyle={styles.scrollContent}
    >
      {/* En-tête avec bienvenue */}
      <View style={styles.header}>
        <View>
          <Text style={styles.welcome}>Bonjour,</Text>
          <Text style={styles.title}>{user?.prenom} {user?.nom}</Text>
        </View>
        <IconButton
          icon="bell-outline"
          size={24}
          onPress={handleNavigateToNotifications}
        />
      </View>

      {/* Cartes statistiques principales */}
      <View style={styles.statsGrid}>
        <Card style={[styles.statCard, styles.statTotal]}>
          <Card.Content>
            <MaterialCommunityIcons name="calendar-check" size={30} color="white" />
            <Text style={styles.statValue}>{stats.totalPresences}</Text>
            <Text style={styles.statLabel}>Total présences</Text>
          </Card.Content>
        </Card>

        <Card style={[styles.statCard, styles.statSuccess]}>
          <Card.Content>
            <MaterialCommunityIcons name="check-circle" size={30} color="white" />
            <Text style={styles.statValue}>{stats.validees}</Text>
            <Text style={styles.statLabel}>Validées</Text>
          </Card.Content>
        </Card>

        <Card style={[styles.statCard, styles.statWarning]}>
          <Card.Content>
            <MaterialCommunityIcons name="clock" size={30} color="white" />
            <Text style={styles.statValue}>{stats.enAttente}</Text>
            <Text style={styles.statLabel}>En attente</Text>
          </Card.Content>
        </Card>

        <Card style={[styles.statCard, styles.statDanger]}>
          <Card.Content>
            <MaterialCommunityIcons name="alert-circle" size={30} color="white" />
            <Text style={styles.statValue}>{stats.anomalies}</Text>
            <Text style={styles.statLabel}>Anomalies</Text>
          </Card.Content>
        </Card>
      </View>

      {/* Cartes secondaires */}
      <View style={styles.secondaryStats}>
        <Card style={styles.secondaryCard}>
          <Card.Content style={styles.secondaryContent}>
            <MaterialCommunityIcons name="map-marker-path" size={24} color="#2c3e50" />
            <View>
              <Text style={styles.secondaryValue}>{stats.tourneesEnCours}</Text>
              <Text style={styles.secondaryLabel}>Tournées en cours</Text>
            </View>
          </Card.Content>
        </Card>

        <Card style={styles.secondaryCard}>
          <Card.Content style={styles.secondaryContent}>
            <MaterialCommunityIcons name="account-group" size={24} color="#2c3e50" />
            <View>
              <Text style={styles.secondaryValue}>{stats.controleursActifs}</Text>
              <Text style={styles.secondaryLabel}>Contrôleurs actifs</Text>
            </View>
          </Card.Content>
        </Card>

        <Card style={styles.secondaryCard}>
          <Card.Content style={styles.secondaryContent}>
            <MaterialCommunityIcons name="percent" size={24} color="#2c3e50" />
            <View>
              <Text style={styles.secondaryValue}>{stats.tauxValidation}%</Text>
              <Text style={styles.secondaryLabel}>Taux validation</Text>
            </View>
          </Card.Content>
        </Card>
      </View>

      {/* Graphiques */}
      <View style={styles.chartsContainer}>
        <Card style={styles.chartCard}>
          <Card.Title 
            title="Activité" 
            right={(props) => (
              <View style={styles.chartControls}>
                <Chip
                  selected={periode === 'semaine'}
                  onPress={() => setPeriode('semaine')}
                  style={periode === 'semaine' ? styles.chipSelected : styles.chip}
                  textStyle={periode === 'semaine' ? { color: 'white' } : {}}
                >
                  Semaine
                </Chip>
                <Chip
                  selected={periode === 'mois'}
                  onPress={() => setPeriode('mois')}
                  style={periode === 'mois' ? styles.chipSelected : styles.chip}
                  textStyle={periode === 'mois' ? { color: 'white' } : {}}
                >
                  Mois
                </Chip>
              </View>
            )}
          />
          <Card.Content>
            <LineChart
              data={getChartData()}
              width={Dimensions.get('window').width - 32}
              height={200}
              chartConfig={{
                backgroundColor: '#ffffff',
                backgroundGradientFrom: '#ffffff',
                backgroundGradientTo: '#ffffff',
                decimalPlaces: 0,
                color: (opacity = 1) => `rgba(44, 62, 80, ${opacity})`,
                style: {
                  borderRadius: 16,
                },
              }}
              bezier
              style={styles.chart}
            />
          </Card.Content>
        </Card>

        <Card style={styles.pieCard}>
          <Card.Title title="Répartition" />
          <Card.Content>
            <PieChart
              data={getPieData()}
              width={Dimensions.get('window').width - 32}
              height={200}
              chartConfig={{
                color: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
              }}
              accessor="population"
              backgroundColor="transparent"
              paddingLeft="15"
              absolute
            />
          </Card.Content>
        </Card>
      </View>

      {/* Présences récentes */}
      <Card style={styles.recentCard}>
        <Card.Title 
          title="Présences récentes" 
          right={(props) => (
            <Button onPress={handleNavigateToPresenceHistory}>
              Voir tout
            </Button>
          )}
        />
        <Card.Content>
          {recentPresences.length === 0 ? (
            <Text style={styles.emptyText}>Aucune présence récente</Text>
          ) : (
            recentPresences.map((presence) => (
              <List.Item
                key={presence.id}
                title={presence.agent}
                description={`${presence.site} - ${new Date(presence.date).toLocaleString()}`}
                left={props => (
                  <Avatar.Icon
                    {...props}
                    icon="account"
                    size={40}
                    style={{ backgroundColor: '#2c3e50' }}
                  />
                )}
                right={props => (
                  <Chip
                    icon={getStatutIcon(presence.statut)}
                    style={{ backgroundColor: getStatutColor(presence.statut) }}
                    textStyle={{ color: 'white' }}
                  >
                    {presence.statut}
                  </Chip>
                )}
                onPress={() => handleNavigateToPresenceDetails(presence)}
              />
            ))
          )}
        </Card.Content>
      </Card>

      {/* Performance des contrôleurs */}
      <Card style={styles.agentsCard}>
        <Card.Title 
          title="Performance des contrôleurs"
          right={(props) => (
            <Button onPress={handleNavigateToControleurList}>
              Voir tout
            </Button>
          )}
        />
        <Card.Content>
          {agents.length === 0 ? (
            <Text style={styles.emptyText}>Aucune donnée de performance</Text>
          ) : (
            agents.slice(0, 5).map((agent) => (
              <List.Item
                key={agent.id}
                title={`${agent.prenom} ${agent.nom}`}
                description={`${agent.presences} présences • ${agent.taux}% réussite`}
                left={props => (
                  <Avatar.Text
                    {...props}
                    label={`${agent.prenom[0]}${agent.nom[0]}`}
                    size={40}
                    style={{ backgroundColor: agent.actif ? '#27ae60' : '#95a5a6' }}
                  />
                )}
                right={props => (
                  agent.tourneeEnCours ? (
                    <Chip icon="clock" style={styles.chipWarning} textStyle={{ color: 'white' }}>
                      En tournée
                    </Chip>
                  ) : (
                    <Chip icon="check" style={styles.chipSuccess} textStyle={{ color: 'white' }}>
                      Disponible
                    </Chip>
                  )
                )}
                onPress={() => handleNavigateToControleurDetails(agent)}
              />
            ))
          )}
        </Card.Content>
      </Card>

      {/* Boutons d'action rapide */}
      <View style={styles.actions}>
        <Button
          mode="contained"
          onPress={handleNavigateToTournees}
          style={styles.actionButton}
          labelStyle={styles.actionButtonLabel}
          icon="map-marker-path"
        >
          Tournées
        </Button>
        <Button
          mode="contained"
          onPress={handleNavigateToControleurList}
          style={styles.actionButton}
          labelStyle={styles.actionButtonLabel}
          icon="account-group"
        >
          Contrôleurs
        </Button>
        <Button
          mode="contained"
          onPress={handleNavigateToRapports}
          style={styles.actionButton}
          labelStyle={styles.actionButtonLabel}
          icon="file-document"
        >
          Rapports
        </Button>
      </View>
      <View style={styles.bottomSpace} />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  scrollContent: {
    flexGrow: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  welcome: {
    fontSize: 14,
    color: '#666',
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#2c3e50',
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 8,
  },
  statCard: {
    width: '48%',
    margin: '1%',
    borderRadius: 12,
    elevation: 4,
  },
  statTotal: {
    backgroundColor: '#2c3e50',
  },
  statSuccess: {
    backgroundColor: '#27ae60',
  },
  statWarning: {
    backgroundColor: '#f39c12',
  },
  statDanger: {
    backgroundColor: '#e74c3c',
  },
  statValue: {
    fontSize: 28,
    fontWeight: 'bold',
    color: 'white',
    marginTop: 8,
  },
  statLabel: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
  },
  secondaryStats: {
    flexDirection: 'row',
    padding: 16,
    paddingTop: 0,
    justifyContent: 'space-between',
  },
  secondaryCard: {
    flex: 1,
    marginHorizontal: 4,
    borderRadius: 8,
    backgroundColor: 'white',
  },
  secondaryContent: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
  },
  secondaryValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginLeft: 8,
  },
  secondaryLabel: {
    fontSize: 12,
    color: '#666',
    marginLeft: 8,
  },
  chartsContainer: {
    padding: 16,
    paddingTop: 0,
  },
  chartCard: {
    marginBottom: 16,
    borderRadius: 12,
  },
  pieCard: {
    borderRadius: 12,
  },
  chartControls: {
    flexDirection: 'row',
    marginRight: 16,
  },
  chip: {
    marginHorizontal: 2,
    backgroundColor: '#f0f0f0',
  },
  chipSelected: {
    marginHorizontal: 2,
    backgroundColor: '#2c3e50',
  },
  chart: {
    marginVertical: 8,
    borderRadius: 16,
  },
  recentCard: {
    margin: 16,
    marginTop: 0,
    borderRadius: 12,
  },
  chipSuccess: {
    backgroundColor: '#27ae60',
  },
  chipWarning: {
    backgroundColor: '#f39c12',
  },
  chipDanger: {
    backgroundColor: '#e74c3c',
  },
  agentsCard: {
    margin: 16,
    marginTop: 0,
    borderRadius: 12,
  },
  badge: {
    backgroundColor: '#3498db',
    color: 'white',
  },
  actions: {
    flexDirection: 'row',
    padding: 16,
    justifyContent: 'space-around',
  },
  actionButton: {
    flex: 1,
    marginHorizontal: 4,
    backgroundColor: '#2c3e50',
  },
  actionButtonLabel: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
  emptyText: {
    textAlign: 'center',
    color: '#666',
    padding: 20,
    fontStyle: 'italic',
  },
  bottomSpace: {
    height: Platform.OS === 'ios' ? 40 : 30,
  },
});