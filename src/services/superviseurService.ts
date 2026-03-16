// mobile/src/services/superviseurService.ts
import api from './api';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';

// ✅ TYPES POUR LES CONTRÔLEURS
export interface Controleur {
  id: number;
  nom: string;
  prenom: string;
  email: string;
  telephone?: string;
  actif: boolean;
  enTournee: boolean;
  tourneeEnCours?: {
    id: number;
    nom: string;
    dateDebut: string;
    progression: number;
  };
  stats: {
    tournees: number;
    presences: number;
    sitesVisites: number;
    validees: number;
    anomalies: number;
    tauxCompletion: number;
  };
  derniereActivite?: string;
  pinCode?: string;
}

export interface ControleurDetail extends Controleur {
  derniereConnexion?: string;
  tournees: Array<{
    id: number;
    nom: string;
    dateDebut: string;
    dateFin?: string;
    statut: string;
    sitesTotal: number;
    sitesVisites: number;
    distance: number;
  }>;
}

// ✅ TYPES POUR LES PRÉSENCES RÉCENTES
export interface PresenceRecente {
  id: number;
  agent: string;
  agentId: number;
  site: string;
  siteId: number;
  date: string;
  statut: 'validee' | 'en_attente' | 'anomalie';
  commentaire?: string;
  photo?: string | null;
  geolocalisation?: any;
  signature?: string;
  tourneeId?: number;
}

