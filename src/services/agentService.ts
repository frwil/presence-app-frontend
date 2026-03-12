// mobile/src/services/agentService.ts
import api from './api';

export interface AgentPresence {
  id: string;
  siteId: string;
  siteNom: string;
  siteAdresse: string;
  siteLatitude?: number;
  siteLongitude?: number;
  dateDebut: string;
  dateFin?: string;
  statut: 'en_attente' | 'validee' | 'rejetee' | 'en_cours';
  controleur?: {
    id: string;
    nom: string;
    prenom: string;
  };
  distance?: number;
}

export interface AgentStats {
  total: number;
  validees: number;
  enAttente: number;
  rejetees: number;
  mois: number;
}

const extractPresences = (response: any): AgentPresence[] => {
  console.log("🔍 Extraction des présences...");

  // Format API Platform (avec member)
  if (response && response["member"] && Array.isArray(response["member"])) {
    console.log("✅ Format API Platform détecté,", response["member"].length, "présences");
    return response["member"];
  }

  // Format tableau simple
  if (Array.isArray(response)) {
    return response;
  }

  console.warn("⚠️ Format de réponse non reconnu:", response);
  return [];
};

export const agentService = {
  /**
   * Récupère les présences de l'agent connecté
   */
  async getMyPresences(): Promise<AgentPresence[]> {
    try {
      // Endpoint à adapter selon votre API
      const response = await api.get('/presences?agent=me');
      console.log("📥 Présences de l'agent:", response.data);
      return extractPresences(response.data);
    } catch (error) {
      console.error("❌ Erreur chargement présences:", error);
      throw error;
    }
  },

  /**
   * Récupère les présences du jour
   */
  async getTodayPresences(): Promise<AgentPresence[]> {
    try {
      const today = new Date().toISOString().split('T')[0];
      const response = await api.get(`/presences?dateDebut=${today}&agent=me`);
      return extractPresences(response.data);
    } catch (error) {
      console.error("❌ Erreur chargement présences du jour:", error);
      throw error;
    }
  },

  /**
   * Récupère les statistiques de l'agent
   */
  async getMyStats(): Promise<AgentStats> {
    try {
      // Récupérer toutes les présences
      const presences = await this.getMyPresences();
      
      const now = new Date();
      const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      
      const stats = {
        total: presences.length,
        validees: presences.filter(p => p.statut === 'validee').length,
        enAttente: presences.filter(p => p.statut === 'en_attente').length,
        rejetees: presences.filter(p => p.statut === 'rejetee').length,
        mois: presences.filter(p => new Date(p.dateDebut) >= firstDayOfMonth).length,
      };
      
      return stats;
    } catch (error) {
      console.error("❌ Erreur calcul stats:", error);
      throw error;
    }
  },

  /**
   * Récupère l'historique complet de l'agent
   */
  async getHistory(filters?: {
    statut?: string;
    debut?: string;
    fin?: string;
  }): Promise<AgentPresence[]> {
    try {
      let url = '/presences?agent=me';
      if (filters?.statut) url += `&statut=${filters.statut}`;
      if (filters?.debut) url += `&dateDebut[after]=${filters.debut}`;
      if (filters?.fin) url += `&dateDebut[before]=${filters.fin}`;
      
      const response = await api.get(url);
      return extractPresences(response.data);
    } catch (error) {
      console.error("❌ Erreur chargement historique:", error);
      throw error;
    }
  },

  /**
   * Valide une présence (après signature)
   */
  async validatePresence(
    presenceId: string,
    data: {
      signatureAgent: string;
      biometricHash?: string;
      geolocalisation: {
        latitude: number;
        longitude: number;
        accuracy: number;
      };
      photo?: string;
    }
  ): Promise<any> {
    try {
      const response = await api.patch(`/presences/${presenceId}`, {
        ...data,
        statut: 'validee',
        dateFin: new Date().toISOString(),
      });
      return response.data;
    } catch (error) {
      console.error("❌ Erreur validation présence:", error);
      throw error;
    }
  },
};