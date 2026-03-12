// mobile/src/services/userService.ts
import api from "./api";

export interface User {
  id: string;
  email: string;
  nom: string;
  prenom: string;
  telephone?: string;
  roles: string[];
  isActive: boolean;
  createdAt?: string | null;
  lastLogin?: string | null;
  pinCode?: string;
  superviseur?: {
    id: string;
    nom: string;
    prenom: string;
  };
}

export interface UserFormData {
  email: string;
  nom: string;
  prenom: string;
  telephone: string;
  password: string;
  roles: string[];
  isActive: boolean;
}

// Hiérarchie des rôles (plus le nombre est élevé, plus le rôle est élevé)
const ROLE_HIERARCHY: Record<string, number> = {
  ROLE_SUPERADMIN: 100,
  ROLE_ADMIN: 80,
  ROLE_SUPERVISEUR: 60,
  ROLE_CONTROLEUR: 40,
  ROLE_AGENT: 20,
};

/**
 * Extrait et normalise les utilisateurs de la réponse API Platform
 */
const extractUsers = (response: any): User[] => {
  console.log("🔍 Extraction des utilisateurs...");

  // Format API Platform (avec member)
  if (response && response["member"] && Array.isArray(response["member"])) {
    console.log(
      "✅ Format API Platform détecté,",
      response["member"].length,
      "utilisateurs"
    );

    return response["member"].map((user: any) => ({
      id: user.id,
      email: user.email || "",
      nom: user.nom || "",
      prenom: user.prenom || "",
      telephone: user.telephone || "",
      roles: user.roles || ["ROLE_AGENT"],
      isActive: user.isActive ?? true,
      createdAt: user.createdAt || user.created_at || null,
      lastLogin: user.lastLogin || user.last_login || null,
    }));
  }

  // Format tableau simple
  if (Array.isArray(response)) {
    return response.map((user: any) => ({
      id: user.id,
      email: user.email || "",
      nom: user.nom || "",
      prenom: user.prenom || "",
      telephone: user.telephone || "",
      roles: user.roles || ["ROLE_AGENT"],
      isActive: user.isActive ?? true,
      createdAt: user.createdAt || user.created_at || null,
      lastLogin: user.lastLogin || user.last_login || null,
    }));
  }

  console.warn("⚠️ Format de réponse non reconnu:", response);
  return [];
};

/**
 * Service pour la gestion des utilisateurs
 */
