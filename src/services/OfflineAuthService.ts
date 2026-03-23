// mobile/src/services/OfflineAuthService.ts
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';

export interface CachedCredentials {
  email: string;
  passwordHash: string;
  userId: number;
  roles: string[];
  token: string;
  refreshToken: string;
  expiresAt: string;
  lastLogin: string;
}

export interface OfflineSession {
  userId: number;
  email: string;
  roles: string[];
  loggedInAt: string;
  lastSyncAt: string;
}

export class OfflineAuthService {
  private static readonly CACHE_KEY = '@offline_credentials';
  private static readonly SESSION_KEY = '@offline_session';

  /**
   * Sauvegarde les identifiants en local pour la connexion hors ligne
   */
  async cacheCredentials(credentials: CachedCredentials): Promise<void> {
    try {
      const existing = await this.getCachedCredentials();
      const updated = [...(existing || []), credentials];
      await AsyncStorage.setItem(OfflineAuthService.CACHE_KEY, JSON.stringify(updated));
      console.log('✅ Identifiants mis en cache');
    } catch (error) {
      console.error('❌ Erreur lors du cache des identifiants:', error);
    }
  }

  /**
   * Récupère les identifiants en cache
   */
  async getCachedCredentials(): Promise<CachedCredentials[]> {
    try {
      const data = await AsyncStorage.getItem(OfflineAuthService.CACHE_KEY);
      return data ? JSON.parse(data) : [];
    } catch (error) {
      console.error('❌ Erreur lors de la récupération des identifiants:', error);
      return [];
    }
  }

  /**
   * Tente de se connecter hors ligne
   */
  async offlineLogin(email: string, password: string): Promise<OfflineSession | null> {
    const credentials = await this.getCachedCredentials();
    const passwordHash = await Crypto.digestStringAsync(
      Crypto.CryptoDigestAlgorithm.SHA256,
      password
    );

    const match = credentials.find(
      cred => cred.email === email && cred.passwordHash === passwordHash
    );

    if (match) {
      const session: OfflineSession = {
        userId: match.userId,
        email: match.email,
        roles: match.roles,
        loggedInAt: new Date().toISOString(),
        lastSyncAt: new Date().toISOString(),
      };
      await AsyncStorage.setItem(OfflineAuthService.SESSION_KEY, JSON.stringify(session));
      console.log('✅ Connexion hors ligne réussie');
      return session;
    }

    console.log('❌ Échec de la connexion hors ligne');
    return null;
  }

  /**
   * Récupère la session en cours
   */
  async getCurrentSession(): Promise<OfflineSession | null> {
    try {
      const data = await AsyncStorage.getItem(OfflineAuthService.SESSION_KEY);
      return data ? JSON.parse(data) : null;
    } catch (error) {
      return null;
    }
  }

  /**
   * Déconnecte l'utilisateur
   */
  async logout(): Promise<void> {
    await AsyncStorage.removeItem(OfflineAuthService.SESSION_KEY);
    console.log('👋 Utilisateur déconnecté');
  }

  /**
   * Met à jour la date de dernière synchronisation
   */
  async updateLastSync(): Promise<void> {
    const session = await this.getCurrentSession();
    if (session) {
      session.lastSyncAt = new Date().toISOString();
      await AsyncStorage.setItem(OfflineAuthService.SESSION_KEY, JSON.stringify(session));
    }
  }

  /**
   * Supprime les identifiants d'un utilisateur
   */
  async removeCachedCredentials(userId: number): Promise<void> {
    const credentials = await this.getCachedCredentials();
    const filtered = credentials.filter(cred => cred.userId !== userId);
    await AsyncStorage.setItem(OfflineAuthService.CACHE_KEY, JSON.stringify(filtered));
  }
}

export const offlineAuth = new OfflineAuthService();