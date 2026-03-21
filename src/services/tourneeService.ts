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
  sites?: SiteLite[];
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

export interface Presence {
  id: number;
  site: {
    id: number;
    nom: string;
  } | null;
  statut: 'present' | 'absent' | 'en_attente';
  dateArrivee: string;
  dateDepart?: string;
  motifAbsence?: string;
  photos: string[];
  geolocalisationValide?: boolean;
  distanceSite?: number;
  commentaire?: string;
  signatureControleur?: string;
}

export interface OrdreVisiteItem {
  siteId: number;
  ordre: number;
  heurePrevue?: string;
  heureReelle?: string;
  visite: boolean;
  presenceId?: number;
  siteNom?: string;
  siteAdresse?: string;
  siteLatitude?: number;
  siteLongitude?: number;
  presence?: Presence;
}

export interface TourneeDetails extends Tournee {
  sites: SiteLite[];
  ordreVisite: OrdreVisiteItem[];
  notes?: string;
  presences: Presence[];
}

export interface CreateTourneeData {
  nom?: string;
  controleur: string;
  dateDebut: string;
  sites?: number[];
  statut: string;
  ordreVisite?: {
    siteId: number;
    ordre: number;
    heurePrevue?: string;
  }[];
}

export interface ValidationPhotoData {
  statut: 'present' | 'absent';
  pin: string;
  latitude?: number;
  longitude?: number;
  accuracy?: number;
  distance?: number;
  geolocalisationValide?: boolean;
  motifAbsence?: string;
  commentaire?: string;
  timestamp: string;
}

export interface ValidationPhotoResponse {
  success: boolean;
  message: string;
  presence: Presence;
  tournee: TourneeDetails;
  filename: string;
  photo_url: string;
}

// ✅ Fonction utilitaire pour formater l'heure de manière sécurisée
const formatHeureSecurise = (dateString: string | undefined): string => {
  if (!dateString) return '';
  try {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return '';
    return date.toLocaleTimeString('fr-FR', {
      hour: '2-digit',
      minute: '2-digit'
    });
  } catch (error) {
    return '';
  }
};

/**
 * Extrait et normalise les données de tournée depuis la réponse API
 */
