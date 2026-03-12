// mobile/src/services/api.ts
import axios from 'axios';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const getBaseUrl = () => {
  if (Platform.OS === 'android') {
    // Android emulator - utiliser l'IP de votre machine avec le port Nginx
    return ' https://1193-129-0-76-244.ngrok-free.app/api';
  } else if (Platform.OS === 'ios') {
    // iOS simulator
    return 'http://localhost:80/api';
  }
  // Appareil physique
  return 'http://10.51.192.186:80/api';
};

console.log('🌍 URL de l\'API:', getBaseUrl());

const api = axios.create({
  baseURL: getBaseUrl(),
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Intercepteur pour ajouter le token
api.interceptors.request.use(
  async (config) => {
    const token = await SecureStore.getItemAsync('authToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    console.log('📤 Requête:', config.method?.toUpperCase(), config.url);
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Intercepteur pour gérer les erreurs
api.interceptors.response.use(
  (response) => {
    console.log('📥 Réponse:', response.status);
    return response;
  },
  async (error) => {
    console.error('❌ Erreur API:', error.message);
    if (error.response) {
      console.error('Status:', error.response.status);
      console.error('Data:', error.response.data);
      
      // Si token expiré (401), déconnexion
      if (error.response.status === 401) {
        await SecureStore.deleteItemAsync('authToken');
        // Vous pouvez aussi dispatcher une action de logout
      }
    } else if (error.request) {
      console.error('Aucune réponse reçue');
    }
    return Promise.reject(error);
  }
);

export default api;