// mobile/src/store/slices/tourneeSlice.ts
import { createSlice, createAsyncThunk, PayloadAction } from "@reduxjs/toolkit";
import api from "../../services/api";
import * as Location from "expo-location";

interface Tournee {
  id: string;
  controleurId: string;
  dateDebut: string;
  dateFin?: string;
  statut: "planifiee" | "en_cours" | "terminee" | "annulee";
  sites: {
    id: string;
    nom: string;
    adresse: string;
    latitude: number;
    longitude: number;
    heurePrevue?: string;
    heureReelle?: string;
    statut: "en_attente" | "validee" | "manquee";
  }[];
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

interface TourneeState {
  tournees: Tournee[];
  currentTournee: Tournee | null;
  historique: Tournee[];
  isLoading: boolean;
  error: string | null;
  syncStatus: "idle" | "syncing" | "synced" | "error";
}

const initialState: TourneeState = {
  tournees: [],
  currentTournee: null,
  historique: [],
  isLoading: false,
  error: null,
  syncStatus: "idle",
};

// Async thunks
export const fetchTournees = createAsyncThunk(
    'tournees/fetchAll',
    async (_, { rejectWithValue }) => {
      try {
        const response = await api.get('/tournees');
        return response.data;
      } catch (error: any) {
        return rejectWithValue(error.response?.data?.message || 'Erreur de chargement des tournées');
      }
    }
  );

export const fetchTourneeById = createAsyncThunk(
  "tournees/fetchById",
  async (id: string, { rejectWithValue }) => {
    try {
      const response = await api.get(`/tournees/${id}`);
      return response.data;
    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.message || "Tournée non trouvée"
      );
    }
  }
);

export const createTournee = createAsyncThunk(
  "tournees/create",
  async (tourneeData: Partial<Tournee>, { rejectWithValue }) => {
    try {
      const response = await api.post("/tournees", tourneeData);
      return response.data;
    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.message || "Erreur de création"
      );
    }
  }
);

export const startTournee = createAsyncThunk(
  "tournees/start",
  async (id: string, { rejectWithValue }) => {
    try {
      const location = await Location.getCurrentPositionAsync({});

      const response = await api.put(`/tournees/${id}/start`, {
        dateDebut: new Date().toISOString(),
        geolocalisation: {
          latitude: location.coords.latitude,
          longitude: location.coords.longitude,
          accuracy: location.coords.accuracy,
        },
      });
      return response.data;
    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.message || "Erreur de début de tournée"
      );
    }
  }
);

export const endTournee = createAsyncThunk(
    'tournees/end',
    async (data: { id: string; distanceParcourue?: number }, { rejectWithValue }) => {
      try {
        const location = await Location.getCurrentPositionAsync({});
  
        const response = await api.put(`/tournees/${data.id}/end`, {
          dateFin: new Date().toISOString(),
          geolocalisation: {
            latitude: location.coords.latitude,
            longitude: location.coords.longitude,
            accuracy: location.coords.accuracy,
          },
          distanceParcourue: data.distanceParcourue || 0,
        });
        return response.data;
      } catch (error: any) {
        return rejectWithValue(
          error.response?.data?.message || 'Erreur de fin de tournée'
        );
      }
    }
  );

export const updateTournee = createAsyncThunk(
  "tournees/update",
  async (
    { id, ...data }: Partial<Tournee> & { id: string },
    { rejectWithValue }
  ) => {
    try {
      const response = await api.put(`/tournees/${id}`, data);
      return response.data;
    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.message || "Erreur de mise à jour"
      );
    }
  }
);

export const deleteTournee = createAsyncThunk(
  "tournees/delete",
  async (id: string, { rejectWithValue }) => {
    try {
      await api.delete(`/tournees/${id}`);
      return id;
    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.message || "Erreur de suppression"
      );
    }
  }
);

