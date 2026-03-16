// mobile/src/utils/tokenUtils.ts
import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const getToken = async (): Promise<string | null> => {
  try {
    // Essayer SecureStore d'abord
    let token = await SecureStore.getItemAsync('authToken');
    
    // Fallback sur AsyncStorage
    if (!token) {
      token = await AsyncStorage.getItem('access_token');
    }
    
    return token;
  } catch (error) {
    console.error('❌ Erreur récupération token:', error);
    return null;
  }
};

export const getRefreshToken = async (): Promise<string | null> => {
  try {
    return await SecureStore.getItemAsync('refreshToken');
  } catch (error) {
    console.error('❌ Erreur récupération refresh token:', error);
    return null;
  }
};