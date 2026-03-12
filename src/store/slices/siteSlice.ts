import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import api from '../../services/api';

interface Site {
  id: string;
  nom: string;
  adresse: string;
  codePostal: string;
  ville: string;
  pays: string;
  type: 'entreprise' | 'chantier' | 'administration' | 'commerce';
  latitude?: number;
  longitude?: number;
  telephone?: string;
  emailContact?: string;
  actif: boolean;
  horaires?: {
    lundi?: string;
    mardi?: string;
    mercredi?: string;
    jeudi?: string;
    vendredi?: string;
    samedi?: string;
    dimanche?: string;
  };
  createdAt: string;
  updatedAt: string;
}

interface SiteState {
  sites: Site[];
  currentSite: Site | null;
  loading: boolean;
  error: string | null;
  filters: {
    type?: string;
    ville?: string;
    actif?: boolean;
  };
}

const initialState: SiteState = {
  sites: [],
  currentSite: null,
  loading: false,
  error: null,
  filters: {},
};

// Async thunks
// Correction pour fetchSites
export const fetchSites = createAsyncThunk(
    'sites/fetchAll',
    async (filters: Record<string, any> = {}, { rejectWithValue }) => {
      try {
        const response = await api.get('/sites', { params: filters });
        return response.data;
      } catch (error: any) {
        return rejectWithValue(error.response?.data?.message || 'Erreur de chargement des sites');
      }
    }
  );
  
  // Correction pour updateSite
  export const updateSite = createAsyncThunk(
    'sites/update',
    async (data: Partial<Site> & { id: string }, { rejectWithValue }) => {
      try {
        const { id, ...siteData } = data;
        const response = await api.put(`/sites/${id}`, siteData);
        return response.data;
      } catch (error: any) {
        return rejectWithValue(error.response?.data?.message || 'Erreur de mise à jour');
      }
    }
  );
export const fetchSiteById = createAsyncThunk(
  'sites/fetchById',
  async (id: string, { rejectWithValue }) => {
    try {
      const response = await api.get(`/sites/${id}`);
      return response.data;
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.message || 'Site non trouvé');
    }
  }
);

export const createSite = createAsyncThunk(
  'sites/create',
  async (siteData: Omit<Site, 'id' | 'createdAt' | 'updatedAt'>, { rejectWithValue }) => {
    try {
      const response = await api.post('/sites', siteData);
      return response.data;
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.message || 'Erreur de création');
    }
  }
);

export const deleteSite = createAsyncThunk(
  'sites/delete',
  async (id: string, { rejectWithValue }) => {
    try {
      await api.delete(`/sites/${id}`);
      return id;
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.message || 'Erreur de suppression');
    }
  }
);

export const fetchSitesByVille = createAsyncThunk(
  'sites/fetchByVille',
  async (ville: string, { rejectWithValue }) => {
    try {
      const response = await api.get('/sites', { params: { ville } });
      return response.data;
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.message || 'Erreur de recherche');
    }
  }
);

const siteSlice = createSlice({
  name: 'sites',
  initialState,
  reducers: {
    setFilters: (state, action: PayloadAction<SiteState['filters']>) => {
      state.filters = { ...state.filters, ...action.payload };
    },
    clearFilters: (state) => {
      state.filters = {};
    },
    clearCurrentSite: (state) => {
      state.currentSite = null;
    },
    clearError: (state) => {
      state.error = null;
    },
    toggleSiteActif: (state, action: PayloadAction<string>) => {
      const site = state.sites.find(s => s.id === action.payload);
      if (site) {
        site.actif = !site.actif;
      }
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch all sites
      .addCase(fetchSites.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchSites.fulfilled, (state, action) => {
        state.loading = false;
        state.sites = action.payload;
      })
      .addCase(fetchSites.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })
      
      // Fetch site by id
      .addCase(fetchSiteById.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchSiteById.fulfilled, (state, action) => {
        state.loading = false;
        state.currentSite = action.payload;
      })
      .addCase(fetchSiteById.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })
      
      // Create site
      .addCase(createSite.fulfilled, (state, action) => {
        state.sites.push(action.payload);
      })
      
      // Update site
      .addCase(updateSite.fulfilled, (state, action) => {
        const index = state.sites.findIndex(s => s.id === action.payload.id);
        if (index !== -1) {
          state.sites[index] = action.payload;
        }
        if (state.currentSite?.id === action.payload.id) {
          state.currentSite = action.payload;
        }
      })
      
      // Delete site
      .addCase(deleteSite.fulfilled, (state, action) => {
        state.sites = state.sites.filter(s => s.id !== action.payload);
        if (state.currentSite?.id === action.payload) {
          state.currentSite = null;
        }
      })
      
      // Fetch by ville
      .addCase(fetchSitesByVille.fulfilled, (state, action) => {
        state.sites = action.payload;
      });
  },
});

export const { 
  setFilters, 
  clearFilters, 
  clearCurrentSite, 
  clearError,
  toggleSiteActif 
} = siteSlice.actions;

export default siteSlice.reducer;