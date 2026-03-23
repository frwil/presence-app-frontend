// mobile/src/services/api.ts
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { offlineAuth } from './OfflineAuthService';
import NetInfo from '@react-native-community/netinfo';

const api = axios.create({
  baseURL: 'http://your-server.com/api',
  timeout: 30000,
});

let isRefreshing = false;
let failedQueue: any[] = [];

const processQueue = (error: any, token: string | null = null) => {
  failedQueue.forEach(prom => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

// Intercepteur pour ajouter le token
api.interceptors.request.use(async (config) => {
  const token = await AsyncStorage.getItem('@auth_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Intercepteur pour gérer les erreurs
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      
      try {
        const refreshToken = await AsyncStorage.getItem('@refresh_token');
        if (refreshToken) {
          const response = await axios.post('/api/token/refresh', { refresh_token: refreshToken });
          const { token } = response.data;
          await AsyncStorage.setItem('@auth_token', token);
          originalRequest.headers.Authorization = `Bearer ${token}`;
          return api(originalRequest);
        }
      } catch (refreshError) {
        // Échec du refresh, déconnexion
        await AsyncStorage.multiRemove(['@auth_token', '@refresh_token']);
        return Promise.reject(refreshError);
      }
    }
    
    // Si hors ligne, ne pas propager l'erreur
    const netInfo = await NetInfo.fetch();
    if (!netInfo.isConnected) {
      console.log('📡 Hors ligne, requête mise en attente');
      return new Promise((resolve, reject) => {
        failedQueue.push({ resolve, reject });
      });
    }
    
    return Promise.reject(error);
  }
);

export default api;