export const userService = {
  /**
   * Récupère les utilisateurs selon la hiérarchie des rôles
   * @param currentUserRoles - Rôles de l'utilisateur connecté
   */
  async getUsersByHierarchy(currentUserRoles: string[]): Promise<User[]> {
    try {
      const currentUserLevel = Math.max(
        ...currentUserRoles.map((role) => ROLE_HIERARCHY[role] || 0)
      );

      const response = await api.get("/users");
      const allUsers = extractUsers(response.data);

      return allUsers.filter((user) => {
        const userLevel = Math.max(
          ...(user.roles || ["ROLE_AGENT"]).map(
            (role) => ROLE_HIERARCHY[role] || 0
          )
        );
        return userLevel <= currentUserLevel;
      });
    } catch (error) {
      console.error("❌ Erreur getUsersByHierarchy:", error);
      throw error;
    }
  },

  /**
   * Récupère tous les utilisateurs (pour superadmin uniquement)
   */
  async getAll(): Promise<User[]> {
    try {
      const response = await api.get("/users");
      return extractUsers(response.data);
    } catch (error) {
      console.error("❌ Erreur getAll:", error);
      throw error;
    }
  },

  /**
   * Récupère un utilisateur par son ID
   * @param id - ID de l'utilisateur
   */
  async getById(id: string): Promise<User> {
    try {
      const response = await api.get(`/users/${id}`);
      const user = response.data;

      return {
        id: user.id,
        email: user.email || "",
        nom: user.nom || "",
        prenom: user.prenom || "",
        telephone: user.telephone || "",
        roles: user.roles || ["ROLE_AGENT"],
        isActive: user.isActive ?? true,
        createdAt: user.createdAt || user.created_at || null,
        lastLogin: user.lastLogin || user.last_login || null,
      };
    } catch (error) {
      console.error(`❌ Erreur getById pour l'ID ${id}:`, error);
      throw error;
    }
  },

  /**
   * Crée un nouvel utilisateur
   * @param userData - Données du formulaire
   */
  async create(userData: UserFormData): Promise<User> {
    try {
      const response = await api.post("/users", {
        email: userData.email,
        nom: userData.nom,
        prenom: userData.prenom,
        telephone: userData.telephone,
        password: userData.password,
        roles: userData.roles,
        isActive: userData.isActive,
      });
      return response.data;
    } catch (error) {
      console.error("❌ Erreur create:", error);
      throw error;
    }
  },

  /**
   * Met à jour un utilisateur existant
   * @param id - ID de l'utilisateur
   * @param userData - Données à mettre à jour
   */
  async update(id: string, userData: Partial<UserFormData>): Promise<User> {
    try {
      // Construction des données à envoyer (sans le mot de passe)
      const updateData: any = {
        email: userData.email,
        nom: userData.nom,
        prenom: userData.prenom,
        telephone: userData.telephone,
        roles: userData.roles,
        isActive: userData.isActive,
      };

      // Supprimer les champs undefined
      Object.keys(updateData).forEach(
        (key) => updateData[key] === undefined && delete updateData[key]
      );

      console.log(
        "📦 Données envoyées pour mise à jour (sans mot de passe):",
        updateData
      );

      // Tentative avec PUT d'abord
      const response = await api.patch(`/users/${id}`, updateData);
      return response.data;
    } catch (error: any) {
      console.error("❌ Erreur update:", error.response?.data);

      // Si l'erreur est 405 (Method Not Allowed) ou 500 liée au mot de passe
      if (
        error.response?.status === 405 ||
        (error.response?.status === 500 &&
          error.response?.data?.detail?.includes("password"))
      ) {
        console.log("⚠️ Tentative avec une approche alternative...");

        // Récupérer l'utilisateur existant
        const existingUser = await this.getById(id);

        // Reconstruire les données avec les valeurs existantes
        const fullData = {
          email: userData.email ?? existingUser.email,
          nom: userData.nom ?? existingUser.nom,
          prenom: userData.prenom ?? existingUser.prenom,
          telephone: userData.telephone ?? existingUser.telephone ?? "",
          roles: userData.roles ?? existingUser.roles,
          isActive: userData.isActive ?? existingUser.isActive,
        };

        console.log("📦 Tentative avec données complètes:", fullData);

        const retryResponse = await api.put(`/users/${id}`, fullData);
        return retryResponse.data;
      }

      throw error;
    }
  },

  /**
   * Change le mot de passe d'un utilisateur
   * @param id - ID de l'utilisateur
   * @param newPassword - Nouveau mot de passe
   */
  async changePassword(id: string, newPassword: string): Promise<User> {
    try {
      const response = await api.patch(`/users/${id}`, {
        password: newPassword,
      });
      return response.data;
    } catch (error) {
      console.error("❌ Erreur changePassword:", error);
      throw error;
    }
  },

  /**
   * Supprime un utilisateur
   * @param id - ID de l'utilisateur
   */
  async delete(id: string): Promise<void> {
    try {
      await api.delete(`/users/${id}`);
      console.log(`✅ Utilisateur ${id} supprimé`);
    } catch (error) {
      console.error(`❌ Erreur delete pour l'ID ${id}:`, error);
      throw error;
    }
  },

  /**
   * Active ou désactive un utilisateur
   * @param id - ID de l'utilisateur
   * @param actif - Nouveau statut
   */
  async toggleStatus(id: string, actif: boolean): Promise<User> {
    try {
      const response = await api.patch(`/users/${id}`, { actif });
      return response.data;
    } catch (error) {
      console.error(`❌ Erreur toggleStatus pour l'ID ${id}:`, error);
      throw error;
    }
  },

  /**
   * Recherche des utilisateurs par critères
   * @param criteria - Critères de recherche
   */
  async search(criteria: {
    email?: string;
    nom?: string;
    prenom?: string;
    role?: string;
    actif?: boolean;
  }): Promise<User[]> {
    try {
      const params = new URLSearchParams();
      Object.entries(criteria).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          params.append(key, String(value));
        }
      });

      const response = await api.get(`/users?${params.toString()}`);
      return extractUsers(response.data);
    } catch (error) {
      console.error("❌ Erreur search:", error);
      throw error;
    }
  },

  /**
   * Récupère le PIN d'un utilisateur (superadmin uniquement)
   */
  async getPin(id: string): Promise<{ pinCode: string }> {
    try {
      const response = await api.get(`/users/${id}/pin`);
      return response.data;
    } catch (error) {
      console.error("❌ Erreur getPin:", error);
      throw error;
    }
  },

  /**
   * Régénère le PIN d'un utilisateur (superadmin uniquement)
   */
  async regeneratePin(id: string): Promise<{ pinCode: string }> {
    try {
      const response = await api.post(`/users/${id}/regenerate-pin`);
      return response.data;
    } catch (error) {
      console.error("❌ Erreur regeneratePin:", error);
      throw error;
    }
  },
};

// Export de la hiérarchie pour utilisation ailleurs si nécessaire
export { ROLE_HIERARCHY };
