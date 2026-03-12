// mobile/src/screens/superadmin/UserManagementScreen.tsx
import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  Alert,
  RefreshControl,
  Platform
} from 'react-native';
import {
  Text,
  Card,
  Button,
  ActivityIndicator,
  Searchbar,
  Chip,
  Avatar,
  FAB,
  Dialog,
  Portal,
  TextInput,
  Switch,
  List,
} from 'react-native-paper';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { userService, User, UserFormData } from '../../services/userService';
import { useSelector } from 'react-redux';
import { RootState } from '../../store';
import { CustomHeader } from '../../components/CustomHeader';

export const UserManagementScreen = ({ navigation }: any) => {
  const [users, setUsers] = useState<User[]>([]);
  const [filteredUsers, setFilteredUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [dialogVisible, setDialogVisible] = useState(false);
  const [dialogMode, setDialogMode] = useState<'create' | 'edit'>('create');
  const [formData, setFormData] = useState<UserFormData>({
    email: '',
    nom: '',
    prenom: '',
    telephone: '',
    password: '',
    roles: [],
    isActive: true,
  });

  const { user: currentUser } = useSelector((state: RootState) => state.auth);

  const availableRoles = [
    { value: 'ROLE_SUPERADMIN', label: 'Super Admin' },
    { value: 'ROLE_ADMIN', label: 'Admin' },
    { value: 'ROLE_SUPERVISEUR', label: 'Superviseur' },
    { value: 'ROLE_CONTROLEUR', label: 'Contrôleur' },
    { value: 'ROLE_AGENT', label: 'Agent' },
  ];

  // Fonctions utilitaires
  const getUserRoles = (user: User): string[] => {
    return user.roles || ['ROLE_AGENT'];
  };

  const getPrimaryRole = (user: User): string => {
    const roles = getUserRoles(user);
    return roles[0] || 'ROLE_AGENT';
  };

  const getRoleColor = (role: string) => {
    if (!role) return '#95a5a6';
    switch (role) {
      case 'ROLE_SUPERADMIN': return '#e74c3c';
      case 'ROLE_ADMIN': return '#f39c12';
      case 'ROLE_SUPERVISEUR': return '#3498db';
      case 'ROLE_CONTROLEUR': return '#2ecc71';
      case 'ROLE_AGENT': return '#95a5a6';
      default: return '#95a5a6';
    }
  };

  const getRoleLabel = (role: string) => {
    if (!role) return '';
    const found = availableRoles.find(r => r.value === role);
    return found ? found.label : role;
  };

  const getUserInitials = (user: User) => {
    if (!user || !user.prenom || !user.nom) return '??';
    return `${user.prenom[0] || ''}${user.nom[0] || ''}`;
  };

  useEffect(() => {
    loadUsers();
  }, []);

  useEffect(() => {
    filterUsers();
  }, [searchQuery, users]);

  const loadUsers = async () => {
    setLoading(true);
    try {
      let data: User[];
      
      console.log('📡 Chargement des utilisateurs...');
      
      if (currentUser?.roles?.includes('ROLE_SUPERADMIN')) {
        console.log('👑 Superadmin - getAll()');
        data = await userService.getAll();
      } else {
        console.log('👤 Autre rôle - getUsersByHierarchy()');
        data = await userService.getUsersByHierarchy(currentUser?.roles || []);
      }
      
      console.log('📦 Données reçues:', data?.length || 0, 'utilisateurs');
      
      if (!Array.isArray(data)) {
        console.error('❌ Les données ne sont pas un tableau:', data);
        throw new Error('Format de données incorrect');
      }
      
      // Exclure l'utilisateur courant
      const filteredData = data.filter(u => u.id !== currentUser?.id);
      console.log('✅ Utilisateurs chargés:', filteredData.length);
      setUsers(filteredData);
    } catch (error: any) {
      console.error('❌ Erreur détaillée:', {
        message: error.message,
        response: error.response?.data,
        status: error.response?.status
      });
      Alert.alert(
        'Erreur',
        error.response?.data?.message || error.message || 'Impossible de charger les utilisateurs'
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadUsers();
  };

  const filterUsers = () => {
    let filtered = [...users];
    
    if (searchQuery) {
      filtered = filtered.filter(u => 
        u.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        u.nom?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        u.prenom?.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }
    
    setFilteredUsers(filtered);
  };

  const canManageUser = (targetUser: User): boolean => {
    if (currentUser?.roles?.includes('ROLE_SUPERADMIN')) return true;
    
    const targetRoles = getUserRoles(targetUser);
    const targetLevel = Math.max(...targetRoles.map(r => 
      availableRoles.findIndex(ar => ar.value === r)
    ));
    
    const currentRoles = currentUser?.roles || [];
    const currentLevel = Math.max(...currentRoles.map((r:any) => 
      availableRoles.findIndex(ar => ar.value === r)
    ));
    
    return targetLevel < currentLevel;
  };

  const handleCreateUser = () => {
    setDialogMode('create');
    setFormData({
      email: '',
      nom: '',
      prenom: '',
      telephone: '',
      password: '',
      roles: [],
      isActive: true,
    });
    setDialogVisible(true);
  };

  const handleEditUser = (user: User) => {
    if (!canManageUser(user)) {
      Alert.alert('Accès refusé', 'Vous ne pouvez pas modifier cet utilisateur');
      return;
    }
    
    setDialogMode('edit');
    setFormData({
      email: user.email || '',
      nom: user.nom || '',
      prenom: user.prenom || '',
      telephone: user.telephone || '',
      password: '', // Le mot de passe reste vide en modification
      roles: user.roles || [],
      isActive: user.isActive ?? true,
    });
    setSelectedUser(user);
    setDialogVisible(true);
  };

  const handleDeleteUser = (user: User) => {
    if (!canManageUser(user)) {
      Alert.alert('Accès refusé', 'Vous ne pouvez pas supprimer cet utilisateur');
      return;
    }
    
    Alert.alert(
      'Confirmation',
      `Voulez-vous vraiment supprimer l'utilisateur ${user.prenom || ''} ${user.nom || ''} ?`,
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: async () => {
            try {
              await userService.delete(user.id);
              setUsers(users.filter(u => u.id !== user.id));
              Alert.alert('Succès', 'Utilisateur supprimé');
            } catch (error: any) {
              Alert.alert(
                'Erreur',
                error.response?.data?.message || 'Impossible de supprimer'
              );
            }
          },
        },
      ]
    );
  };

  const handleToggleRole = (role: string) => {
    setFormData(prev => ({
      ...prev,
      roles: prev.roles.includes(role)
        ? prev.roles.filter(r => r !== role)
        : [...prev.roles, role],
    }));
  };

  const handleRegeneratePin = async (user: User) => {
    Alert.alert(
      'Régénérer le PIN',
      `Voulez-vous vraiment régénérer le code PIN de ${user.prenom} ${user.nom} ?\n\nLe nouveau PIN sera généré automatiquement.`,
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Régénérer',
          onPress: async () => {
            try {
              setLoading(true); // Optionnel: afficher un indicateur de chargement
              const result = await userService.regeneratePin(user.id);
              
              // Mettre à jour l'utilisateur dans la liste
              setUsers(users.map(u => 
                u.id === user.id ? { ...u, pinCode: result.pinCode } : u
              ));
              
              Alert.alert(
                'Succès', 
                `Nouveau code PIN généré avec succès.\n\nPIN: ${result.pinCode}`,
                [{ text: 'OK' }]
              );
            } catch (error: any) {
              console.error('❌ Erreur régénération PIN:', error);
              Alert.alert(
                'Erreur',
                error.response?.data?.message || 'Impossible de régénérer le PIN'
              );
            } finally {
              setLoading(false);
            }
          },
        },
      ]
    );
  };

  const handleSaveUser = async () => {
    if (!formData.email || !formData.nom || !formData.prenom) {
      Alert.alert('Erreur', 'Veuillez remplir tous les champs obligatoires');
      return;
    }

    try {
      if (dialogMode === 'create') {
        // Création - POST avec mot de passe
        if (!formData.password) {
          Alert.alert('Erreur', 'Le mot de passe est requis');
          return;
        }
        
        const newUser = await userService.create(formData);
        setUsers([newUser, ...users]);
        Alert.alert('Succès', 'Utilisateur créé');
      } else if (selectedUser) {
        // Modification - PATCH sans mot de passe
        const { password, ...updateData } = formData;
        
        // Supprimer les champs qui n'ont pas changé
        const changedData: any = {};
        if (updateData.email !== selectedUser.email) changedData.email = updateData.email;
        if (updateData.nom !== selectedUser.nom) changedData.nom = updateData.nom;
        if (updateData.prenom !== selectedUser.prenom) changedData.prenom = updateData.prenom;
        if (updateData.telephone !== selectedUser.telephone) changedData.telephone = updateData.telephone;
        if (JSON.stringify(updateData.roles) !== JSON.stringify(selectedUser.roles)) changedData.roles = updateData.roles;
        if (updateData.isActive !== selectedUser.isActive) changedData.isActive = updateData.isActive;
        
        console.log('📝 Données modifiées:', changedData);
        
        if (Object.keys(changedData).length === 0) {
          Alert.alert('Info', 'Aucune modification détectée');
          setDialogVisible(false);
          return;
        }
        
        const updatedUser = await userService.update(selectedUser.id, changedData);
        setUsers(users.map(u => 
          u.id === selectedUser.id ? updatedUser : u
        ));
        Alert.alert('Succès', 'Utilisateur modifié');
      }
      setDialogVisible(false);
    } catch (error: any) {
      console.error('❌ Erreur sauvegarde:', error.response?.data);
      Alert.alert(
        'Erreur',
        error.response?.data?.detail || error.response?.data?.message || 'Une erreur est survenue'
      );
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
      <CustomHeader navigation={navigation} title="Gestion des utilisateurs" showBack />
      <View style={styles.header}>
        <Text style={styles.title}>Gestion des utilisateurs</Text>
        <Text style={styles.subtitle}>{filteredUsers.length} utilisateur(s)</Text>
      </View>

      <View style={styles.searchContainer}>
        <Searchbar
          placeholder="Rechercher un utilisateur..."
          onChangeText={setSearchQuery}
          value={searchQuery}
          style={styles.searchbar}
        />
      </View>

      <ScrollView
        style={styles.list}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {filteredUsers.map((user) => {
          const userRoles = getUserRoles(user);
          const primaryRole = getPrimaryRole(user);
          
          return (
            <Card key={user.id} style={styles.userCard}>
              <Card.Content>
                <View style={styles.userHeader}>
                  <Avatar.Text
                    size={50}
                    label={getUserInitials(user)}
                    style={{ backgroundColor: getRoleColor(primaryRole) }}
                  />
                  <View style={styles.userInfo}>
                    <Text style={styles.userName}>
                      {user.prenom || ''} {user.nom || ''}
                    </Text>
                    <Text style={styles.userEmail}>{user.email || ''}</Text>
                  </View>
                  <Chip
                    mode="outlined"
                    style={[
                      styles.statusChip,
                      { backgroundColor: user.isActive ? '#27ae60' : '#e74c3c' }
                    ]}
                    textStyle={{ color: 'white' }}
                  >
                    {user.isActive ? 'Actif' : 'Inactif'}
                  </Chip>
                </View>

                <View style={styles.userDetails}>
                  <View style={styles.detailRow}>
                    <MaterialCommunityIcons name="phone" size={16} color="#666" />
                    <Text style={styles.detailText}>{user.telephone || 'Non renseigné'}</Text>
                  </View>
                  <View style={styles.detailRow}>
                    <MaterialCommunityIcons name="calendar" size={16} color="#666" />
                    <Text style={styles.detailText}>
                      Créé le {user.createdAt ? new Date(user.createdAt).toLocaleDateString() : 'N/A'}
                    </Text>
                  </View>
                  {user.lastLogin && (
                    <View style={styles.detailRow}>
                      <MaterialCommunityIcons name="clock" size={16} color="#666" />
                      <Text style={styles.detailText}>
                        Dernière connexion: {new Date(user.lastLogin).toLocaleDateString()}
                      </Text>
                    </View>
                  )}
                  {user.roles.includes('ROLE_CONTROLEUR') && (
  <View style={styles.pinContainer}>
    <MaterialCommunityIcons name="lock" size={16} color="#666" />
    <Text style={styles.pinText}>
      PIN: {user.pinCode || 'Non défini'}
    </Text>
    {currentUser?.roles.includes('ROLE_SUPERADMIN') && (
      <Button
        mode="text"
        onPress={() => handleRegeneratePin(user)}
        compact
        style={styles.regeneratePinButton}
      >
        Régénérer
      </Button>
    )}
  </View>
)}
                </View>

                <View style={styles.rolesContainer}>
                  {userRoles.map((role) => (
                    <Chip
                      key={role}
                      style={[styles.roleChip, { backgroundColor: getRoleColor(role) }]}
                      textStyle={{ color: 'white', fontSize: 12 }}
                    >
                      {getRoleLabel(role)}
                    </Chip>
                  ))}
                </View>

                <View style={styles.userActions}>
                  <Button
                    mode="contained-tonal"
                    onPress={() => handleEditUser(user)}
                    style={styles.actionButton}
                    icon="pencil"
                  >
                    Modifier
                  </Button>
                  <Button
                    mode="contained-tonal"
                    onPress={() => handleDeleteUser(user)}
                    style={[styles.actionButton, styles.deleteButton]}
                    icon="delete"
                    textColor="#e74c3c"
                  >
                    Supprimer
                  </Button>
                </View>
              </Card.Content>
            </Card>
          );
        })}
      </ScrollView>

      <FAB
        icon="plus"
        style={styles.fab}
        onPress={handleCreateUser}
        color="white"
      />

      <Portal>
        <Dialog
          visible={dialogVisible}
          onDismiss={() => setDialogVisible(false)}
          style={styles.dialog}
        >
          <Dialog.Title>
            {dialogMode === 'create' ? 'Nouvel utilisateur' : 'Modifier utilisateur'}
          </Dialog.Title>
          <Dialog.ScrollArea style={styles.dialogScroll}>
            <ScrollView>
              <TextInput
                label="Email *"
                value={formData.email}
                onChangeText={(text) => setFormData({ ...formData, email: text })}
                mode="outlined"
                style={styles.dialogInput}
                keyboardType="email-address"
                autoCapitalize="none"
              />
              <TextInput
                label="Nom *"
                value={formData.nom}
                onChangeText={(text) => setFormData({ ...formData, nom: text })}
                mode="outlined"
                style={styles.dialogInput}
              />
              <TextInput
                label="Prénom *"
                value={formData.prenom}
                onChangeText={(text) => setFormData({ ...formData, prenom: text })}
                mode="outlined"
                style={styles.dialogInput}
              />
              <TextInput
                label="Téléphone"
                value={formData.telephone}
                onChangeText={(text) => setFormData({ ...formData, telephone: text })}
                mode="outlined"
                style={styles.dialogInput}
                keyboardType="phone-pad"
              />
              {dialogMode === 'create' && (
                <TextInput
                  label="Mot de passe *"
                  value={formData.password}
                  onChangeText={(text) => setFormData({ ...formData, password: text })}
                  mode="outlined"
                  style={styles.dialogInput}
                  secureTextEntry
                />
              )}

              <Text style={styles.rolesTitle}>Rôles</Text>
              {availableRoles.map((role) => (
                <List.Item
                  key={role.value}
                  title={role.label}
                  left={props => (
                    <List.Icon
                      {...props}
                      icon={formData.roles.includes(role.value) ? 'check-circle' : 'circle-outline'}
                      color={formData.roles.includes(role.value) ? getRoleColor(role.value) : '#666'}
                    />
                  )}
                  onPress={() => handleToggleRole(role.value)}
                />
              ))}

              <View style={styles.switchContainer}>
                <Text>Compte actif</Text>
                <Switch
                  value={formData.isActive}
                  onValueChange={(value) => setFormData({ ...formData, isActive: value })}
                  color="#2c3e50"
                />
              </View>
            </ScrollView>
          </Dialog.ScrollArea>
          <Dialog.Actions>
            <Button onPress={() => setDialogVisible(false)}>Annuler</Button>
            <Button onPress={handleSaveUser}>Enregistrer</Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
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
  },
  subtitle: {
    fontSize: 14,
    color: '#666',
    marginTop: 4,
  },
  searchContainer: {
    padding: 16,
    backgroundColor: 'white',
  },
  searchbar: {
    elevation: 2,
    borderRadius: 10,
  },
  list: {
    flex: 1,
    padding: 16,
  },
  userCard: {
    marginBottom: 16,
    borderRadius: 12,
    elevation: 2,
  },
  userHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  userInfo: {
    flex: 1,
    marginLeft: 12,
  },
  userName: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  userEmail: {
    fontSize: 14,
    color: '#666',
    marginTop: 2,
  },
  statusChip: {
    height: 30,
    borderRadius: 8,
  },
  userDetails: {
    marginBottom: 12,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  detailText: {
    marginLeft: 8,
    fontSize: 14,
    color: '#666',
  },
  // ✅ Nouveaux styles pour le PIN
  pinContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    padding: 8,
    backgroundColor: '#f0f0f0',
    borderRadius: 8,
  },
  pinText: {
    marginLeft: 8,
    fontSize: 14,
    color: '#2c3e50',
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    fontWeight: '600',
  },
  regeneratePinButton: {
    marginLeft: 'auto',
    height: 30,
  },
  rolesContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 12,
  },
  roleChip: {
    marginRight: 8,
    marginBottom: 4,
    height: 28,
  },
  userActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    borderTopWidth: 1,
    borderTopColor: '#eee',
    paddingTop: 12,
  },
  actionButton: {
    marginLeft: 8,
  },
  deleteButton: {
    borderColor: '#e74c3c',
  },
  fab: {
    position: 'absolute',
    right: 16,
    bottom: 16,
    backgroundColor: '#2c3e50',
  },
  dialog: {
    maxHeight: '80%',
  },
  dialogScroll: {
    paddingHorizontal: 0,
  },
  dialogInput: {
    marginBottom: 12,
    marginHorizontal: 24,
  },
  rolesTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginTop: 8,
    marginBottom: 8,
    marginHorizontal: 24,
  },
  switchContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginHorizontal: 24,
    marginVertical: 12,
  },
});