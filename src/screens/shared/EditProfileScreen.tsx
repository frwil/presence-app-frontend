// mobile/src/screens/shared/EditProfileScreen.tsx
import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Text
} from 'react-native';
import {
  TextInput,
  Button,
  ActivityIndicator,
  Card,
} from 'react-native-paper';
import { useAuth } from '../../hooks/useAuth';
import { userService } from '../../services/userService';

export const EditProfileScreen = ({ navigation }: any) => {
  const { user, updateUser } = useAuth();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    prenom: user?.prenom || '',
    nom: user?.nom || '',
    telephone: user?.telephone || '',
  });

  // ✅ Vérifier que l'utilisateur est connecté
  if (!user) {
    return (
      <View style={styles.container}>
        <Text>Utilisateur non connecté</Text>
      </View>
    );
  }

  const handleSave = async () => {
    setLoading(true);
    try {
      // ✅ Maintenant user.id est garanti d'exister
      const updatedUser = await userService.update(user.id, formData);
      const userForStore = {
        ...updatedUser,
        createdAt: updatedUser.createdAt ?? null,
        lastLogin: updatedUser.lastLogin ?? null,
      };
      updateUser(userForStore);
      Alert.alert('Succès', 'Profil mis à jour');
      navigation.goBack();
    } catch (error) {
      Alert.alert('Erreur', 'Impossible de mettre à jour le profil');
    } finally {
      setLoading(false);
    }
  };

  const hasChanges = () => {
    return (
      formData.prenom !== user.prenom ||
      formData.nom !== user.nom ||
      formData.telephone !== user.telephone
    );
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView contentContainerStyle={styles.content}>
        <Card style={styles.card}>
          <Card.Content>
            <TextInput
              label="Prénom"
              value={formData.prenom}
              onChangeText={(text) => setFormData({ ...formData, prenom: text })}
              mode="outlined"
              style={styles.input}
            />
            <TextInput
              label="Nom"
              value={formData.nom}
              onChangeText={(text) => setFormData({ ...formData, nom: text })}
              mode="outlined"
              style={styles.input}
            />
            <TextInput
              label="Téléphone"
              value={formData.telephone}
              onChangeText={(text) => setFormData({ ...formData, telephone: text })}
              mode="outlined"
              style={styles.input}
              keyboardType="phone-pad"
            />
          </Card.Content>
        </Card>

        <View style={styles.actions}>
          <Button
            mode="contained"
            onPress={handleSave}
            loading={loading}
            disabled={loading || !hasChanges()}
            style={styles.saveButton}
          >
            Enregistrer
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
    </KeyboardAvoidingView>
  );
};

// ✅ Styles (ajout du Text manquant)
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  content: {
    flexGrow: 1,
    padding: 16,
  },
  card: {
    borderRadius: 12,
    elevation: 2,
  },
  input: {
    marginBottom: 12,
    backgroundColor: 'white',
  },
  actions: {
    marginTop: 16,
  },
  saveButton: {
    backgroundColor: '#2c3e50',
    marginBottom: 8,
    color:'#ffffff'
  },
  cancelButton: {
    borderColor: '#e74c3c',
  },
});