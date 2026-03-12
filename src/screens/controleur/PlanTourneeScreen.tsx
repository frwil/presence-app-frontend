// mobile/src/screens/controleur/PlanTourneeScreen.tsx
import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  Alert,
  TouchableOpacity,
} from 'react-native';
import {
  Text,
  Card,
  Button,
  ActivityIndicator,
  Chip,
  TextInput,
  Divider,
  IconButton,
} from 'react-native-paper';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useAuth } from '../../hooks/useAuth';
import { siteService, Site } from '../../services/siteService';
import { tourneeService, CreateTourneeData } from '../../services/tourneeService';
import { useFocusEffect } from '@react-navigation/native';

interface SelectedSite extends Site {
  selected: boolean;
  ordre: number;
  heurePrevue?: string;
}

export const PlanTourneeScreen = ({ navigation }: any) => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [sites, setSites] = useState<SelectedSite[]>([]);
  const [filteredSites, setFilteredSites] = useState<SelectedSite[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSites, setSelectedSites] = useState<SelectedSite[]>([]);
  const [dateDebut, setDateDebut] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [tourneeNom, setTourneeNom] = useState('');

  useEffect(() => {
    generateTourneeName();
  }, [selectedSites, dateDebut]);

  const generateTourneeName = () => {
    const dateStr = dateDebut.toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
    
    if (selectedSites.length === 0) {
      setTourneeNom(`Tournée du ${dateStr}`);
    } else {
      const premiereVille = selectedSites[0]?.ville || 'site';
      const nbSites = selectedSites.length;
      setTourneeNom(`Tournée ${premiereVille} - ${nbSites} sites - ${dateStr}`);
    }
  };

  useEffect(() => {
    loadSites();
  }, []);

  useFocusEffect(
    React.useCallback(() => {
      loadSites();
    }, [])
  );

  useEffect(() => {
    filterSites();
  }, [searchQuery, sites]);

  const loadSites = async () => {
    setLoading(true);
    try {
      console.log('📡 Chargement des sites...');
      const tousLesSites = await siteService.getAll();
      const sitesWithSelection = tousLesSites.map(site => ({
        ...site,
        selected: false,
        ordre: -1,
      }));
      setSites(sitesWithSelection);
      setFilteredSites(sitesWithSelection);
      console.log('✅ Sites chargés:', tousLesSites.length);
    } catch (error) {
      console.error('Erreur chargement sites:', error);
      Alert.alert('Erreur', 'Impossible de charger les sites');
    } finally {
      setLoading(false);
    }
  };

  const filterSites = () => {
    let filtered = [...sites];
    
    if (searchQuery) {
      filtered = filtered.filter(s => 
        s.nom.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.ville?.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }
    
    setFilteredSites(filtered);
  };

  const toggleSiteSelection = (site: SelectedSite) => {
    const updatedSites = sites.map(s => {
      if (s.id === site.id) {
        return { ...s, selected: !s.selected };
      }
      return s;
    });
    
    setSites(updatedSites);
    
    const newSelectedSites = updatedSites
      .filter(s => s.selected)
      .map((s, index) => ({ ...s, ordre: index + 1 }));
    
    setSelectedSites(newSelectedSites);
  };

  const moveSiteUp = (index: number) => {
    if (index === 0) return;
    
    const newSelectedSites = [...selectedSites];
    [newSelectedSites[index - 1], newSelectedSites[index]] = 
    [newSelectedSites[index], newSelectedSites[index - 1]];
    
    newSelectedSites.forEach((site, i) => {
      site.ordre = i + 1;
    });
    
    setSelectedSites(newSelectedSites);
  };

  const moveSiteDown = (index: number) => {
    if (index === selectedSites.length - 1) return;
    
    const newSelectedSites = [...selectedSites];
    [newSelectedSites[index], newSelectedSites[index + 1]] = 
    [newSelectedSites[index + 1], newSelectedSites[index]];
    
    newSelectedSites.forEach((site, i) => {
      site.ordre = i + 1;
    });
    
    setSelectedSites(newSelectedSites);
  };

  const removeSelectedSite = (siteId: number) => {
    const updatedSites = sites.map(s => {
      if (parseInt(s.id) === siteId) {
        return { ...s, selected: false };
      }
      return s;
    });
    
    setSites(updatedSites);
    
    const newSelectedSites = updatedSites
      .filter(s => s.selected)
      .map((s, index) => ({ ...s, ordre: index + 1 }));
    
    setSelectedSites(newSelectedSites);
  };

  const handleDateChange = (event: any, selectedDate?: Date) => {
    setShowDatePicker(false);
    if (selectedDate) {
      const newDate = new Date(dateDebut);
      newDate.setFullYear(selectedDate.getFullYear());
      newDate.setMonth(selectedDate.getMonth());
      newDate.setDate(selectedDate.getDate());
      setDateDebut(newDate);
    }
  };

  const handleTimeChange = (event: any, selectedTime?: Date) => {
    setShowTimePicker(false);
    if (selectedTime) {
      const newDate = new Date(dateDebut);
      newDate.setHours(selectedTime.getHours());
      newDate.setMinutes(selectedTime.getMinutes());
      setDateDebut(newDate);
    }
  };

  const handleSaveTournee = async () => {
    if (selectedSites.length === 0) {
      Alert.alert('Erreur', 'Sélectionnez au moins un site');
      return;
    }
  
    if (!user?.id) {
      Alert.alert('Erreur', 'Utilisateur non connecté');
      return;
    }
  
    setSaving(true);
    try {
      // Créer l'objet avec le bon typage
      const tourneeData: CreateTourneeData = {
        nom: tourneeNom,
        controleur: `/users/${user.id}`,
        dateDebut: dateDebut.toISOString(),
        statut: 'planifiee', // ← Maintenant c'est le bon type littéral
        sites: selectedSites.map(site => `/api/sites/${site.id}`),
        ordreVisite: selectedSites.map(site => ({
          siteId: parseInt(site.id),
          ordre: site.ordre,
          heurePrevue: site.heurePrevue,
        })),
      };
  
      console.log('📦 Données tournée à envoyer:', JSON.stringify(tourneeData, null, 2));
      
      const result = await tourneeService.createTournee(tourneeData);
      console.log('✅ Tournée créée:', result);
      
      Alert.alert(
        'Succès',
        'Tournée planifiée avec succès',
        [
          {
            text: 'OK',
            onPress: () => navigation.navigate('TourneeList'),
          },
        ]
      );
    } catch (error: any) {
      console.error('❌ Erreur création tournée:', error);
      
      if (error.response) {
        console.error('📦 Réponse erreur:', error.response.data);
        Alert.alert(
          'Erreur',
          error.response.data?.detail || 
          error.response.data?.message || 
          'Erreur lors de la création'
        );
      } else {
        Alert.alert('Erreur', error.message || 'Impossible de créer la tournée');
      }
    } finally {
      setSaving(false);
    }
  };
  const formatDate = (date: Date) => {
    return date.toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  };

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString('fr-FR', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'entreprise': return '#3498db';
      case 'chantier': return '#f39c12';
      case 'administration': return '#2c3e50';
      case 'commerce': return '#27ae60';
      default: return '#95a5a6';
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#2c3e50" />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Planifier une tournée</Text>
        <Text style={styles.subtitle}>
          {selectedSites.length} site{selectedSites.length > 1 ? 's' : ''} sélectionné{selectedSites.length > 1 ? 's' : ''}
        </Text>
      </View>

      <Card style={styles.card}>
        <Card.Title title="Informations générales" />
        <Card.Content>
          <TextInput
            label="Nom de la tournée"
            value={tourneeNom}
            mode="outlined"
            style={[styles.input, styles.readonlyInput]}
            editable={false}
            left={<TextInput.Icon icon="rename-box" />}
          />

          <TouchableOpacity onPress={() => setShowDatePicker(true)}>
            <View pointerEvents="none">
              <TextInput
                label="Date de début"
                value={formatDate(dateDebut)}
                mode="outlined"
                style={styles.input}
                editable={false}
                right={<TextInput.Icon icon="calendar" />}
              />
            </View>
          </TouchableOpacity>

          <TouchableOpacity onPress={() => setShowTimePicker(true)}>
            <View pointerEvents="none">
              <TextInput
                label="Heure de début"
                value={formatTime(dateDebut)}
                mode="outlined"
                style={styles.input}
                editable={false}
                right={<TextInput.Icon icon="clock" />}
              />
            </View>
          </TouchableOpacity>
        </Card.Content>
      </Card>

      <Card style={styles.card}>
        <Card.Title title="Sélectionner les sites" />
        <Card.Content>
          <TextInput
            placeholder="Rechercher un site..."
            value={searchQuery}
            onChangeText={setSearchQuery}
            mode="outlined"
            style={styles.searchInput}
            left={<TextInput.Icon icon="magnify" />}
          />

          {filteredSites.length === 0 ? (
            <Text style={styles.emptyText}>Aucun site trouvé</Text>
          ) : (
            filteredSites.map((site) => (
              <TouchableOpacity
                key={site.id}
                onPress={() => toggleSiteSelection(site)}
              >
                <View style={styles.siteItem}>
                  <View style={styles.siteInfo}>
                    <MaterialCommunityIcons
                      name={site.selected ? 'checkbox-marked' : 'checkbox-blank-outline'}
                      size={24}
                      color={site.selected ? '#27ae60' : '#666'}
                    />
                    <View style={styles.siteDetails}>
                      <Text style={styles.siteName}>{site.nom}</Text>
                      <Text style={styles.siteAddress} numberOfLines={1}>
                        {site.adresse}, {site.codePostal} {site.ville}
                      </Text>
                    </View>
                  </View>
                  {site.type && (
                    <Chip
                      style={[styles.siteType, { backgroundColor: getTypeColor(site.type) }]}
                      textStyle={{ color: 'white', fontSize: 10 }}
                    >
                      {site.type}
                    </Chip>
                  )}
                </View>
              </TouchableOpacity>
            ))
          )}
        </Card.Content>
      </Card>

      {selectedSites.length > 0 && (
        <Card style={styles.card}>
          <Card.Title title="Ordre de visite" />
          <Card.Content>
            {selectedSites.map((site, index) => (
              <View key={site.id}>
                <View style={styles.selectedSiteItem}>
                  <View style={styles.selectedSiteInfo}>
                    <View style={styles.ordreBadge}>
                      <Text style={styles.ordreText}>{site.ordre}</Text>
                    </View>
                    <View style={styles.selectedSiteDetails}>
                      <Text style={styles.selectedSiteName}>{site.nom}</Text>
                      <Text style={styles.selectedSiteAddress} numberOfLines={1}>
                        {site.adresse}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.selectedSiteActions}>
                    <IconButton
                      icon="arrow-up"
                      size={20}
                      onPress={() => moveSiteUp(index)}
                      disabled={index === 0}
                    />
                    <IconButton
                      icon="arrow-down"
                      size={20}
                      onPress={() => moveSiteDown(index)}
                      disabled={index === selectedSites.length - 1}
                    />
                    <IconButton
                      icon="close"
                      size={20}
                      onPress={() => removeSelectedSite(parseInt(site.id))}
                    />
                  </View>
                </View>
                {index < selectedSites.length - 1 && <Divider style={styles.divider} />}
              </View>
            ))}
          </Card.Content>
        </Card>
      )}

      {showDatePicker && (
        <DateTimePicker
          value={dateDebut}
          mode="date"
          display="default"
          onChange={handleDateChange}
        />
      )}

      {showTimePicker && (
        <DateTimePicker
          value={dateDebut}
          mode="time"
          display="default"
          onChange={handleTimeChange}
        />
      )}

      <View style={styles.actions}>
        <Button
          mode="contained"
          onPress={handleSaveTournee}
          loading={saving}
          disabled={saving || selectedSites.length === 0}
          style={styles.saveButton}
          icon="check"
        >
          Planifier la tournée
        </Button>
        <Button
          mode="outlined"
          onPress={() => navigation.goBack()}
          style={styles.cancelButton}
        >
          Annuler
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
  subtitle: {
    fontSize: 14,
    color: '#666',
    marginTop: 4,
  },
  card: {
    margin: 16,
    marginTop: 8,
    marginBottom: 8,
    borderRadius: 12,
    elevation: 2,
  },
  input: {
    marginBottom: 12,
    backgroundColor: 'white',
  },
  readonlyInput: {
    backgroundColor: '#f5f5f5',
  },
  searchInput: {
    marginBottom: 16,
    backgroundColor: 'white',
  },
  siteItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  siteInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  siteDetails: {
    marginLeft: 12,
    flex: 1,
  },
  siteName: {
    fontSize: 16,
    fontWeight: '500',
    color: '#2c3e50',
  },
  siteAddress: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  siteType: {
    height: 32,
    marginLeft: 8,
  },
  selectedSiteItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  selectedSiteInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  ordreBadge: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#2c3e50',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  ordreText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 14,
  },
  selectedSiteDetails: {
    flex: 1,
  },
  selectedSiteName: {
    fontSize: 16,
    fontWeight: '500',
    color: '#2c3e50',
  },
  selectedSiteAddress: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  selectedSiteActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  divider: {
    marginVertical: 4,
  },
  emptyText: {
    textAlign: 'center',
    color: '#666',
    padding: 20,
  },
  actions: {
    padding: 16,
    paddingBottom: 32,
  },
  saveButton: {
    backgroundColor: '#27ae60',
    marginBottom: 8,
    paddingVertical: 6,
  },
  cancelButton: {
    borderColor: '#e74c3c',
    borderWidth: 1,
    paddingVertical: 6,
  },
});