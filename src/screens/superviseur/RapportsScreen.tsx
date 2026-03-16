// mobile/src/screens/superviseur/RapportsScreen.tsx
import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  Alert,
  Platform,
  Share,
  TouchableOpacity, // ✅ AJOUTER CET IMPORT
} from 'react-native';
import {
  Text,
  Card,
  Button,
  ActivityIndicator,
  RadioButton,
  List,
  Divider,
  Chip,
  TextInput,
  HelperText,
  IconButton, // ✅ AJOUTER ICONBUTTON (manquait aussi)
} from 'react-native-paper';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import DateTimePicker from '@react-native-community/datetimepicker';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { superviseurService } from '../../services/superviseurService';

type RapportType = 'journalier' | 'hebdomadaire' | 'mensuel' | 'personnalise';
type FormatType = 'pdf' | 'excel' | 'csv';

export const RapportsScreen = ({ navigation, route }: any) => {
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [type, setType] = useState<RapportType>('journalier');
  const [format, setFormat] = useState<FormatType>('pdf');
  const [dateDebut, setDateDebut] = useState<Date | null>(null);
  const [dateFin, setDateFin] = useState<Date | null>(null);
  const [showDateDebutPicker, setShowDateDebutPicker] = useState(false);
  const [showDateFinPicker, setShowDateFinPicker] = useState(false);
  const [controleurId, setControleurId] = useState<string>('');
  const [siteId, setSiteId] = useState<string>('');
  const [includeStats, setIncludeStats] = useState(true);
  const [includeGraphs, setIncludeGraphs] = useState(true);
  const [includeDetails, setIncludeDetails] = useState(false);
  const [rapportsRecents, setRapportsRecents] = useState<any[]>([]);
  const [presencesData, setPresencesData] = useState<any[]>([]);

  // Si des présences sont passées en paramètre (depuis l'historique)
  useEffect(() => {
    if (route.params?.presences) {
      setPresencesData(route.params.presences);
    }
  }, [route.params]);

  useEffect(() => {
    loadRapportsRecents();
  }, []);

  const loadRapportsRecents = async () => {
    try {
      // Simulation de rapports récents
      setRapportsRecents([
        {
          id: 1,
          nom: 'Rapport journalier 12/03/2024',
          date: new Date().toISOString(),
          type: 'journalier',
          format: 'pdf',
          taille: '2.3 MB',
        },
        {
          id: 2,
          nom: 'Rapport hebdomadaire S10',
          date: new Date(Date.now() - 86400000).toISOString(),
          type: 'hebdomadaire',
          format: 'excel',
          taille: '4.1 MB',
        },
        {
          id: 3,
          nom: 'Rapport mensuel Février 2024',
          date: new Date(Date.now() - 604800000).toISOString(),
          type: 'mensuel',
          format: 'pdf',
          taille: '5.8 MB',
        },
      ]);
    } catch (error) {
      console.error('Erreur chargement rapports récents:', error);
    }
  };

  const handleGenerateRapport = async () => {
    // Validation des dates pour le rapport personnalisé
    if (type === 'personnalise' && (!dateDebut || !dateFin)) {
      Alert.alert('Erreur', 'Veuillez sélectionner une période');
      return;
    }

    if (dateDebut && dateFin && dateDebut > dateFin) {
      Alert.alert('Erreur', 'La date de début doit être antérieure à la date de fin');
      return;
    }

    setGenerating(true);
    try {
      // Préparer les filtres
      const filters: any = {
        type,
        format,
        includeStats,
        includeGraphs,
        includeDetails,
      };

      if (dateDebut) filters.dateDebut = dateDebut.toISOString();
      if (dateFin) filters.dateFin = dateFin.toISOString();
      if (controleurId) filters.controleurId = parseInt(controleurId);
      if (siteId) filters.siteId = parseInt(siteId);

      // Si on a des présences pré-sélectionnées
      if (presencesData.length > 0) {
        filters.presencesIds = presencesData.map(p => p.id);
      }

      // Générer le rapport
      const rapport = await superviseurService.generateRapport(type, format, filters);
      
      // Télécharger et partager
      const fileName = `rapport_${type}_${Date.now()}.${format}`;
      const result = await superviseurService.downloadRapport(rapport.url, fileName);
      
      Alert.alert(
        'Succès',
        'Rapport généré avec succès',
        [{ text: 'OK' }]
      );

      // Rafraîchir la liste des rapports récents
      loadRapportsRecents();
    } catch (error) {
      console.error('Erreur génération rapport:', error);
      Alert.alert('Erreur', 'Impossible de générer le rapport');
    } finally {
      setGenerating(false);
    }
  };

  const handleShareRapport = async (rapport: any) => {
    try {
      const result = await superviseurService.downloadRapport(rapport.url, rapport.nom);
      
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(result.uri);
      } else {
        Alert.alert('Info', 'Le partage n\'est pas disponible sur cet appareil');
      }
    } catch (error) {
      console.error('Erreur partage:', error);
      Alert.alert('Erreur', 'Impossible de partager le rapport');
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'journalier': return 'calendar-today';
      case 'hebdomadaire': return 'calendar-week';
      case 'mensuel': return 'calendar-month';
      case 'personnalise': return 'calendar-range';
      default: return 'file-document';
    }
  };

  const getFormatIcon = (format: string) => {
    switch (format) {
      case 'pdf': return 'file-pdf-box';
      case 'excel': return 'microsoft-excel';
      case 'csv': return 'file-delimited';
      default: return 'file';
    }
  };

  const getFormatColor = (format: string) => {
    switch (format) {
      case 'pdf': return '#e74c3c';
      case 'excel': return '#27ae60';
      case 'csv': return '#3498db';
      default: return '#95a5a6';
    }
  };

  return (
    <ScrollView style={styles.container}>
      {/* En-tête */}
      <View style={styles.header}>
        <Text style={styles.title}>Rapports</Text>
        <Text style={styles.subtitle}>Générez et exportez vos rapports</Text>
      </View>

      {/* Type de rapport */}
      <Card style={styles.card}>
        <Card.Title title="Type de rapport" />
        <Card.Content>
          <RadioButton.Group onValueChange={value => setType(value as RapportType)} value={type}>
            <RadioButton.Item label="Journalier" value="journalier" />
            <RadioButton.Item label="Hebdomadaire" value="hebdomadaire" />
            <RadioButton.Item label="Mensuel" value="mensuel" />
            <RadioButton.Item label="Personnalisé" value="personnalise" />
          </RadioButton.Group>

          {type === 'personnalise' && (
            <View style={styles.dateRange}>
              <TouchableOpacity onPress={() => setShowDateDebutPicker(true)}>
                <View pointerEvents="none">
                  <TextInput
                    label="Date début"
                    value={dateDebut ? dateDebut.toLocaleDateString() : ''}
                    mode="outlined"
                    style={styles.dateInput}
                    editable={false}
                    right={<TextInput.Icon icon="calendar" />}
                  />
                </View>
              </TouchableOpacity>

              <TouchableOpacity onPress={() => setShowDateFinPicker(true)}>
                <View pointerEvents="none">
                  <TextInput
                    label="Date fin"
                    value={dateFin ? dateFin.toLocaleDateString() : ''}
                    mode="outlined"
                    style={styles.dateInput}
                    editable={false}
                    right={<TextInput.Icon icon="calendar" />}
                  />
                </View>
              </TouchableOpacity>

              {showDateDebutPicker && (
                <DateTimePicker
                  value={dateDebut || new Date()}
                  mode="date"
                  display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                  onChange={(event, date) => {
                    setShowDateDebutPicker(false);
                    if (date) setDateDebut(date);
                  }}
                />
              )}

              {showDateFinPicker && (
                <DateTimePicker
                  value={dateFin || new Date()}
                  mode="date"
                  display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                  onChange={(event, date) => {
                    setShowDateFinPicker(false);
                    if (date) setDateFin(date);
                  }}
                />
              )}
            </View>
          )}
        </Card.Content>
      </Card>

      {/* Format d'export */}
      <Card style={styles.card}>
        <Card.Title title="Format d'export" />
        <Card.Content>
          <View style={styles.formatContainer}>
            <TouchableOpacity
              style={[styles.formatOption, format === 'pdf' && styles.formatSelected]}
              onPress={() => setFormat('pdf')}
            >
              <MaterialCommunityIcons 
                name="file-pdf-box" 
                size={40} 
                color={format === 'pdf' ? 'white' : '#e74c3c'} 
              />
              <Text style={[styles.formatText, format === 'pdf' && styles.formatTextSelected]}>
                PDF
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.formatOption, format === 'excel' && styles.formatSelected]}
              onPress={() => setFormat('excel')}
            >
              <MaterialCommunityIcons 
                name="microsoft-excel" 
                size={40} 
                color={format === 'excel' ? 'white' : '#27ae60'} 
              />
              <Text style={[styles.formatText, format === 'excel' && styles.formatTextSelected]}>
                Excel
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.formatOption, format === 'csv' && styles.formatSelected]}
              onPress={() => setFormat('csv')}
            >
              <MaterialCommunityIcons 
                name="file-delimited" 
                size={40} 
                color={format === 'csv' ? 'white' : '#3498db'} 
              />
              <Text style={[styles.formatText, format === 'csv' && styles.formatTextSelected]}>
                CSV
              </Text>
            </TouchableOpacity>
          </View>
        </Card.Content>
      </Card>

      {/* Filtres optionnels */}
      <Card style={styles.card}>
        <Card.Title title="Filtres (optionnel)" />
        <Card.Content>
          <TextInput
            label="ID Contrôleur"
            value={controleurId}
            onChangeText={setControleurId}
            mode="outlined"
            keyboardType="numeric"
            style={styles.input}
          />
          <HelperText type="info" visible={true}>
            Laissez vide pour tous les contrôleurs
          </HelperText>

          <TextInput
            label="ID Site"
            value={siteId}
            onChangeText={setSiteId}
            mode="outlined"
            keyboardType="numeric"
            style={styles.input}
          />
          <HelperText type="info" visible={true}>
            Laissez vide pour tous les sites
          </HelperText>
        </Card.Content>
      </Card>

      {/* Options du rapport */}
      <Card style={styles.card}>
        <Card.Title title="Options" />
        <Card.Content>
          <View style={styles.checkboxContainer}>
            <TouchableOpacity
              style={styles.checkbox}
              onPress={() => setIncludeStats(!includeStats)}
            >
              <MaterialCommunityIcons 
                name={includeStats ? 'checkbox-marked' : 'checkbox-blank-outline'} 
                size={24} 
                color={includeStats ? '#27ae60' : '#666'} 
              />
              <Text style={styles.checkboxLabel}>Inclure les statistiques</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.checkbox}
              onPress={() => setIncludeGraphs(!includeGraphs)}
            >
              <MaterialCommunityIcons 
                name={includeGraphs ? 'checkbox-marked' : 'checkbox-blank-outline'} 
                size={24} 
                color={includeGraphs ? '#27ae60' : '#666'} 
              />
              <Text style={styles.checkboxLabel}>Inclure les graphiques</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.checkbox}
              onPress={() => setIncludeDetails(!includeDetails)}
            >
              <MaterialCommunityIcons 
                name={includeDetails ? 'checkbox-marked' : 'checkbox-blank-outline'} 
                size={24} 
                color={includeDetails ? '#27ae60' : '#666'} 
              />
              <Text style={styles.checkboxLabel}>Inclure le détail des présences</Text>
            </TouchableOpacity>
          </View>
        </Card.Content>
      </Card>

      {/* Bouton de génération */}
      <Button
        mode="contained"
        onPress={handleGenerateRapport}
        loading={generating}
        disabled={generating}
        style={styles.generateButton}
        icon="file-document"
      >
        {generating ? 'Génération en cours...' : 'Générer le rapport'}
      </Button>

      {/* Rapports récents */}
      {rapportsRecents.length > 0 && (
        <Card style={styles.card}>
          <Card.Title title="Rapports récents" />
          <Card.Content>
            {rapportsRecents.map((rapport, index) => (
              <View key={rapport.id}>
                <View style={styles.rapportItem}>
                  <View style={styles.rapportInfo}>
                    <View style={styles.rapportIcon}>
                      <MaterialCommunityIcons 
                        name={getTypeIcon(rapport.type)} 
                        size={24} 
                        color="#2c3e50" 
                      />
                    </View>
                    <View style={styles.rapportDetails}>
                      <Text style={styles.rapportNom}>{rapport.nom}</Text>
                      <Text style={styles.rapportMeta}>
                        {new Date(rapport.date).toLocaleDateString()} • {rapport.taille}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.rapportActions}>
                    <Chip
                      icon={getFormatIcon(rapport.format)}
                      style={[styles.formatChip, { backgroundColor: getFormatColor(rapport.format) }]}
                      textStyle={{ color: 'white' }}
                    >
                      {rapport.format.toUpperCase()}
                    </Chip>
                    <IconButton
                      icon="share"
                      size={20}
                      onPress={() => handleShareRapport(rapport)}
                    />
                    <IconButton
                      icon="download"
                      size={20}
                      onPress={() => handleShareRapport(rapport)}
                    />
                  </View>
                </View>
                {index < rapportsRecents.length - 1 && <Divider style={styles.divider} />}
              </View>
            ))}
          </Card.Content>
        </Card>
      )}

      {/* Information supplémentaire */}
      <Card style={styles.infoCard}>
        <Card.Content>
          <View style={styles.infoRow}>
            <MaterialCommunityIcons name="information" size={20} color="#3498db" />
            <Text style={styles.infoText}>
              Les rapports sont générés et disponibles pendant 24h
            </Text>
          </View>
        </Card.Content>
      </Card>

      <View style={styles.bottomPadding} />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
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
  dateRange: {
    marginTop: 16,
  },
  dateInput: {
    marginBottom: 12,
    backgroundColor: 'white',
  },
  formatContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginVertical: 8,
  },
  formatOption: {
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#e0e0e0',
    minWidth: 100,
  },
  formatSelected: {
    backgroundColor: '#2c3e50',
    borderColor: '#2c3e50',
  },
  formatText: {
    marginTop: 8,
    fontSize: 14,
    fontWeight: '600',
  },
  formatTextSelected: {
    color: 'white',
  },
  input: {
    marginBottom: 8,
    backgroundColor: 'white',
  },
  checkboxContainer: {
    marginTop: 8,
  },
  checkbox: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 8,
  },
  checkboxLabel: {
    marginLeft: 12,
    fontSize: 16,
  },
  generateButton: {
    margin: 16,
    backgroundColor: '#27ae60',
    paddingVertical: 8,
  },
  rapportItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
  },
  rapportInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  rapportIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#f0f0f0',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  rapportDetails: {
    flex: 1,
  },
  rapportNom: {
    fontSize: 15,
    fontWeight: '500',
  },
  rapportMeta: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  rapportActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  formatChip: {
    height: 30,
    marginRight: 8,
  },
  divider: {
    marginVertical: 4,
  },
  infoCard: {
    margin: 16,
    marginTop: 8,
    marginBottom: 8,
    backgroundColor: '#e8f4fd',
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  infoText: {
    marginLeft: 12,
    fontSize: 14,
    color: '#2c3e50',
    flex: 1,
  },
  bottomPadding: {
    height: 32,
  },
});