export const syncTournees = createAsyncThunk(
  "tournees/sync",
  async (_, { getState, rejectWithValue }) => {
    try {
      const state = getState() as { tournees: TourneeState };
      const offlineTournees = state.tournees.tournees.filter((t: Tournee) =>
        t.id.startsWith("offline_")
      );

      const syncPromises = offlineTournees.map((tournee: Tournee) =>
        api.post("/tournees/sync", tournee)
      );

      await Promise.all(syncPromises);

      const response = await api.get("/tournees");
      return response.data;
    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.message || "Erreur de synchronisation"
      );
    }
  }
);

const tourneeSlice = createSlice({
  name: "tournees",
  initialState,
  reducers: {
    addOfflineTournee: (state, action: PayloadAction<Partial<Tournee>>) => {
      const offlineId = `offline_${Date.now()}_${Math.random()
        .toString(36)
        .substr(2, 9)}`;
      state.tournees.unshift({
        id: offlineId,
        ...action.payload,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      } as Tournee);
    },
    clearCurrentTournee: (state) => {
      state.currentTournee = null;
    },
    updateSyncStatus: (
      state,
      action: PayloadAction<"idle" | "syncing" | "synced" | "error">
    ) => {
      state.syncStatus = action.payload;
    },
    clearError: (state) => {
      state.error = null;
    },
    updateSiteStatut: (
      state,
      action: PayloadAction<{
        tourneeId: string;
        siteId: string;
        statut: "en_attente" | "validee" | "manquee";
      }>
    ) => {
      const tournee = state.tournees.find(
        (t) => t.id === action.payload.tourneeId
      );
      if (tournee) {
        const site = tournee.sites.find((s) => s.id === action.payload.siteId);
        if (site) {
          site.statut = action.payload.statut;
          site.heureReelle = new Date().toISOString();
        }
      }
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch all tournees
      .addCase(fetchTournees.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchTournees.fulfilled, (state, action) => {
        state.isLoading = false;
        state.tournees = action.payload;
      })
      .addCase(fetchTournees.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      })

      // Fetch tournee by id
      .addCase(fetchTourneeById.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchTourneeById.fulfilled, (state, action) => {
        state.isLoading = false;
        state.currentTournee = action.payload;
      })
      .addCase(fetchTourneeById.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      })

      // Create tournee
      .addCase(createTournee.fulfilled, (state, action) => {
        state.tournees.unshift(action.payload);
      })

      // Start tournee
      .addCase(startTournee.fulfilled, (state, action) => {
        const index = state.tournees.findIndex(
          (t) => t.id === action.payload.id
        );
        if (index !== -1) {
          state.tournees[index] = action.payload;
        }
        if (state.currentTournee?.id === action.payload.id) {
          state.currentTournee = action.payload;
        }
      })

      // End tournee
      .addCase(endTournee.fulfilled, (state, action) => {
        const index = state.tournees.findIndex(
          (t) => t.id === action.payload.id
        );
        if (index !== -1) {
          state.tournees[index] = action.payload;
        }
        if (state.currentTournee?.id === action.payload.id) {
          state.currentTournee = action.payload;
        }
      })

      // Update tournee
      .addCase(updateTournee.fulfilled, (state, action) => {
        const index = state.tournees.findIndex(
          (t) => t.id === action.payload.id
        );
        if (index !== -1) {
          state.tournees[index] = action.payload;
        }
        if (state.currentTournee?.id === action.payload.id) {
          state.currentTournee = action.payload;
        }
      })

      // Delete tournee
      .addCase(deleteTournee.fulfilled, (state, action) => {
        state.tournees = state.tournees.filter((t) => t.id !== action.payload);
        if (state.currentTournee?.id === action.payload) {
          state.currentTournee = null;
        }
      })

      // Sync tournees
      .addCase(syncTournees.pending, (state) => {
        state.syncStatus = "syncing";
      })
      .addCase(syncTournees.fulfilled, (state, action) => {
        state.syncStatus = "synced";
        state.tournees = action.payload;
      })
      .addCase(syncTournees.rejected, (state) => {
        state.syncStatus = "error";
      });
  },
});

export const {
  addOfflineTournee,
  clearCurrentTournee,
  updateSyncStatus,
  clearError,
  updateSiteStatut,
} = tourneeSlice.actions;

export default tourneeSlice.reducer;