export interface PresencesResponse {
  data: PresenceRecente[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
  filtres: any;
  stats: {
    total: number;
    validees: number;
    enAttente: number;
    anomalies: number;
    tauxValidation: number;
    tauxAnomalie: number;
  };
}

// ✅ TYPES POUR LES ANOMALIES
export type AnomalieType = 'geolocalisation' | 'qr_code' | 'pin' | 'photo' | 'horaire' | 'autre';
export type AnomalieStatut = 'en_cours' | 'resolue' | 'ignoree';
export type AnomalieSeverite = 'basse' | 'moyenne' | 'haute' | 'critique';

export interface Anomalie {
  id: number;
  type: AnomalieType;
  titre: string;
  description: string;
  statut: AnomalieStatut;
  severite: AnomalieSeverite;
  date: string;
  agent: {
    id: number;
    nom: string;
    prenom: string;
  };
  site: {
    id: number;
    nom: string;
  };
  tourneeId?: number;
  commentaire?: string;
  photo?: string;
}

// ✅ TYPES POUR LES NOTIFICATIONS
export type NotificationType = 
  | 'tournee_rappel' 
  | 'tournee_debut' 
  | 'tournee_fin' 
  | 'validation' 
  | 'anomalie' 
  | 'retard' 
  | 'systeme';

export type NotificationPriorite = 'basse' | 'moyenne' | 'haute' | 'critique';

export interface Notification {
  id: number;
  type: NotificationType;
  titre: string;
  message: string;
  date: string;
  lu: boolean;
  priorite: NotificationPriorite;
  lien?: {
    ecran: string;
    params: any;
  };
  action?: {
    texte: string;
    handler: () => void;
  };
  expediteur?: {
    id: number;
    nom: string;
    prenom: string;
    avatar?: string;
  };
}

// ✅ Données mockées pour les anomalies
const mockAnomalies: Anomalie[] = [
  {
    id: 1,
    type: 'geolocalisation',
    titre: 'Position hors zone',
    description: 'Le contrôleur était à plus de 100m du site lors de la validation',
    statut: 'en_cours',
    severite: 'haute',
    date: new Date().toISOString(),
    agent: { id: 1, nom: 'Dupont', prenom: 'Jean' },
    site: { id: 5, nom: 'Résidence Les Jardins' },
    tourneeId: 101,
  },
  {
    id: 2,
    type: 'pin',
    titre: 'Code PIN incorrect',
    description: 'Tentative de validation avec un code PIN erroné',
    statut: 'en_cours',
    severite: 'critique',
    date: new Date(Date.now() - 3600000).toISOString(),
    agent: { id: 2, nom: 'Martin', prenom: 'Marie' },
    site: { id: 8, nom: 'Entreprise TechCorp' },
    tourneeId: 102,
  },
  {
    id: 3,
    type: 'photo',
    titre: 'Photo manquante',
    description: 'Validation effectuée sans photo de contrôle',
    statut: 'resolue',
    severite: 'moyenne',
    date: new Date(Date.now() - 86400000).toISOString(),
    agent: { id: 3, nom: 'Durand', prenom: 'Pierre' },
    site: { id: 12, nom: 'Centre Commercial' },
    tourneeId: 103,
    commentaire: 'Rappel des procédures effectué',
  },
  {
    id: 4,
    type: 'qr_code',
    titre: 'QR code invalide',
    description: 'Le QR code scanné ne correspond pas au site',
    statut: 'ignoree',
    severite: 'basse',
    date: new Date(Date.now() - 172800000).toISOString(),
    agent: { id: 1, nom: 'Dupont', prenom: 'Jean' },
    site: { id: 5, nom: 'Résidence Les Jardins' },
    tourneeId: 104,
  },
];

// ✅ Données mockées pour les notifications
const mockNotifications: Notification[] = [
  {
    id: 1,
    type: 'tournee_rappel',
    titre: 'Tournée dans 30 minutes',
    message: 'Votre tournée "Paris Centre" commence dans 30 minutes',
    date: new Date(Date.now() - 15 * 60000).toISOString(),
    lu: false,
    priorite: 'haute',
    lien: {
      ecran: 'TourneeDetails',
      params: { id: 101 },
    },
  },
  {
    id: 2,
    type: 'validation',
    titre: 'Site validé avec succès',
    message: 'Jean Dupont a validé le site "Résidence Les Jardins"',
    date: new Date(Date.now() - 2 * 3600000).toISOString(),
    lu: true,
    priorite: 'basse',
    expediteur: {
      id: 1,
      nom: 'Dupont',
      prenom: 'Jean',
    },
    lien: {
      ecran: 'PresenceDetails',
      params: { id: 1 },
    },
  },
  {
    id: 3,
    type: 'anomalie',
    titre: 'Anomalie détectée',
    message: 'Position hors zone lors de la validation du site "Centre Commercial"',
    date: new Date(Date.now() - 5 * 3600000).toISOString(),
    lu: false,
    priorite: 'critique',
    expediteur: {
      id: 3,
      nom: 'Durand',
      prenom: 'Pierre',
    },
    lien: {
      ecran: 'AnomalieDetails',
      params: { id: 4 },
    },
    action: {
      texte: 'Résoudre',
      handler: () => console.log('Résoudre anomalie'),
    },
  },
  {
    id: 4,
    type: 'retard',
    titre: 'Retard signalé',
    message: 'Marie Martin a 15 minutes de retard sur sa tournée',
    date: new Date(Date.now() - 24 * 3600000).toISOString(),
    lu: false,
    priorite: 'moyenne',
    expediteur: {
      id: 2,
      nom: 'Martin',
      prenom: 'Marie',
    },
    lien: {
      ecran: 'TourneeDetails',
      params: { id: 102 },
    },
  },
  {
    id: 5,
    type: 'systeme',
    titre: 'Mise à jour disponible',
    message: 'Une nouvelle version de l\'application est disponible',
    date: new Date(Date.now() - 3 * 86400000).toISOString(),
    lu: true,
    priorite: 'basse',
    action: {
      texte: 'Mettre à jour',
      handler: () => console.log('Mise à jour'),
    },
  },
];

export const superviseurService = {
  // ========================================
  // DASHBOARD
  // ========================================
  async getDashboardStats() {
    try {
      const response = await api.get('/superviseur/dashboard');
      return response.data;
    } catch (error) {
      console.error('❌ Erreur stats dashboard:', error);
      // Données mockées pour le développement
      return {
        totalPresences: 245,
        validees: 198,
        enAttente: 32,
        anomalies: 15,
        tauxValidation: 81,
        tourneesEnCours: 12,
        controleursActifs: 8,
        activiteHebdo: [45, 52, 48, 55, 60, 42, 38]
      };
    }
  },

  // ========================================
  // ACTIVITÉ HEBDOMADAIRE
  // ========================================
  async getActiviteHebdomadaire(filters?: { agent_id?: number; site_id?: number; type?: string }) {
    try {
      const params = new URLSearchParams();
      if (filters?.agent_id) params.append('agent_id', filters.agent_id.toString());
      if (filters?.site_id) params.append('site_id', filters.site_id.toString());
      if (filters?.type) params.append('type', filters.type);
      
      const url = `/superviseur/activite/hebdomadaire${params.toString() ? '?' + params.toString() : ''}`;
      const response = await api.get(url);
      return response.data;
    } catch (error) {
      console.error('❌ Erreur activité hebdo:', error);
      return { 
        activite: [45, 52, 48, 55, 60, 42, 38],
        dates: [],
        details: [],
        statsGlobales: { total: 0, validees: 0, anomalies: 0, moyenne: 0 }
      };
    }
  },

  // ========================================
  // PRÉSENCES RÉCENTES
  // ========================================
  async getRecentPresences(limit: number = 10, filters?: {
    agent_id?: number;
    site_id?: number;
    statut?: string;
    date_debut?: string;
    date_fin?: string;
    search?: string;
    page?: number;
  }): Promise<PresencesResponse> {
    try {
      const params = new URLSearchParams({ limit: limit.toString() });
      if (filters?.agent_id) params.append('agent_id', filters.agent_id.toString());
      if (filters?.site_id) params.append('site_id', filters.site_id.toString());
      if (filters?.statut) params.append('statut', filters.statut);
      if (filters?.date_debut) params.append('date_debut', filters.date_debut);
      if (filters?.date_fin) params.append('date_fin', filters.date_fin);
      if (filters?.search) params.append('search', filters.search);
      if (filters?.page) params.append('page', filters.page.toString());
      
      const url = `/superviseur/presences/recentes?${params.toString()}`;
      const response = await api.get(url);
      return response.data;
    } catch (error) {
      console.error('❌ Erreur présences récentes:', error);
      return {
        data: [],
        pagination: { page: 1, limit, total: 0, pages: 1 },
        filtres: {},
        stats: { total: 0, validees: 0, enAttente: 0, anomalies: 0, tauxValidation: 0, tauxAnomalie: 0 }
      };
    }
  },

  // ========================================
  // PERFORMANCE DES AGENTS
  // ========================================
  async getAgentsPerformance(filters?: { date_debut?: string; date_fin?: string }) {
    try {
      const params = new URLSearchParams();
      if (filters?.date_debut) params.append('date_debut', filters.date_debut);
      if (filters?.date_fin) params.append('date_fin', filters.date_fin);
      
      const url = `/superviseur/agents/performance${params.toString() ? '?' + params.toString() : ''}`;
      const response = await api.get(url);
      return response.data;
    } catch (error) {
      console.error('❌ Erreur performance agents:', error);
      return [
        { id: 1, nom: 'Dupont', prenom: 'Jean', presences: 42, validees: 40, anomalies: 2, taux: 95, actif: true },
        { id: 2, nom: 'Martin', prenom: 'Marie', presences: 38, validees: 33, anomalies: 5, taux: 87, actif: true },
        { id: 3, nom: 'Durand', prenom: 'Pierre', presences: 35, validees: 32, anomalies: 3, taux: 91, actif: true },
      ];
    }
  },

  // ========================================
  // CONTRÔLEURS
  // ========================================

  async getControleurDetails(id: number): Promise<ControleurDetail | null> {
    try {
      const response = await api.get(`/superviseur/controleurs/${id}`);
      return response.data;
    } catch (error) {
      console.error('❌ Erreur détails contrôleur:', error);
      // Données mockées
      return {
        id,
        nom: 'Dupont',
        prenom: 'Jean',
        email: 'jean.dupont@example.com',
        telephone: '0612345678',
        actif: true,
        enTournee: true,
        pinCode: '12345',
        derniereConnexion: new Date().toISOString(),
        stats: {
          tournees: 42,
          presences: 156,
          sitesVisites: 28,
          validees: 150,
          anomalies: 6,
          tauxCompletion: 96.2
        },
        tourneeEnCours: {
          id: 101,
          nom: 'Tournée Paris Centre',
          dateDebut: new Date().toISOString(),
          progression: 60
        },
        derniereActivite: new Date().toISOString(),
        tournees: [
          {
            id: 101,
            nom: 'Tournée Paris Centre',
            dateDebut: '2024-01-15T08:00:00Z',
            dateFin: '2024-01-15T17:00:00Z',
            statut: 'terminee',
            sitesTotal: 8,
            sitesVisites: 8,
            distance: 42
          },
          {
            id: 102,
            nom: 'Tournée Paris Nord',
            dateDebut: '2024-01-14T08:00:00Z',
            statut: 'terminee',
            sitesTotal: 6,
            sitesVisites: 6,
            distance: 38
          }
        ]
      };
    }
  },

  async getControleurTournees(id: number, limit: number = 10, statut?: string) {
    try {
      let url = `/superviseur/controleurs/${id}/tournees?limit=${limit}`;
      if (statut) url += `&statut=${statut}`;
      
      const response = await api.get(url);
      return Array.isArray(response.data) ? response.data : [];
    } catch (error) {
      console.error('❌ Erreur historique tournées:', error);
      return [
        {
          id: 101,
          nom: 'Tournée Paris Centre',
          dateDebut: '2024-01-15T08:00:00Z',
          statut: 'terminee',
          sitesTotal: 8,
          sitesVisites: 8,
          distance: 42
        },
        {
          id: 102,
          nom: 'Tournée Paris Nord',
          dateDebut: '2024-01-14T08:00:00Z',
          statut: 'terminee',
          sitesTotal: 6,
          sitesVisites: 6,
          distance: 38
        }
      ];
    }
  },

  // ========================================
  // RAPPORTS
  // ========================================
  async generateRapport(type: string, format: string, filters?: any) {
    try {
      // Simulation - à remplacer par un vrai appel API
      console.log('📊 Génération rapport:', { type, format, filters });
      
      // Simuler un délai de génération
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // Retourner une URL fictive
      return {
        url: 'https://example.com/rapport.pdf',
        nom: `rapport_${type}_${Date.now()}.${format}`,
      };
    } catch (error) {
      console.error('❌ Erreur génération rapport:', error);
      throw error;
    }
  },
  
  async downloadRapport(url: string, filename: string) {
    try {
      // Simulation - à remplacer par un vrai téléchargement
      console.log('📥 Téléchargement:', filename);
      
      // Simuler un délai de téléchargement
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      return {
        uri: 'file:///path/to/rapport.pdf',
      };
    } catch (error) {
      console.error('❌ Erreur téléchargement:', error);
      throw error;
    }
  },

  // ========================================
  // ANOMALIES
  // ========================================
  async getAnomalies(filters?: any): Promise<Anomalie[]> {
    try {
      const response = await api.get('/superviseur/anomalies', { params: filters });
      return response.data;
    } catch (error) {
      console.error('❌ Erreur anomalies:', error);
      return mockAnomalies;
    }
  },
  
  async resoudreAnomalie(id: number, commentaire: string) {
    try {
      console.log('✅ Résolution anomalie:', { id, commentaire });
      await new Promise(resolve => setTimeout(resolve, 1000));
      return { success: true };
    } catch (error) {
      console.error('❌ Erreur résolution anomalie:', error);
      throw error;
    }
  },

  // ========================================
  // NOTIFICATIONS
  // ========================================
  async getNotifications(): Promise<Notification[]> {
    try {
      const response = await api.get('/superviseur/notifications');
      return response.data;
    } catch (error) {
      console.error('❌ Erreur notifications:', error);
      return mockNotifications;
    }
  },
  
  async markNotificationAsRead(id: number): Promise<void> {
    try {
      await api.post(`/superviseur/notifications/${id}/read`);
    } catch (error) {
      console.error('❌ Erreur marquage notification:', error);
      console.log(`✅ Notification ${id} marquée comme lue (simulation)`);
    }
  },
  
  async markAllAsRead(): Promise<void> {
    try {
      await api.post('/superviseur/notifications/read-all');
    } catch (error) {
      console.error('❌ Erreur marquage tout:', error);
      console.log('✅ Toutes les notifications marquées comme lues (simulation)');
    }
  },

  async getPresences(filters?: any) {
    try {
      const response = await api.get('/superviseur/presences', { params: filters });
      return response.data;
    } catch (error) {
      console.error('❌ Erreur liste présences:', error);
      return [];
    }
  },

  async getControleurs() {
    try {
      const response = await api.get('/superviseur/controleurs');
      return response.data;
    } catch (error) {
      console.error('❌ Erreur liste contrôleurs:', error);
      // Données mockées
      return [
        {
          id: 1,
          nom: 'Dupont',
          prenom: 'Jean',
          email: 'jean.dupont@example.com',
          telephone: '0612345678',
          actif: true,
          enTournee: true,
          tourneeEnCours: {
            id: 101,
            nom: 'Tournée Paris Centre',
            progression: 60
          },
          stats: {
            tournees: 42,
            sitesVisites: 156,
            tauxCompletion: 92
          },
          derniereActivite: new Date().toISOString()
        },
        {
          id: 2,
          nom: 'Martin',
          prenom: 'Marie',
          email: 'marie.martin@example.com',
          telephone: '0687654321',
          actif: true,
          enTournee: false,
          stats: {
            tournees: 38,
            sitesVisites: 142,
            tauxCompletion: 88
          },
          derniereActivite: new Date().toISOString()
        },
        {
          id: 3,
          nom: 'Bernard',
          prenom: 'Pierre',
          email: 'pierre.bernard@example.com',
          telephone: '0755555555',
          actif: false,
          enTournee: false,
          stats: {
            tournees: 35,
            sitesVisites: 128,
            tauxCompletion: 85
          },
          derniereActivite: new Date(Date.now() - 86400000).toISOString()
        }
      ];
    }
  },
};