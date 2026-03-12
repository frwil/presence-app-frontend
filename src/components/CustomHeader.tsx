// mobile/src/components/CustomHeader.tsx
import React from 'react';
import { StyleSheet, Alert } from 'react-native';
import { Appbar, Menu, Divider, Avatar } from 'react-native-paper';
import { useAuth } from '../hooks/useAuth';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

interface CustomHeaderProps {
  navigation: any;
  title: string;
  showBack?: boolean;
  showMenu?: boolean;
}

export const CustomHeader = ({ navigation, title, showBack = false, showMenu = true }: CustomHeaderProps) => {
  const { user, logout } = useAuth();
  const [menuVisible, setMenuVisible] = React.useState(false);

  const handleLogout = () => {
    setMenuVisible(false);
    Alert.alert(
      'Déconnexion',
      'Êtes-vous sûr de vouloir vous déconnecter ?',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Déconnexion',
          onPress: async () => {
            await logout();
          },
          style: 'destructive',
        },
      ]
    );
  };

  const navigateToProfile = () => {
    setMenuVisible(false);
    navigation.navigate('Profile');
  };

  const navigateToSettings = () => {
    setMenuVisible(false);
    navigation.navigate('Settings');
  };

  return (
    <Appbar.Header style={styles.header}>
      {showBack && <Appbar.BackAction onPress={() => navigation.goBack()} color="white" />}
      <Appbar.Content title={title} titleStyle={styles.title} />
      
      {showMenu && (
        <Menu
          visible={menuVisible}
          onDismiss={() => setMenuVisible(false)}
          anchor={
            <Appbar.Action
              icon="account-circle"
              color="white"
              size={28}
              onPress={() => setMenuVisible(true)}
            />
          }
        >
          <Menu.Item
            onPress={navigateToProfile}
            title="Mon profil"
            leadingIcon="account"
          />
          <Menu.Item
            onPress={navigateToSettings}
            title="Paramètres"
            leadingIcon="cog"
          />
          <Divider />
          <Menu.Item
            onPress={handleLogout}
            title="Déconnexion"
            leadingIcon="logout"
            titleStyle={{ color: '#e74c3c' }}
          />
        </Menu>
      )}
    </Appbar.Header>
  );
};

const styles = StyleSheet.create({
  header: {
    backgroundColor: '#2c3e50',
    elevation: 4,
  },
  title: {
    color: 'white',
    fontSize: 18,
    fontWeight: '600',
  },
});