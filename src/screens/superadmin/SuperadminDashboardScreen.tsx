// mobile/src/screens/superadmin/SuperadminDashboardScreen.tsx
import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  RefreshControl,
  Dimensions,
} from 'react-native';
import {
  Text,
  Card,
  Title,
  Paragraph,
  List,
  ActivityIndicator,
  ProgressBar,
} from 'react-native-paper';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useAuth } from '../../hooks/useAuth';
import { statsService, DashboardStats } from '../../services/statsService';
import { LineChart } from 'react-native-chart-kit';
import { CustomHeader } from '../../components/CustomHeader';

export const SuperadminDashboardScreen = ({ navigation }: any) => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [stats, setStats] = useState<DashboardStats | null>(null);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      console.log('📊 Chargement des statistiques...');
      const data = await statsService.getDashboardStats();
      console.log('✅ Statistiques chargées');
      setStats(data);
    } catch (error) {
      console.error('❌ Erreur chargement stats:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadStats();
  };

  const formatNumber = (num: number): string => {
    return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  };

  const calculateProgress = (value: number, total: number): number => {
    if (!total || total === 0) return 0;
    return Math.min(Math.max(value / total, 0), 1);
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
      <CustomHeader navigation={navigation} title="" />
      
      <ScrollView
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        <View style={styles.header}>
          <MaterialCommunityIcons name="shield-crown" size={60} color="#2c3e50" />
          <Title style={styles.title}>Super Administration</Title>
          <Paragraph style={styles.subtitle}>
            Bienvenue, {user?.prenom} {user?.nom}
          </Paragraph>
        </View>

        {/* Cartes de statistiques */}
        <View style={styles.statsGrid}>
          <Card style={[styles.statCard, { backgroundColor: '#3498db' }]}>
            <Card.Content>
              <MaterialCommunityIcons name="account-multiple" size={30} color="white" />
              <Text style={styles.statValue}>{formatNumber(stats?.totalUsers || 0)}</Text>
              <Text style={styles.statLabel}>Utilisateurs</Text>
            </Card.Content>
          </Card>

          <Card style={[styles.statCard, { backgroundColor: '#2ecc71' }]}>
            <Card.Content>
              <MaterialCommunityIcons name="calendar-check" size={30} color="white" />
              <Text style={styles.statValue}>{formatNumber(stats?.totalPresences || 0)}</Text>
              <Text style={styles.statLabel}>Présences</Text>
            </Card.Content>
          </Card>

          <Card style={[styles.statCard, { backgroundColor: '#f39c12' }]}>
            <Card.Content>
              <MaterialCommunityIcons name="map-marker" size={30} color="white" />
              <Text style={styles.statValue}>{formatNumber(stats?.totalSites || 0)}</Text>
              <Text style={styles.statLabel}>Sites</Text>
            </Card.Content>
          </Card>

          <Card style={[styles.statCard, { backgroundColor: '#9b59b6' }]}>
            <Card.Content>
              <MaterialCommunityIcons name="routes" size={30} color="white" />
              <Text style={styles.statValue}>{formatNumber(stats?.totalTournees || 0)}</Text>
              <Text style={styles.statLabel}>Tournées</Text>
            </Card.Content>
          </Card>
        </View>

        {/* Répartition des utilisateurs par rôle */}
        {stats && (
          <Card style={styles.card}>
            <Card.Title title="Répartition des utilisateurs" />
            <Card.Content>
              <View style={styles.roleRow}>
                <Text style={styles.roleLabel}>Super Admin</Text>
                <View style={styles.progressContainer}>
                  <View style={styles.progressBarWrapper}>
                    <ProgressBar
                      progress={calculateProgress(stats.usersByRole.superadmin, stats.totalUsers)}
                      color="#e74c3c"
                      style={styles.progressBar}
                    />
                  </View>
                  <Text style={styles.progressText}>{stats.usersByRole.superadmin}</Text>
                </View>
              </View>

              <View style={styles.roleRow}>
                <Text style={styles.roleLabel}>Admin</Text>
                <View style={styles.progressContainer}>
                  <View style={styles.progressBarWrapper}>
                    <ProgressBar
                      progress={calculateProgress(stats.usersByRole.admin, stats.totalUsers)}
                      color="#f39c12"
                      style={styles.progressBar}
                    />
                  </View>
                  <Text style={styles.progressText}>{stats.usersByRole.admin}</Text>
                </View>
              </View>

              <View style={styles.roleRow}>
                <Text style={styles.roleLabel}>Superviseur</Text>
                <View style={styles.progressContainer}>
                  <View style={styles.progressBarWrapper}>
                    <ProgressBar
                      progress={calculateProgress(stats.usersByRole.superviseur, stats.totalUsers)}
                      color="#3498db"
                      style={styles.progressBar}
                    />
                  </View>
                  <Text style={styles.progressText}>{stats.usersByRole.superviseur}</Text>
                </View>
              </View>

              <View style={styles.roleRow}>
                <Text style={styles.roleLabel}>Contrôleur</Text>
                <View style={styles.progressContainer}>
                  <View style={styles.progressBarWrapper}>
                    <ProgressBar
                      progress={calculateProgress(stats.usersByRole.controleur, stats.totalUsers)}
                      color="#2ecc71"
                      style={styles.progressBar}
                    />
                  </View>
                  <Text style={styles.progressText}>{stats.usersByRole.controleur}</Text>
                </View>
              </View>

              <View style={styles.roleRow}>
                <Text style={styles.roleLabel}>Agent</Text>
                <View style={styles.progressContainer}>
                  <View style={styles.progressBarWrapper}>
                    <ProgressBar
                      progress={calculateProgress(stats.usersByRole.agent, stats.totalUsers)}
                      color="#95a5a6"
                      style={styles.progressBar}
                    />
                  </View>
                  <Text style={styles.progressText}>{stats.usersByRole.agent}</Text>
                </View>
              </View>
            </Card.Content>
          </Card>
        )}

        {/* Graphique d'activité récente */}
        {stats && stats.recentActivity.length > 0 && (
          <Card style={styles.card}>
            <Card.Title title="Activité des 7 derniers jours" />
            <Card.Content>
              <LineChart
                data={{
                  labels: stats.recentActivity.map(a => {
                    const date = new Date(a.date);
                    return `${date.getDate()}/${date.getMonth() + 1}`;
                  }),
                  datasets: [{
                    data: stats.recentActivity.map(a => a.count),
                  }],
                }}
                width={Dimensions.get('window').width - 64}
                height={200}
                chartConfig={{
                  backgroundColor: '#ffffff',
                  backgroundGradientFrom: '#ffffff',
                  backgroundGradientTo: '#ffffff',
                  decimalPlaces: 0,
                  color: (opacity = 1) => `rgba(44, 62, 80, ${opacity})`,
                  style: { borderRadius: 16 },
                }}
                bezier
                style={styles.chart}
              />
            </Card.Content>
          </Card>
        )}

        {/* Menu de navigation */}
        <Card style={styles.card}>
          <Card.Title title="Gestion" />
          <Card.Content>
            <List.Item
              title="Utilisateurs"
              description="Gérer les comptes utilisateurs"
              left={props => <List.Icon {...props} icon="account-group" />}
              right={props => <List.Icon {...props} icon="chevron-right" />}
              onPress={() => navigation.navigate('UserManagement')}
            />
            <List.Item
              title="Rôles et permissions"
              description="Configurer les rôles"
              left={props => <List.Icon {...props} icon="shield-account" />}
              right={props => <List.Icon {...props} icon="chevron-right" />}
              onPress={() => navigation.navigate('RoleManagement')}
            />
            <List.Item
              title="Sites"
              description="Gérer les sites"
              left={props => <List.Icon {...props} icon="map-marker" />}
              right={props => <List.Icon {...props} icon="chevron-right" />}
              onPress={() => navigation.navigate('SiteManagement')}
            />
          </Card.Content>
        </Card>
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
    alignItems: 'center',
    padding: 30,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginTop: 10,
    color: '#2c3e50',
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    marginTop: 5,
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
  card: {
    margin: 16,
    marginTop: 8,
    marginBottom: 8,
    borderRadius: 12,
    elevation: 2,
  },
  roleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 8,
    paddingHorizontal: 8,
  },
  roleLabel: {
    width: 100,
    fontSize: 14,
    color: '#2c3e50',
  },
  progressContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 8,
  },
  progressBarWrapper: {
    flex: 1,
    height: 10,
    backgroundColor: '#ecf0f1',
    borderRadius: 5,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    borderRadius: 5,
  },
  progressText: {
    marginLeft: 12,
    minWidth: 40,
    textAlign: 'right',
    fontSize: 14,
    fontWeight: '600',
    color: '#2c3e50',
  },
  chart: {
    marginVertical: 8,
    borderRadius: 16,
  },
});
