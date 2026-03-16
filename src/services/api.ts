// mobile/src/services/api.ts
import axios from 'axios';
import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';

let BASE_URL = '';

// ✅ Variable pour stocker le store (sera injecté)
let store: any = null;

// ✅ Fonction pour injecter le store après sa création
export const injectStore = (_store: any) => {
  store = _store;
  console.log('✅ Store injecté dans api.ts');
};

export const testApiConnection = async (url: string): Promise<boolean> => {
  try {
    const response = await fetch(`${url}/api/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'test', password: 'test' }),
    });
    return true;
  } catch (error) {
    console.error('❌ Test connexion échoué:', error);
    return false;
  }
};

export const setBaseUrl = (url: string) => {
  BASE_URL = url;
  console.log('✅ URL de base configurée:', BASE_URL);
};

const api = axios.create({
  headers: {
    'Content-Type': 'application/ld+json',
    'Accept': 'application/ld+json',
  },
  timeout: 10000,
});

api.interceptors.request.use(
  async (config) => {
    const storedUrl = await AsyncStorage.getItem('serverUrl');
    if (storedUrl) {
      BASE_URL = storedUrl;
    }
    
    config.baseURL = BASE_URL;
    
    // ✅ Récupérer le token depuis le store injecté (s'il existe)
    let token = null;
    
    if (store) {
      try {
        const state = store.getState();
        token = state.auth?.token;
        console.log(`🔑 Token récupéré depuis le store`);
      } catch (error) {
        console.error('❌ Erreur accès store:', error);
      }
    }
    
    // ✅ Fallback sur SecureStore si pas de token dans le store
    if (!token) {
      token = await SecureStore.getItemAsync('authToken');
      if (token) {
        console.log(`🔑 Token récupéré depuis SecureStore`);
      }
    }
    
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
      console.log(`🔑 Token ajouté pour ${config.url}`);
    } else {
      console.warn(`⚠️ Pas de token pour ${config.url}`);
    }
    
    console.log(`📤 ${config.method?.toUpperCase()} ${config.baseURL}${config.url}`);
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => {
    console.log(`📥 ${response.status} ${response.config.url}`);
    return response;
  },
  async (error) => {
    if (error.response) {
      console.error(`❌ Erreur ${error.response.status}:`, error.response.data);
      
      if (error.response.status === 401) {
        // Token expiré - tentative de refresh
        try {
          // ✅ Récupérer le refresh token
          let refreshToken = null;
          
          if (store) {
            try {
              const state = store.getState();
              refreshToken = state.auth?.refreshToken;
            } catch (error) {
              console.error('❌ Erreur accès store:', error);
            }
          }
          
          if (!refreshToken) {
            refreshToken = await SecureStore.getItemAsync('refreshToken');
          }
          
          if (refreshToken) {
            console.log('🔄 Tentative de rafraîchissement du token...');
            const response = await axios.post(`${BASE_URL}/api/token/refresh`, {
              refresh_token: refreshToken
            });
            
            if (response.data.token) {
              // Mettre à jour le token
              await SecureStore.setItemAsync('authToken', response.data.token);
              console.log('✅ Token rafraîchi avec succès');
              
              // Réessayer la requête originale
              error.config.headers.Authorization = `Bearer ${response.data.token}`;
              return api(error.config);
            }
          }
        } catch (refreshError) {
          console.error('❌ Erreur rafraîchissement token:', refreshError);
        }
        
        // Si tout échoue, déconnexion
        console.log('🚪 Déconnexion automatique');
        await SecureStore.deleteItemAsync('authToken');
        await SecureStore.deleteItemAsync('refreshToken');
        await AsyncStorage.removeItem('user');
      }
    } else if (error.request) {
      console.error('❌ Pas de réponse du serveur:', error.request);
    } else {
      console.error('❌ Erreur:', error.message);
    }
    return Promise.reject(error);
  }
);

export default api;