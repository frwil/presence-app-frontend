// mobile/src/services/siteService.ts
import api from "./api";

export type SiteType =
  | "entreprise"
  | "chantier"
  | "administration"
  | "commerce";

  export interface Site {
    id: string;
    nom: string;
    adresse: string;
    codePostal: string;
    ville: string;
    pays: string;
    type: SiteType;
    latitude: number;
    longitude: number;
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
    // Relations
    responsable?: {
      id: number;
      nom: string;
      prenom: string;
      email: string;
    };
    tournees?: TourneeLite[]; // ManyToMany avec Tournee
    createdAt: string;
    updatedAt: string;
  }
  
  // Interface simplifiée pour les tournées dans un site
  export interface TourneeLite {
    id: number;
    nom?: string;
    dateDebut: string;
    dateFin?: string;
    statut: 'planifiee' | 'en_cours' | 'terminee' | 'annulee';
    controleur: {
      id: number;
      nom: string;
      prenom: string;
    };
  }

export interface SiteFormData {
  nom: string;
  adresse: string;
  codePostal: string;
  ville: string;
  pays: string;
  type: SiteType;
  latitude: number;
  longitude: number;
  telephone: string;
  emailContact: string;
  actif: boolean;
  horaires: {
    lundi: string;
    mardi: string;
    mercredi: string;
    jeudi: string;
    vendredi: string;
    samedi: string;
    dimanche: string;
  };
}

const extractSites = (response: any): Site[] => {
    console.log("🔍 Extraction des sites...");
  
    if (response && response["member"] && Array.isArray(response["member"])) {
      return response["member"].map((item: any) => ({
        id: item.id,
        nom: item.nom,
        adresse: item.adresse,
        codePostal: item.codePostal,
        ville: item.ville,
        pays: item.pays,
        type: item.type,
        latitude: parseFloat(item.latitude) || 0,
        longitude: parseFloat(item.longitude) || 0,
        telephone: item.telephone,
        emailContact: item.emailContact,
        actif: item.actif,
        responsable: item.responsable,
        // Extraction des tournées liées (ManyToMany)
        tournees: item.tournees?.map((t: any) => ({
          id: t.id,
          nom: t.nom,
          dateDebut: t.dateDebut,
          dateFin: t.dateFin,
          statut: t.statut,
          controleur: t.controleur,
        })),
        createdAt: item.createdAt,
        updatedAt: item.updatedAt,
      }));
    }
  
    if (Array.isArray(response)) {
      return response.map((item: any) => ({
        id: item.id,
        nom: item.nom,
        adresse: item.adresse,
        codePostal: item.codePostal,
        ville: item.ville,
        pays: item.pays,
        type: item.type,
        latitude: parseFloat(item.latitude) || 0,
        longitude: parseFloat(item.longitude) || 0,
        telephone: item.telephone,
        emailContact: item.emailContact,
        actif: item.actif,
        responsable: item.responsable,
        tournees: item.tournees?.map((t: any) => ({
          id: t.id,
          nom: t.nom,
          dateDebut: t.dateDebut,
          dateFin: t.dateFin,
          statut: t.statut,
          controleur: t.controleur,
        })),
        createdAt: item.createdAt,
        updatedAt: item.updatedAt,
      }));
    }
  
    console.warn("⚠️ Format de réponse non reconnu:", response);
    return [];
  };

  export const siteService = {
    // Récupérer tous les sites
    async getAll(params?: { include?: string }): Promise<Site[]> {
      try {
        const url = params?.include ? `/sites?include=${params.include}` : '/sites';
        const response = await api.get(url);
        console.log("📥 Réponse brute /sites:", response.data);
        const sites = extractSites(response.data);
        console.log("📦 Sites extraits:", sites.length);
        return sites;
      } catch (error) {
        console.error("❌ Erreur getAll sites:", error);
        throw error;
      }
    },
  
    // Récupérer un site par ID avec ses tournées
    async getById(id: string, includeTournees: boolean = false): Promise<Site> {
      try {
        const url = includeTournees ? `/sites/${id}?include=tournees` : `/sites/${id}`;
        const response = await api.get(url);
        const sites = extractSites([response.data]);
        return sites[0];
      } catch (error) {
        console.error(`❌ Erreur getById site ${id}:`, error);
        throw error;
      }
    },
  
    // Récupérer les tournées d'un site spécifique
    async getSiteTournees(siteId: string): Promise<TourneeLite[]> {
      try {
        const response = await api.get(`/sites/${siteId}/tournees`);
        return response.data;
      } catch (error) {
        console.error(`❌ Erreur chargement tournées du site ${siteId}:`, error);
        throw error;
      }
    },

  // Créer un nouveau site
  async create(siteData: SiteFormData): Promise<Site> {
    try {
      const dataToSend = {
        ...siteData,
        latitude: siteData.latitude.toString(), // 👈 Conversion en string
        longitude: siteData.longitude.toString(), // 👈 Conversion en string
      };
      console.log("📦 Données envoyées (create):", dataToSend);
      const response = await api.post("/sites", dataToSend);
      return response.data;
    } catch (error) {
      console.error("❌ Erreur create site:", error);
      throw error;
    }
  },

  // Mettre à jour un site
  async update(id: string, siteData: Partial<SiteFormData>): Promise<Site> {
    try {
      // Pour PATCH, on envoie seulement les champs modifiés
      const updateData: any = { ...siteData };
      
      // Convertir les nombres en strings si présents
      if (updateData.latitude !== undefined) {
        updateData.latitude = updateData.latitude.toString();
      }
      if (updateData.longitude !== undefined) {
        updateData.longitude = updateData.longitude.toString();
      }

      // Supprimer les champs undefined
      Object.keys(updateData).forEach(
        (key) => updateData[key] === undefined && delete updateData[key]
      );

      console.log("📦 Données envoyées pour mise à jour site:", updateData);
      const response = await api.patch(`/sites/${id}`, updateData);
      return response.data;
    } catch (error) {
      console.error("❌ Erreur update site:", error);
      throw error;
    }
  },

  // Supprimer un site
  async delete(id: string): Promise<void> {
    try {
      await api.delete(`/sites/${id}`);
      console.log(`✅ Site ${id} supprimé`);
    } catch (error) {
      console.error(`❌ Erreur delete site ${id}:`, error);
      throw error;
    }
  },

  // Activer/désactiver un site
  async toggleStatus(id: string, actif: boolean): Promise<Site> {
    try {
      const response = await api.patch(`/sites/${id}`, { actif });
      return response.data;
    } catch (error) {
      console.error("❌ Erreur toggleStatus site:", error);
      throw error;
    }
  },

  // Rechercher des sites
  async search(query: string): Promise<Site[]> {
    try {
      const response = await api.get(`/sites?nom=${query}&ville=${query}`);
      return extractSites(response.data);
    } catch (error) {
      console.error("❌ Erreur search sites:", error);
      throw error;
    }
  },
};
