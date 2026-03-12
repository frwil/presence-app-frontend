// store/slices/authSlice.ts
import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import * as SecureStore from 'expo-secure-store';
import api from '../../services/api';

interface AuthState {
  user: any | null;
  token: string | null;
  isLoading: boolean;
  error: string | null;
  isBiometricEnabled: boolean;
}

const initialState: AuthState = {
  user: null,
  token: null,
  isLoading: false,
  error: null,
  isBiometricEnabled: false,
};

export const login = createAsyncThunk(
  'auth/login',
  async ({ email, password }: { email: string; password: string }) => {
    console.log('🔑 Tentative de login pour:', email);
    try {
      const response = await api.post('/login', { username: email, password });
      const { token, user } = response.data;
      console.log('✅ Login réussi, token reçu:', token.substring(0, 20) + '...');
      
      // Stocker le token de façon sécurisée
      await SecureStore.setItemAsync('authToken', token);
      console.log('💾 Token stocké dans SecureStore');
      
      // Vérification immédiate
      const storedToken = await SecureStore.getItemAsync('authToken');
      console.log('🔍 Vérification stockage:', storedToken ? '✅ OK' : '❌ ÉCHEC');
      
      return { token, user };
    } catch (error: any) {
      console.error('❌ Erreur login:', error.response?.data || error.message);
      throw error;
    }
  }
);

export const loginWithBiometric = createAsyncThunk(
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
      
      return { token, user: response.data };
    } catch (error: any) {
      console.error('❌ Erreur login biométrique:', error.message);
      throw error;
    }
  }
);

export const logout = createAsyncThunk('auth/logout', async () => {
  console.log('🚪 Déconnexion');
  await SecureStore.deleteItemAsync('authToken');
  console.log('✅ Token supprimé');
});

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setBiometricEnabled: (state, action) => {
      state.isBiometricEnabled = action.payload;
    },
    clearError: (state) => {
      state.error = null;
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
      });
  },
});

export const { setBiometricEnabled, clearError } = authSlice.actions;
export default authSlice.reducer;