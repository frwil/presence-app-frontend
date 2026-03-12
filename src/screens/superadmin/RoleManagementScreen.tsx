// mobile/src/screens/superadmin/RoleManagementScreen.tsx
import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  Alert,
} from 'react-native';
import {
  Text,
  Card,
  Button,
  List,
  Switch,
  Divider,
  Dialog,
  Portal,
  TextInput,
  Chip,
} from 'react-native-paper';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { CustomHeader } from '../../components/CustomHeader';

interface Role {
  id: string;
  name: string;
  displayName: string;
  description: string;
  permissions: string[];
}

interface Permission {
  id: string;
  name: string;
  displayName: string;
  category: string;
}

export const RoleManagementScreen = ({ navigation }: any) => {
  const [roles, setRoles] = useState<Role[]>([
    {
      id: '1',
      name: 'ROLE_SUPERADMIN',
      displayName: 'Super Admin',
      description: 'Accès complet à toutes les fonctionnalités',
      permissions: ['all'],
    },
    {
      id: '2',
      name: 'ROLE_ADMIN',
      displayName: 'Admin',
      description: 'Gestion des utilisateurs et configuration',
      permissions: ['users', 'roles', 'sites'],
    },
    {
      id: '3',
      name: 'ROLE_SUPERVISEUR',
      displayName: 'Superviseur',
      description: 'Supervision et rapports',
      permissions: ['view_presences', 'view_reports'],
    },
    {
      id: '4',
      name: 'ROLE_CONTROLEUR',
      displayName: 'Contrôleur',
      description: 'Validation des présences sur site',
      permissions: ['validate_presence', 'scan_qr'],
    },
    {
      id: '5',
      name: 'ROLE_AGENT',
      displayName: 'Agent',
      description: 'Validation de sa propre présence',
      permissions: ['self_validate'],
    },
  ]);

  const [selectedRole, setSelectedRole] = useState<Role | null>(null);
  const [dialogVisible, setDialogVisible] = useState(false);
  const [editingRole, setEditingRole] = useState<Partial<Role>>({});

  const permissions: Permission[] = [
    { id: '1', name: 'users', displayName: 'Gestion utilisateurs', category: 'Administration' },
    { id: '2', name: 'roles', displayName: 'Gestion rôles', category: 'Administration' },
    { id: '3', name: 'sites', displayName: 'Gestion sites', category: 'Administration' },
    { id: '4', name: 'view_presences', displayName: 'Voir présences', category: 'Présences' },
    { id: '5', name: 'validate_presence', displayName: 'Valider présence', category: 'Présences' },
    { id: '6', name: 'self_validate', displayName: 'Auto-validation', category: 'Présences' },
    { id: '7', name: 'view_reports', displayName: 'Voir rapports', category: 'Rapports' },
    { id: '8', name: 'export_data', displayName: 'Exporter données', category: 'Rapports' },
    { id: '9', name: 'scan_qr', displayName: 'Scanner QR', category: 'Mobile' },
    { id: '10', name: 'use_biometry', displayName: 'Utiliser biométrie', category: 'Mobile' },
  ];

  const handleEditRole = (role: Role) => {
    setSelectedRole(role);
    setEditingRole({ ...role });
    setDialogVisible(true);
  };

  const handleSaveRole = () => {
    if (!editingRole.displayName) {
      Alert.alert('Erreur', 'Le nom du rôle est requis');
      return;
    }

    if (selectedRole) {
      // Modification
      setRoles(roles.map(r => 
        r.id === selectedRole.id 
          ? { ...r, ...editingRole } as Role
          : r
      ));
    }

    setDialogVisible(false);
    Alert.alert('Succès', 'Rôle modifié avec succès');
  };

  const togglePermission = (permissionName: string) => {
    if (!editingRole.permissions) return;

    setEditingRole(prev => ({
      ...prev,
      permissions: prev.permissions?.includes(permissionName)
        ? prev.permissions.filter(p => p !== permissionName)
        : [...(prev.permissions || []), permissionName],
    }));
  };

  const groupedPermissions = permissions.reduce((acc, perm) => {
    if (!acc[perm.category]) {
      acc[perm.category] = [];
    }
    acc[perm.category].push(perm);
    return acc;
  }, {} as Record<string, Permission[]>);

  return (
    <View style={styles.container}>
      <CustomHeader navigation={navigation} title="Gestion des utilisateurs" showBack />
      <View style={styles.header}>
        <Text style={styles.title}>Gestion des rôles</Text>
        <Text style={styles.subtitle}>Configurez les permissions par rôle</Text>
      </View>

      <ScrollView style={styles.list}>
        {roles.map((role) => (
          <Card key={role.id} style={styles.roleCard}>
            <Card.Content>
              <View style={styles.roleHeader}>
                <View>
                  <Text style={styles.roleName}>{role.displayName}</Text>
                  <Text style={styles.roleDescription}>{role.description}</Text>
                </View>
                <Button
                  mode="outlined"
                  onPress={() => handleEditRole(role)}
                  icon="pencil"
                >
                  Modifier
                </Button>
              </View>

              <Divider style={styles.divider} />

              <View style={styles.permissionsContainer}>
                <Text style={styles.permissionsTitle}>Permissions :</Text>
                <View style={styles.permissionsList}>
                  {role.permissions.includes('all') ? (
                    <Chip style={styles.permissionChip} icon="check">
                      Toutes les permissions
                    </Chip>
                  ) : (
                    permissions
                      .filter(p => role.permissions.includes(p.name))
                      .map(p => (
                        <Chip key={p.id} style={styles.permissionChip} icon="check">
                          {p.displayName}
                        </Chip>
                      ))
                  )}
                </View>
              </View>
            </Card.Content>
          </Card>
        ))}
      </ScrollView>

      <Portal>
        <Dialog
          visible={dialogVisible}
          onDismiss={() => setDialogVisible(false)}
          style={styles.dialog}
        >
          <Dialog.Title>Modifier {selectedRole?.displayName}</Dialog.Title>
          <Dialog.ScrollArea style={styles.dialogScroll}>
            <ScrollView>
              <TextInput
                label="Nom du rôle"
                value={editingRole.displayName}
                onChangeText={(text) => setEditingRole({ ...editingRole, displayName: text })}
                mode="outlined"
                style={styles.dialogInput}
              />

              <TextInput
                label="Description"
                value={editingRole.description}
                onChangeText={(text) => setEditingRole({ ...editingRole, description: text })}
                mode="outlined"
                style={styles.dialogInput}
                multiline
                numberOfLines={3}
              />

              <Text style={styles.permissionsSectionTitle}>Permissions</Text>

              {Object.entries(groupedPermissions).map(([category, perms]) => (
                <View key={category} style={styles.categoryContainer}>
                  <Text style={styles.categoryTitle}>{category}</Text>
                  {perms.map((perm) => (
                    <List.Item
                      key={perm.id}
                      title={perm.displayName}
                      left={props => (
                        <List.Icon
                          {...props}
                          icon={editingRole.permissions?.includes(perm.name) ? 'check-circle' : 'circle-outline'}
                          color={editingRole.permissions?.includes(perm.name) ? '#27ae60' : '#666'}
                        />
                      )}
                      onPress={() => togglePermission(perm.name)}
                    />
                  ))}
                </View>
              ))}
            </ScrollView>
          </Dialog.ScrollArea>
          <Dialog.Actions>
            <Button onPress={() => setDialogVisible(false)}>Annuler</Button>
            <Button onPress={handleSaveRole}>Enregistrer</Button>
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
  list: {
    flex: 1,
    padding: 16,
  },
  roleCard: {
    marginBottom: 16,
    borderRadius: 12,
    elevation: 2,
  },
  roleHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  roleName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2c3e50',
  },
  roleDescription: {
    fontSize: 14,
    color: '#666',
    marginTop: 4,
  },
  divider: {
    marginVertical: 12,
  },
  permissionsContainer: {
    marginTop: 4,
  },
  permissionsTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  permissionsList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  permissionChip: {
    marginRight: 8,
    marginBottom: 8,
    backgroundColor: '#27ae60',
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
  permissionsSectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginTop: 16,
    marginBottom: 8,
    marginHorizontal: 24,
  },
  categoryContainer: {
    marginBottom: 16,
  },
  categoryTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
    marginHorizontal: 24,
    color: '#2c3e50',
  },
});