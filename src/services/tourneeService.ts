// mobile/src/services/tourneeService.ts
import api from './api';

export interface Tournee {
  id: number;
  nom?: string;
  dateDebut: string;
  dateFin?: string;
  statut: 'planifiee' | 'en_cours' | 'terminee' | 'annulee' | 'archivee';
  controleur: {
    id: number;
    nom: string;
    prenom: string;
  };
  distanceParcourue?: number;
  // Sites liés (ManyToMany)
  sites?: SiteLite[];
  // Ordre de visite stocké en JSON
  ordreVisite?: OrdreVisiteItem[];
  createdAt: string;
  updatedAt?: string;
}

export interface SiteLite {
  id: number;
  nom: string;
  adresse: string;
  ville: string;
  codePostal: string;
  latitude: number;
  longitude: number;
  type: string;
}

export interface OrdreVisiteItem {
  siteId: number;
  ordre: number;
  heurePrevue?: string;
  heureReelle?: string;
  visite: boolean;
  siteNom?: string;
  siteAdresse?: string;
  siteLatitude?: number;
  siteLongitude?: number;
}

export interface TourneeDetails extends Tournee {
  sites: SiteLite[];
  ordreVisite: OrdreVisiteItem[];
  notes?: string;
  itineraire?: any[];
  presences?: any[];
}

export interface ItineraireSite {
  id: number;
  nom: string;
  adresse: string;
  latitude: number;
  longitude: number;
  visite: boolean;
  ordre?: number;
  heurePrevue?: string;
  heureReelle?: string;
}

export interface CreateTourneeData {
  nom?: string;
  controleur: string; // IRI comme "/api/users/5"
  dateDebut: string;
  statut: 'planifiee';
  sites: string[]; // Liste d'IRIs comme ["/api/sites/1", "/api/sites/2"]
  ordreVisite?: {
    siteId: number;
    ordre: number;
    heurePrevue?: string;
  }[];
}

export interface PresenceData {
  site: string;
  tournee: string;
  agent?: string | null;
  controleur: string;
  dateValidation: string;
  geolocalisation: {
    latitude: number;
    longitude: number;
    accuracy?: number;
  };
  signatureControleur: string;
  photos?: string[];
  statut: string;
}

export interface ValidationResult {
  presence: any;
  tournee: Tournee;
}

/**
 * Extrait et normalise les données de tournée depuis la réponse API
 */
const extractTournees = (response: any): Tournee[] => {
  console.log("🔍 Extraction des tournées...");

  // Fonction pour transformer un item individuel
  const transformItem = (item: any): Tournee => ({
    id: item.id,
    nom: item.nom,
    dateDebut: item.dateDebut,
    dateFin: item.dateFin,
    statut: item.statut,
    controleur: item.controleur || { id: 0, nom: '', prenom: '' },
    distanceParcourue: item.distanceParcourue,
    sites: item.sites?.map((site: any) => ({
      id: site.id,
      nom: site.nom,
      adresse: site.adresse,
      ville: site.ville || '',
      codePostal: site.codePostal || '',
      latitude: parseFloat(site.latitude) || 0,
      longitude: parseFloat(site.longitude) || 0,
      type: site.type || 'entreprise',
    })),
    ordreVisite: item.ordreVisite || [],
    createdAt: item.createdAt,
    updatedAt: item.updatedAt,
  });

  // Format collection (member)
  if (response && response["member"] && Array.isArray(response["member"])) {
    return response["member"].map(transformItem);
  }

  // Format tableau simple
  if (Array.isArray(response)) {
    return response.map(transformItem);
  }

  // Format objet unique (pour getTourneeById)
  if (response && response.id) {
    return [transformItem(response)];
  }

  console.warn("⚠️ Format de réponse non reconnu:", response);
  return [];
};

