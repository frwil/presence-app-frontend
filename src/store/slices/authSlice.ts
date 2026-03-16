// store/slices/authSlice.ts
import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';
import api from '../../services/api';
import { User } from '../../types/user';

interface AuthState {
  user: User | null;
  token: string | null;
  refreshToken: string | null;
  isLoading: boolean;
  error: string | null;
  isBiometricEnabled: boolean;
}

const initialState: AuthState = {
  user: null,
  token: null,
  refreshToken: null,
  isLoading: false,
  error: null,
  isBiometricEnabled: false,
};

// ✅ Interface pour la réponse de login
interface LoginResponse {
  token: string;
  refreshToken?: string;
  user: User;
}

export const login = createAsyncThunk<LoginResponse, { email: string; password: string }>(
  'auth/login',
  async ({ email, password }) => {
    console.log('🔑 Tentative de login pour:', email);
    try {
      const response = await api.post('/login', { username: email, password });
      const { token, refreshToken, user } = response.data;
      console.log('✅ Login réussi, token reçu:', token.substring(0, 20) + '...');
      
      // Stocker le token de façon sécurisée
      await SecureStore.setItemAsync('authToken', token);
      if (refreshToken) {
        await SecureStore.setItemAsync('refreshToken', refreshToken);
      }
      await AsyncStorage.setItem('user', JSON.stringify(user));
      
      console.log('💾 Token stocké dans SecureStore');
      
      return { token, refreshToken, user };
    } catch (error: any) {
      console.error('❌ Erreur login:', error.response?.data || error.message);
      throw error;
    }
  }
);

export const loginWithBiometric = createAsyncThunk<LoginResponse>(
  'auth/loginWithBiometric',
  async () => {
    console.log('🔑 Tentative de login biométrique');
    try {
      const token = await SecureStore.getItemAsync('authToken');
      if (!token) throw new Error('Aucun token trouvé');
      console.log('✅ Token trouvé dans SecureStore');
      
      const response = await api.get('/me', {
        headers: { Authorization: `Bearer ${token}` }
      });
      console.log('✅ Token valide, utilisateur:', response.data.email);
      
      // Récupérer le refresh token s'il existe
      const refreshToken = await SecureStore.getItemAsync('refreshToken');
      
      return { token, refreshToken: refreshToken || undefined, user: response.data };
    } catch (error: any) {
      console.error('❌ Erreur login biométrique:', error.message);
      throw error;
    }
  }
);

export const logout = createAsyncThunk('auth/logout', async () => {
  console.log('🚪 Déconnexion');
  await SecureStore.deleteItemAsync('authToken');
  await SecureStore.deleteItemAsync('refreshToken');
  await AsyncStorage.removeItem('user');
  console.log('✅ Tokens et utilisateur supprimés');
});

export const refreshToken = createAsyncThunk(
  'auth/refreshToken',
  async (_, { getState, rejectWithValue }) => {
    try {
      const state = getState() as { auth: AuthState };
      const refreshToken = state.auth.refreshToken;
      
      if (!refreshToken) {
        throw new Error('Pas de refresh token');
      }
      
      const response = await api.post('/token/refresh', { refresh_token: refreshToken });
      const { token } = response.data;
      
      await SecureStore.setItemAsync('authToken', token);
      
      return { token };
    } catch (error: any) {
      console.error('❌ Erreur refresh token:', error.message);
      return rejectWithValue(error.message);
    }
  }
);

// ✅ Action pour mettre à jour l'utilisateur localement
const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setBiometricEnabled: (state, action: PayloadAction<boolean>) => {
      state.isBiometricEnabled = action.payload;
    },
    clearError: (state) => {
      state.error = null;
    },
    // ✅ Nouvelle action pour mettre à jour l'utilisateur
    updateUser: (state, action: PayloadAction<User>) => {
      state.user = action.payload;
      // Mettre à jour aussi dans AsyncStorage
      AsyncStorage.setItem('user', JSON.stringify(action.payload));
    },
  },
  extraReducers: (builder) => {
    builder
      // Login
      .addCase(login.pending, (state) => {
        console.log('⏳ Login en cours...');
        state.isLoading = true;
        state.error = null;
      })
      .addCase(login.fulfilled, (state, action) => {
        console.log('✅ Login fulfilled - Mise à jour du state');
        console.log('👤 Utilisateur:', action.payload.user?.email);
        state.isLoading = false;
        state.user = action.payload.user;
        state.token = action.payload.token;
        state.refreshToken = action.payload.refreshToken || null;
      })
      .addCase(login.rejected, (state, action) => {
        console.log('❌ Login rejected:', action.error);
        state.isLoading = false;
        state.error = action.error.message || 'Erreur de connexion';
      })
      
      // Biometric Login
      .addCase(loginWithBiometric.pending, (state) => {
        console.log('⏳ Login biométrique en cours...');
        state.isLoading = true;
        state.error = null;
      })
      .addCase(loginWithBiometric.fulfilled, (state, action) => {
        console.log('✅ Login biométrique réussi');
        state.isLoading = false;
        state.user = action.payload.user;
        state.token = action.payload.token;
        state.refreshToken = action.payload.refreshToken || null;
      })
      .addCase(loginWithBiometric.rejected, (state, action) => {
        console.log('❌ Login biométrique échoué');
        state.isLoading = false;
        state.error = action.error.message || 'Erreur d\'authentification biométrique';
      })
      
      // Logout
      .addCase(logout.fulfilled, (state) => {
        console.log('✅ Logout effectué');
        state.user = null;
        state.token = null;
        state.refreshToken = null;
      })
      
      // Refresh Token
      .addCase(refreshToken.fulfilled, (state, action) => {
        state.token = action.payload.token;
      })
      .addCase(refreshToken.rejected, (state) => {
        // En cas d'échec du refresh, déconnecter l'utilisateur
        state.user = null;
        state.token = null;
        state.refreshToken = null;
      });
  },
});

export const { setBiometricEnabled, clearError, updateUser } = authSlice.actions; // ✅ Exporter updateUser
export default authSlice.reducer;