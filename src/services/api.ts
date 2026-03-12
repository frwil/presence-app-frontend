// services/api.ts
import axios from 'axios';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const getBaseUrl = () => {
  return 'https://66b2-129-0-60-51.ngrok-free.app/api';
};

console.log('🌍 URL de l\'API:', getBaseUrl());

const api = axios.create({
  baseURL: getBaseUrl(),
  timeout: 30000,
  headers: {
    // Headers par défaut pour GET, POST, PUT
    'Content-Type': 'application/ld+json',
    'Accept': 'application/ld+json',
  },
});

// Intercepteur pour ajouter le token JWT et ajuster les headers selon la méthode
api.interceptors.request.use(
  async (config) => {
    try {
      const token = await SecureStore.getItemAsync('authToken');
      
      // ⚠️ Adapter le Content-Type selon la méthode HTTP
      if (config.method?.toUpperCase() === 'PATCH') {
        // Pour PATCH, API Platform attend merge-patch+json
        config.headers['Content-Type'] = 'application/merge-patch+json';
      } else {
        // Pour les autres méthodes, garder ld+json
        config.headers['Content-Type'] = 'application/ld+json';
      }
      
      // L'Accept peut rester ld+json pour toutes les méthodes
      config.headers['Accept'] = 'application/ld+json';
      
      const baseURL = config.baseURL || getBaseUrl();
      const url = config.url || '';
      const fullUrl = baseURL + url;
      
      console.log('📤 Requête:', {
        method: config.method?.toUpperCase(),
        url: url,
        fullUrl: fullUrl,
        contentType: config.headers['Content-Type'],
        hasToken: !!token
      });
      
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
        console.log('🔑 Token ajouté (début):', token.substring(0, 20) + '...');
      }
      
      return config;
    } catch (error) {
      console.error('❌ Erreur lecture token:', error);
      return config;
    }
  },
  (error) => {
    console.error('❌ Erreur intercepteur requête:', error);
    return Promise.reject(error);
  }
);

// Intercepteur pour gérer les erreurs
api.interceptors.response.use(
  (response) => {
    console.log('📥 Réponse:', response.status, response.config.url);
    return response;
  },
  async (error) => {
    if (error.response) {
      console.error('❌ Erreur réponse:', {
        status: error.response.status,
        url: error.config?.url,
        method: error.config?.method?.toUpperCase(),
        data: error.response.data
      });
      
      if (error.response.status === 415) {
        console.error('⚠️ Content-Type incorrect pour la méthode', error.config?.method?.toUpperCase());
        console.error('👉 Attendu pour PATCH: application/merge-patch+json');
        console.error('👉 Attendu pour autres: application/ld+json');
      }
      
      if (error.response.status === 401) {
        console.error('🔒 Token invalide ou expiré');
        await SecureStore.deleteItemAsync('authToken');
      }
    } else if (error.request) {
      console.error('❌ Aucune réponse reçue pour:', error.config?.url);
    } else {
      console.error('❌ Erreur configuration:', error.message);
    }
    
    return Promise.reject(error);
  }
);

export default api;