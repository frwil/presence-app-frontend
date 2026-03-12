// mobile/src/services/statsService.ts
import api from './api';

export interface DashboardStats {
  totalUsers: number;
  totalPresences: number;
  totalSites: number;
  totalTournees: number;
  usersByRole: {
    superadmin: number;
    admin: number;
    superviseur: number;
    controleur: number;
    agent: number;
  };
  presencesByStatus: {
    enAttente: number;
    validees: number;
    rejetees: number;
  };
  recentActivity: {
    date: string;
    count: number;
  }[];
}

export const statsService = {
  // Récupérer les statistiques générales
  async getDashboardStats(): Promise<DashboardStats> {
    try {
      // Version 1: Si vous avez un endpoint dédié
      // const response = await api.get('/stats/dashboard');
      // return response.data;
      
      // Version 2: Agrégation de plusieurs endpoints
      console.log('📡 Chargement des statistiques...');
      
      const [usersRes, presencesRes, sitesRes, tourneesRes] = await Promise.all([
        api.get('/users'),
        api.get('/presences'),
        api.get('/sites'),
        api.get('/tournees')
      ]);
      
      // Extraire les données selon le format API Platform
      const users = extractCollection(usersRes.data);
      const presences = extractCollection(presencesRes.data);
      const sites = extractCollection(sitesRes.data);
      const tournees = extractCollection(tourneesRes.data);
      
      // Compter les utilisateurs par rôle
      const usersByRole = {
        superadmin: users.filter((u: any) => u.roles?.includes('ROLE_SUPERADMIN')).length,
        admin: users.filter((u: any) => u.roles?.includes('ROLE_ADMIN')).length,
        superviseur: users.filter((u: any) => u.roles?.includes('ROLE_SUPERVISEUR')).length,
        controleur: users.filter((u: any) => u.roles?.includes('ROLE_CONTROLEUR')).length,
        agent: users.filter((u: any) => u.roles?.includes('ROLE_AGENT')).length,
      };
      
      // Compter les présences par statut
      const presencesByStatus = {
        enAttente: presences.filter((p: any) => p.statut === 'en_attente').length,
        validees: presences.filter((p: any) => p.statut === 'validee').length,
        rejetees: presences.filter((p: any) => p.statut === 'rejetee').length,
      };
      
      // Activité récente (7 derniers jours)
      const recentActivity = generateRecentActivity(presences);
      
      return {
        totalUsers: users.length,
        totalPresences: presences.length,
        totalSites: sites.length,
        totalTournees: tournees.length,
        usersByRole,
        presencesByStatus,
        recentActivity,
      };
    } catch (error) {
      console.error('❌ Erreur chargement statistiques:', error);
      throw error;
    }
  },
  
  // Récupérer uniquement le nombre d'utilisateurs
  async getUserCount(): Promise<number> {
    try {
      const response = await api.get('/users');
      const users = extractCollection(response.data);
      return users.length;
    } catch (error) {
      console.error('❌ Erreur comptage utilisateurs:', error);
      throw error;
    }
  },
  
  // Récupérer uniquement le nombre de présences
  async getPresenceCount(): Promise<number> {
    try {
      const response = await api.get('/presences');
      const presences = extractCollection(response.data);
      return presences.length;
    } catch (error) {
      console.error('❌ Erreur comptage présences:', error);
      throw error;
    }
  },
  
  // Récupérer uniquement le nombre de sites
  async getSiteCount(): Promise<number> {
    try {
      const response = await api.get('/sites');
      const sites = extractCollection(response.data);
      return sites.length;
    } catch (error) {
      console.error('❌ Erreur comptage sites:', error);
      throw error;
    }
  },
};

// Fonction utilitaire pour extraire les collections API Platform
const extractCollection = (data: any): any[] => {
  if (data && data['member'] && Array.isArray(data['member'])) {
    return data['member'];
  }
  if (Array.isArray(data)) {
    return data;
  }
  return [];
};

// Générer l'activité des 7 derniers jours
const generateRecentActivity = (presences: any[]): { date: string; count: number }[] => {
  const today = new Date();
  const activity = [];
  
  for (let i = 6; i >= 0; i--) {
    const date = new Date(today);
    date.setDate(date.getDate() - i);
    const dateStr = date.toISOString().split('T')[0];
    
    const count = presences.filter(p => {
      const pDate = new Date(p.dateDebut).toISOString().split('T')[0];
      return pDate === dateStr;
    }).length;
    
    activity.push({
      date: dateStr,
      count,
    });
  }
  
  return activity;
};