const extractTournees = (response: any): Tournee[] => {
  console.log("🔍 Extraction des tournées...");

  const transformItem = (item: any): Tournee => {
    // Transformer les présences avec sécurisation
    const presences = (item.presences || []).map((p: any) => ({
      id: p.id,
      site: p.site ? {
        id: p.site.id,
        nom: p.site.nom || '',
      } : null,
      statut: p.statut || 'en_attente',
      dateArrivee: p.dateArrivee || '',
      dateDepart: p.dateDepart,
      motifAbsence: p.motifAbsence,
      photos: p.photos || [],
      geolocalisationValide: p.geolocalisationValide,
      distanceSite: p.distanceSite,
      commentaire: p.commentaire,
      signatureControleur: p.signatureControleur,
    }));

    // Transformer l'ordre de visite en enrichissant avec les présences
    let ordreVisite = (item.ordreVisite || []).map((ov: any) => {
      const presence = presences.find((p: Presence) => p.site?.id === ov.siteId);
      return {
        ...ov,
        visite: !!presence,
        presenceId: presence?.id,
      };
    });

    // Construction de l'objet de base avec sécurisation du contrôleur
    const controleur = item.controleur ? {
      id: item.controleur.id || 0,
      nom: item.controleur.nom || '',
      prenom: item.controleur.prenom || '',
    } : { id: 0, nom: '', prenom: '' };

    const baseTournee: Tournee = {
      id: item.id,
      nom: item.nom,
      dateDebut: item.dateDebut,
      dateFin: item.dateFin,
      statut: item.statut || 'planifiee',
      controleur: controleur,
      distanceParcourue: item.distanceParcourue,
      sites: (item.sites || []).map((site: any) => ({
        id: site.id,
        nom: site.nom || '',
        adresse: site.adresse || '',
        ville: site.ville || '',
        codePostal: site.codePostal || '',
        latitude: parseFloat(site.latitude) || 0,
        longitude: parseFloat(site.longitude) || 0,
        type: site.type || 'entreprise',
      })),
      ordreVisite: ordreVisite,
      createdAt: item.createdAt,
      updatedAt: item.updatedAt,
    };

    return baseTournee;
  };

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
  }): Promise<Tournee[]> {
    try {
      let url = '/tournees?order[dateDebut]=desc';
      
      if (filters?.statut) url += `&statut=${filters.statut}`;
      if (filters?.dateDebut) url += `&date_debut=${filters.dateDebut}`;
      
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
      if (filters?.dateDebut) url += `&date_debut=${filters.dateDebut}`;
      
      console.log('📡 GET (admin):', url);
      const response = await api.get(url);
      return extractTournees(response.data);
    } catch (error) {
      console.error("❌ Erreur chargement toutes les tournées:", error);
      throw error;
    }
  },

  /**
   * Récupère les détails d'une tournée avec les sites et présences
   */
  async getTourneeById(id: number): Promise<TourneeDetails> {
    try {
      const url = `/tournees/${id}`;
      console.log('📡 GET:', url);
      
      const response = await api.get(url);
      const tournees = extractTournees(response.data);
      const baseTournee = tournees[0];
      
      if (!baseTournee) {
        throw new Error(`Tournée ${id} non trouvée`);
      }
      
      // ✅ Récupérer les présences depuis la réponse brute avec sécurisation
      const rawData = response.data;
      const presences = (rawData.presences || []).map((p: any) => ({
        id: p.id,
        site: p.site ? {
          id: p.site.id,
          nom: p.site.nom || '',
        } : null,
        statut: p.statut || 'en_attente',
        dateArrivee: p.dateArrivee || '',
        dateDepart: p.dateDepart,
        motifAbsence: p.motifAbsence,
        photos: p.photos || [],
        geolocalisationValide: p.geolocalisationValide,
        distanceSite: p.distanceSite,
        commentaire: p.commentaire,
        signatureControleur: p.signatureControleur,
      }));

      // Créer l'objet TourneeDetails
      const tourneeDetails: TourneeDetails = {
        ...baseTournee,
        sites: baseTournee.sites || [],
        ordreVisite: baseTournee.ordreVisite || [],
        presences: presences,
      };

      console.log('📦 Données reçues:', {
        ordreVisite: tourneeDetails.ordreVisite?.length,
        sites: tourneeDetails.sites?.length,
        presences: tourneeDetails.presences?.length
      });

      // ✅ Enrichir les données de l'ordre de visite avec sécurisation
      if (tourneeDetails.ordreVisite && tourneeDetails.ordreVisite.length > 0) {
        tourneeDetails.ordreVisite = tourneeDetails.ordreVisite.map(item => {
          const site = tourneeDetails.sites?.find(s => s.id === item.siteId);
          const presence = tourneeDetails.presences?.find(p => p.site?.id === item.siteId);
          
          return {
            ...item,
            siteNom: site?.nom || item.siteNom || `Site #${item.siteId}`,
            siteAdresse: site?.adresse || item.siteAdresse || 'Adresse non disponible',
            siteLatitude: site?.latitude || item.siteLatitude || 0,
            siteLongitude: site?.longitude || item.siteLongitude || 0,
            visite: !!presence,
            presenceId: presence?.id,
            presence: presence,
            // ✅ Formatage sécurisé de l'heure réelle
            heureReelle: presence && presence.dateArrivee 
              ? formatHeureSecurise(presence.dateArrivee)
              : (item.heureReelle || ''),
          };
        });
      }
      
      return tourneeDetails;
    } catch (error) {
      console.error(`❌ Erreur chargement tournée ${id}:`, error);
      throw error;
    }
  },

  // ... le reste du service reste identique
  async createTournee(data: CreateTourneeData): Promise<Tournee> {
    try {
      console.log("📦 Création d'une tournée:", data);
      
      const response = await api.post('/tournees', data);
      console.log("✅ Tournée créée:", response.data);
      return response.data;
    } catch (error: any) {
      console.error("❌ Erreur création tournée:", error.response?.data || error);
      throw error;
    }
  },

  async startTournee(id: number, location: { latitude: number; longitude: number }): Promise<Tournee> {
    try {
      console.log(`🚀 Démarrage tournée ${id} à:`, location);
      
      const response = await api.post(`/tournees/${id}/start`, {
        latitude: location.latitude,
        longitude: location.longitude,
      });
      
      console.log("✅ Tournée démarrée:", response.data);
      return response.data;
    } catch (error) {
      console.error(`❌ Erreur démarrage tournée ${id}:`, error);
      throw error;
    }
  },

  async endTournee(id: number, location: { latitude: number; longitude: number }, distance: number): Promise<Tournee> {
    try {
      console.log(`🏁 Fin tournée ${id} à:`, location, `distance: ${distance}m`);
      
      const response = await api.post(`/tournees/${id}/end`, {
        latitude: location.latitude,
        longitude: location.longitude,
        distance_parcourue: distance,
      });
      
      console.log("✅ Tournée terminée:", response.data);
      return response.data;
    } catch (error) {
      console.error(`❌ Erreur fin tournée ${id}:`, error);
      throw error;
    }
  },

  async uploadSitePhoto(
    tourneeId: number,
    siteId: number,
    photoUri: string,
    data: ValidationPhotoData
  ): Promise<ValidationPhotoResponse> {
    try {
      console.log(`📸 Upload photo pour site ${siteId} dans tournée ${tourneeId}`);
      
      const formData = new FormData();
      const filename = `validation_${tourneeId}_${siteId}_${Date.now()}.jpg`;
      
      // @ts-ignore - Problème connu avec FormData et React Native
      formData.append('photo', {
        uri: photoUri,
        type: 'image/jpeg',
        name: filename,
      });

      formData.append('metadata', JSON.stringify(data));

      const response = await api.post(
        `/tournees/${tourneeId}/sites/${siteId}/photo`,
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
          timeout: 30000,
        }
      );

      console.log("✅ Photo uploadée et présence créée:", response.data);
      return response.data;
    } catch (error) {
      console.error("❌ Erreur upload photo:", error);
      throw error;
    }
  },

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

  canControleurDelete(tournee: Tournee): boolean {
    return tournee.statut === 'planifiee';
  },

  canArchive(tournee: Tournee): boolean {
    return ['terminee', 'en_cours'].includes(tournee.statut);
  },

  calculateProgress(tournee: Tournee): { visited: number; total: number; percentage: number } {
    const ordreVisite = tournee.ordreVisite || [];
    const total = ordreVisite.length;
    const visited = ordreVisite.filter(item => item.visite).length;
    const percentage = total > 0 ? (visited / total) * 100 : 0;
    
    return { visited, total, percentage };
  },

  getPresenceForSite(tournee: TourneeDetails, siteId: number): Presence | undefined {
    return tournee.presences?.find(p => p.site?.id === siteId);
  }
};