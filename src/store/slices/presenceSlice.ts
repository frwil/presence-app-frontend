import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import api from '../../services/api';
import * as Location from 'expo-location';

interface Presence {
  id: string;
  siteId: string;
  agentId: string;
  controleurId?: string;
  dateDebut: string;
  dateFin?: string;
  statut: 'en_attente' | 'validee' | 'rejetee' | 'en_cours';
  geolocalisation: {
    latitude: number;
    longitude: number;
    accuracy: number;
  };
  signatureControleur?: string;
  signatureAgent?: string;
  photo?: string;
  biometricHash?: string;
  commentaire?: string;
  createdAt: string;
  updatedAt: string;
}

interface PresenceState {
  presences: Presence[];
  currentPresence: Presence | null;
  historique: Presence[];
  loading: boolean;
  error: string | null;
  syncStatus: 'idle' | 'syncing' | 'synced' | 'error';
}

const initialState: PresenceState = {
  presences: [],
  currentPresence: null,
  historique: [],
  loading: false,
  error: null,
  syncStatus: 'idle',
};

// Async thunks
export const fetchPresences = createAsyncThunk(
  'presences/fetchAll',
  async (_, { rejectWithValue }) => {
    try {
      const response = await api.get('/presences');
      return response.data;
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.message || 'Erreur de chargement');
    }
  }
);

export const fetchPresenceById = createAsyncThunk(
  'presences/fetchById',
  async (id: string, { rejectWithValue }) => {
    try {
      const response = await api.get(`/presences/${id}`);
      return response.data;
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.message || 'Présence non trouvée');
    }
  }
);

// Correction pour createPresence
export const createPresence = createAsyncThunk(
    'presences/create',
    async (presenceData: Partial<Presence>, { rejectWithValue }) => {
      try {
        const location = await Location.getCurrentPositionAsync({});
        
        const data = {
          ...presenceData,
          geolocalisation: {
            latitude: location.coords.latitude,
            longitude: location.coords.longitude,
            accuracy: location.coords.accuracy,
          },
          dateDebut: new Date().toISOString(),
          statut: 'en_attente',
        };
        
        const response = await api.post('/presences', data);
        return response.data;
      } catch (error: any) {
        return rejectWithValue(error.response?.data?.message || 'Erreur de création');
      }
    }
  );
  
  // Correction pour validatePresence
  export const validatePresence = createAsyncThunk(
    'presences/validate',
    async (data: { 
      presenceId: string;
      signatureAgent: string;
      biometricHash: string;
      geolocalisation: any;
      photo?: string;
    }, { rejectWithValue }) => {
      try {
        const response = await api.put(`/presences/${data.presenceId}`, {
          signatureAgent: data.signatureAgent,
          biometricHash: data.biometricHash,
          geolocalisation: data.geolocalisation,
          photo: data.photo,
          statut: 'validee',
          dateFin: new Date().toISOString(),
        });
        return response.data;
      } catch (error: any) {
        return rejectWithValue(error.response?.data?.message || 'Erreur de validation');
      }
    }
  );
  
  // Correction pour rejeterPresence
  export const rejeterPresence = createAsyncThunk(
    'presences/reject',
    async (data: { id: string; commentaire: string }, { rejectWithValue }) => {
      try {
        const response = await api.put(`/presences/${data.id}`, {
          statut: 'rejetee',
          commentaire: data.commentaire,
        });
        return response.data;
      } catch (error: any) {
        return rejectWithValue(error.response?.data?.message || 'Erreur de rejet');
      }
    }
  );

export const syncPresences = createAsyncThunk(
  'presences/sync',
  async (_, { getState, rejectWithValue }) => {
    try {
      const state = getState() as any;
      const offlinePresences = state.presences.presences.filter(
        (p: Presence) => p.id.startsWith('offline_')
      );
      
      const syncPromises = offlinePresences.map((presence: Presence) => 
        api.post('/presences/sync', presence)
      );
      
      await Promise.all(syncPromises);
      
      const response = await api.get('/presences');
      return response.data;
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.message || 'Erreur de synchronisation');
    }
  }
);

const presenceSlice = createSlice({
  name: 'presences',
  initialState,
  reducers: {
    addOfflinePresence: (state, action: PayloadAction<Partial<Presence>>) => {
      const offlineId = `offline_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      state.presences.unshift({
        id: offlineId,
        ...action.payload,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      } as Presence);
    },
    clearCurrentPresence: (state) => {
      state.currentPresence = null;
    },
    updateSyncStatus: (state, action: PayloadAction<'idle' | 'syncing' | 'synced' | 'error'>) => {
      state.syncStatus = action.payload;
    },
    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch all presences
      .addCase(fetchPresences.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchPresences.fulfilled, (state, action) => {
        state.loading = false;
        state.presences = action.payload;
      })
      .addCase(fetchPresences.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })
      
      // Fetch presence by id
      .addCase(fetchPresenceById.fulfilled, (state, action) => {
        state.currentPresence = action.payload;
      })
      
      // Create presence
      .addCase(createPresence.fulfilled, (state, action) => {
        state.presences.unshift(action.payload);
        state.currentPresence = action.payload;
      })
      
      // Validate presence
      .addCase(validatePresence.fulfilled, (state, action) => {
        const index = state.presences.findIndex(p => p.id === action.payload.id);
        if (index !== -1) {
          state.presences[index] = action.payload;
        }
        if (state.currentPresence?.id === action.payload.id) {
          state.currentPresence = action.payload;
        }
      })
      
      // Reject presence
      .addCase(rejeterPresence.fulfilled, (state, action) => {
        const index = state.presences.findIndex(p => p.id === action.payload.id);
        if (index !== -1) {
          state.presences[index] = action.payload;
        }
      })
      
      // Sync presences
      .addCase(syncPresences.pending, (state) => {
        state.syncStatus = 'syncing';
      })
      .addCase(syncPresences.fulfilled, (state, action) => {
        state.syncStatus = 'synced';
        state.presences = action.payload;
      })
      .addCase(syncPresences.rejected, (state) => {
        state.syncStatus = 'error';
      });
  },
});

export const { 
  addOfflinePresence, 
  clearCurrentPresence, 
  updateSyncStatus,
  clearError 
} = presenceSlice.actions;

export default presenceSlice.reducer;