export const tourneeService = {
  /**
   * Récupère toutes les tournées du contrôleur connecté
   */
  async getMyTournees(filters?: {
    statut?: string;
    dateDebut?: string;
    dateFin?: string;
    include?: string;
  }): Promise<Tournee[]> {
    try {
      let url = '/tournees?order[dateDebut]=desc';
      
      // Ajouter le filtre contrôleur si nécessaire
      if (filters?.include !== 'all') {
        url += '&controleur=me';
      }
      
      if (filters?.statut) url += `&statut=${filters.statut}`;
      if (filters?.dateDebut) url += `&dateDebut[after]=${filters.dateDebut}`;
      if (filters?.dateFin) url += `&dateDebut[before]=${filters.dateFin}`;
      
      console.log('📡 GET:', url);
      const response = await api.get(url);
      return extractTournees(response.data);
    } catch (error) {
      console.error("❌ Erreur chargement tournées:", error);
      throw error;
    }
  },

  /**
   * Récupère toutes les tournées (pour admin/superadmin)
   */
  async getAllTournees(filters?: {
    statut?: string;
    controleur?: number;
    dateDebut?: string;
    dateFin?: string;
  }): Promise<Tournee[]> {
    try {
      let url = '/tournees?order[dateDebut]=desc';
      
      if (filters?.statut) url += `&statut=${filters.statut}`;
      if (filters?.controleur) url += `&controleur=${filters.controleur}`;
      if (filters?.dateDebut) url += `&dateDebut[after]=${filters.dateDebut}`;
      if (filters?.dateFin) url += `&dateDebut[before]=${filters.dateFin}`;
      
      console.log('📡 GET (admin):', url);
      const response = await api.get(url);
      return extractTournees(response.data);
    } catch (error) {
      console.error("❌ Erreur chargement toutes les tournées:", error);
      throw error;
    }
  },

  /**
   * Récupère les détails d'une tournée avec les sites
   */
  async getTourneeById(id: number): Promise<TourneeDetails> {
    try {
      const url = `/tournees/${id}`;
      console.log('📡 GET:', url);
      
      const response = await api.get(url);
      const tournees = extractTournees(response.data);
      let tournee = tournees[0] as TourneeDetails;
      
      console.log('📦 Données brutes:', {
        ordreVisite: tournee.ordreVisite,
        sites: tournee.sites
      });
      
      // Enrichir les données si nécessaire
      if (tournee.ordreVisite && tournee.ordreVisite.length > 0) {
        // Si on a des sites, on enrichit avec leurs données
        if (tournee.sites && tournee.sites.length > 0) {
          tournee.ordreVisite = tournee.ordreVisite.map(item => {
            const site = tournee.sites?.find(s => s.id === item.siteId);
            return {
              ...item,
              siteNom: site?.nom || item.siteNom || `Site #${item.siteId}`,
              siteAdresse: site?.adresse || item.siteAdresse || 'Adresse non disponible',
              siteLatitude: site?.latitude || item.siteLatitude || 0,
              siteLongitude: site?.longitude || item.siteLongitude || 0,
            };
          });
        } 
        // Sinon, on garde les données de ordreVisite mais on améliore les messages
        else {
          tournee.ordreVisite = tournee.ordreVisite.map(item => ({
            ...item,
            siteNom: item.siteNom || `Site #${item.siteId}`,
            siteAdresse: item.siteAdresse || 'Adresse non disponible',
          }));
        }
      }
      
      return tournee;
    } catch (error) {
      console.error(`❌ Erreur chargement tournée ${id}:`, error);
      throw error;
    }
  },

  /**
   * Récupère les tournées d'un site spécifique
   */
  async getTourneesBySite(siteId: number): Promise<Tournee[]> {
    try {
      const response = await api.get(`/sites/${siteId}/tournees`);
      return extractTournees(response.data);
    } catch (error) {
      console.error(`❌ Erreur chargement tournées du site ${siteId}:`, error);
      throw error;
    }
  },

  /**
   * Crée une nouvelle tournée avec son itinéraire
   */
  async createTournee(data: CreateTourneeData): Promise<Tournee> {
    try {
      console.log("📦 Création d'une tournée:", JSON.stringify(data, null, 2));
      
      // S'assurer que les données sont au bon format
      const payload = {
        ...data,
        statut: 'planifiee',
        // S'assurer que ordreVisite est bien formaté
        ordreVisite: data.ordreVisite?.map(item => ({
          siteId: item.siteId,
          ordre: item.ordre,
          heurePrevue: item.heurePrevue,
          visite: false // Initialiser à false
        })) || []
      };
      
      const response = await api.post('/tournees', payload);
      console.log("✅ Tournée créée:", response.data);
      return response.data;
    } catch (error: any) {
      console.error("❌ Erreur création tournée:", error.response?.data || error);
      throw error;
    }
  },

  /**
   * Met à jour l'ordre de visite d'une tournée
   */
  async updateOrdreVisite(tourneeId: number, ordreVisite: OrdreVisiteItem[]): Promise<Tournee> {
    try {
      console.log(`📦 Mise à jour ordre visite pour tournée ${tourneeId}:`, ordreVisite);
      
      const response = await api.patch(`/tournees/${tourneeId}`, { 
        ordreVisite 
      });
      
      console.log("✅ Ordre visite mis à jour:", response.data);
      return response.data;
    } catch (error) {
      console.error(`❌ Erreur mise à jour ordre visite:`, error);
      throw error;
    }
  },

  /**
   * Démarre une tournée
   */
  async startTournee(id: number, location: { latitude: number; longitude: number }): Promise<Tournee> {
    try {
      console.log(`🚀 Démarrage tournée ${id} à:`, location);
      
      const response = await api.patch(`/tournees/${id}`, {
        statut: 'en_cours',
        dateDebut: new Date().toISOString(),
        itineraire: [location],
      });
      
      console.log("✅ Tournée démarrée:", response.data);
      return response.data;
    } catch (error) {
      console.error(`❌ Erreur démarrage tournée ${id}:`, error);
      throw error;
    }
  },

  /**
   * Termine une tournée
   */
  async endTournee(id: number, location: { latitude: number; longitude: number }, distance: number): Promise<Tournee> {
    try {
      console.log(`🏁 Fin tournée ${id} à:`, location, `distance: ${distance}m`);
      
      const response = await api.patch(`/tournees/${id}`, {
        statut: 'terminee',
        dateFin: new Date().toISOString(),
        distanceParcourue: distance,
      });
      
      console.log("✅ Tournée terminée:", response.data);
      return response.data;
    } catch (error) {
      console.error(`❌ Erreur fin tournée ${id}:`, error);
      throw error;
    }
  },

  /**
   * Valide un site dans une tournée et crée une présence
   */
  async validateSite(tourneeId: number, siteId: number, data: {
    signature: string;
    photo?: string;
    geolocalisation: { latitude: number; longitude: number; accuracy?: number };
    timestamp?: string;
  }): Promise<ValidationResult> {
    try {
      console.log(`📝 Validation site ${siteId} pour tournée ${tourneeId}`);
      
      // 1. Récupérer la tournée pour avoir l'ordreVisite actuel et le contrôleur
      const tournee = await this.getTourneeById(tourneeId);
      
      // 2. Créer une présence dans la base de données
      const presenceData: PresenceData = {
        site: `/api/sites/${siteId}`,
        tournee: `/api/tournees/${tourneeId}`,
        agent: tournee.controleur?.id ? `/api/users/${tournee.controleur.id}` : null,
        controleur: `/api/users/${tournee.controleur.id}`,
        dateValidation: data.timestamp || new Date().toISOString(),
        geolocalisation: data.geolocalisation,
        signatureControleur: data.signature,
        photos: data.photo ? [data.photo] : [],
        statut: 'validee',
      };
      
      // Appel API pour créer la présence
      const presenceResponse = await api.post('/presences', presenceData);
      console.log('✅ Présence créée:', presenceResponse.data);
      
      // 3. Mettre à jour l'ordreVisite pour marquer le site comme visité
      const ordreVisite = tournee.ordreVisite?.map(item => {
        if (item.siteId === siteId) {
          return {
            ...item,
            visite: true,
            heureReelle: new Date().toLocaleTimeString('fr-FR', { 
              hour: '2-digit', 
              minute: '2-digit' 
            })
          };
        }
        return item;
      }) || [];
      
      // 4. Mettre à jour la tournée avec le nouvel ordreVisite
      const updatedTournee = await this.updateOrdreVisite(tourneeId, ordreVisite);
      
      return {
        presence: presenceResponse.data,
        tournee: updatedTournee
      };
    } catch (error) {
      console.error(`❌ Erreur validation site:`, error);
      throw error;
    }
  },

  /**
   * Met à jour une tournée
   */
  async updateTournee(id: number, data: Partial<CreateTourneeData>): Promise<Tournee> {
    try {
      console.log(`📦 Mise à jour tournée ${id}:`, data);
      
      const response = await api.patch(`/tournees/${id}`, data);
      console.log("✅ Tournée mise à jour:", response.data);
      return response.data;
    } catch (error) {
      console.error(`❌ Erreur mise à jour tournée ${id}:`, error);
      throw error;
    }
  },

  /**
   * Supprime une tournée (pour contrôleur et superadmin)
   */
  async deleteTournee(id: number): Promise<void> {
    try {
      console.log(`🗑️ Suppression tournée ${id}`);
      
      await api.delete(`/tournees/${id}`);
      console.log(`✅ Tournée ${id} supprimée`);
    } catch (error) {
      console.error(`❌ Erreur suppression tournée ${id}:`, error);
      throw error;
    }
  },

  /**
   * Archive une tournée (pour admin)
   */
  async archiveTournee(id: number): Promise<Tournee> {
    try {
      console.log(`📦 Archivage tournée ${id}`);
      
      const response = await api.patch(`/tournees/${id}`, {
        statut: 'archivee'
      });
      
      console.log(`✅ Tournée ${id} archivée`);
      return response.data;
    } catch (error) {
      console.error(`❌ Erreur archivage tournée ${id}:`, error);
      throw error;
    }
  },

  /**
   * Vérifie si une tournée peut être supprimée par le contrôleur
   */
  canControleurDelete(tournee: Tournee): boolean {
    return tournee.statut === 'planifiee';
  },

  /**
   * Vérifie si une tournée peut être supprimée par l'admin
   */
  canAdminDelete(tournee: Tournee): boolean {
    return tournee.statut !== 'archivee';
  },

  /**
   * Vérifie si une tournée peut être archivée
   */
  canArchive(tournee: Tournee): boolean {
    return ['terminee', 'en_cours'].includes(tournee.statut);
  },

  /**
   * Calcule la progression d'une tournée
   */
  calculateProgress(tournee: Tournee): { visited: number; total: number; percentage: number } {
    const ordreVisite = tournee.ordreVisite || [];
    const total = ordreVisite.length;
    const visited = ordreVisite.filter(item => item.visite).length;
    const percentage = total > 0 ? (visited / total) * 100 : 0;
    
    return { visited, total, percentage };
  }
};