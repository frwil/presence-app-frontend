import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  RefreshControl,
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
} from 'react-native-paper';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { LineChart } from 'react-native-chart-kit';

interface DashboardStats {
  totalPresences: number;
  validees: number;
  enAttente: number;
  anomalies: number;
  tauxValidation: number;
}

export const DashboardScreen = ({ navigation }: any) => {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [stats, setStats] = useState<DashboardStats>({
    totalPresences: 0,
    validees: 0,
    enAttente: 0,
    anomalies: 0,
    tauxValidation: 0,
  });
  const [recentPresences, setRecentPresences] = useState<any[]>([]);
  const [agents, setAgents] = useState<any[]>([]);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      // Simulation API
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      setStats({
        totalPresences: 245,
        validees: 198,
        enAttente: 32,
        anomalies: 15,
        tauxValidation: 80.8,
      });

      setRecentPresences([
        {
          id: 1,
          agent: 'Jean Dupont',
          site: 'Résidence Les Jardins',
          date: '2024-01-15 14:30',
          statut: 'validee',
        },
        {
          id: 2,
          agent: 'Marie Martin',
          site: 'Entreprise TechCorp',
          date: '2024-01-15 13:15',
          statut: 'en_attente',
        },
        {
          id: 3,
          agent: 'Pierre Durand',
          site: 'Centre Commercial',
          date: '2024-01-15 11:45',
          statut: 'anomalie',
        },
      ]);

      setAgents([
        { id: 1, nom: 'Dupont', prenom: 'Jean', presences: 42, taux: 95 },
        { id: 2, nom: 'Martin', prenom: 'Marie', presences: 38, taux: 88 },
        { id: 3, nom: 'Durand', prenom: 'Pierre', presences: 35, taux: 92 },
      ]);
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

  const chartData = {
    labels: ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'],
    datasets: [
      {
        data: [45, 52, 48, 55, 60, 42, 38],
        color: (opacity = 1) => `rgba(44, 62, 80, ${opacity})`,
        strokeWidth: 2,
      },
    ],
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
      {/* En-tête avec statistiques */}
      <View style={styles.header}>
        <Text style={styles.title}>Tableau de bord</Text>
        <Text style={styles.date}>{new Date().toLocaleDateString()}</Text>
      </View>

      {/* Cartes statistiques */}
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

      {/* Graphique */}
      <Card style={styles.chartCard}>
        <Card.Title title="Présences cette semaine" />
        <Card.Content>
          <LineChart
            data={chartData}
            width={350}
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

      {/* Présences récentes */}
      <Card style={styles.recentCard}>
        <Card.Title title="Présences récentes" />
        <Card.Content>
          {recentPresences.map((presence) => (
            <List.Item
              key={presence.id}
              title={presence.agent}
              description={`${presence.site} - ${presence.date}`}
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
                  icon={
                    presence.statut === 'validee' ? 'check' :
                    presence.statut === 'en_attente' ? 'clock' : 'alert'
                  }
                  style={
                    presence.statut === 'validee' ? styles.chipSuccess :
                    presence.statut === 'en_attente' ? styles.chipWarning :
                    styles.chipDanger
                  }
                >
                  {presence.statut}
                </Chip>
              )}
            />
          ))}
        </Card.Content>
      </Card>

      {/* Top agents */}
      <Card style={styles.agentsCard}>
        <Card.Title title="Top agents" />
        <Card.Content>
          {agents.map((agent) => (
            <List.Item
              key={agent.id}
              title={`${agent.prenom} ${agent.nom}`}
              description={`${agent.presences} présences`}
              left={props => (
                <Avatar.Text
                  {...props}
                  label={`${agent.prenom[0]}${agent.nom[0]}`}
                  size={40}
                  style={{ backgroundColor: '#3498db' }}
                />
              )}
              right={props => (
                <Badge style={styles.badge}>{`${agent.taux}%`}</Badge>
              )}
            />
          ))}
        </Card.Content>
      </Card>

      {/* Boutons d'action */}
      <View style={styles.actions}>
        <Button
          mode="contained"
          onPress={() => navigation.navigate('AgentList')}
          style={styles.actionButton}
          icon="account-group"
        >
          Gérer les agents
        </Button>
        <Button
          mode="outlined"
          onPress={() => navigation.navigate('Reports')}
          style={styles.actionButton}
          icon="file-document"
        >
          Rapports
        </Button>
      </View>
    </ScrollView>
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
  date: {
    fontSize: 14,
    color: '#666',
    marginTop: 4,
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
  chartCard: {
    margin: 16,
    borderRadius: 12,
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
    marginHorizontal: 8,
  },
});