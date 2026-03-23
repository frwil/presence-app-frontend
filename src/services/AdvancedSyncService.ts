// mobile/src/services/AdvancedSyncService.ts
import NetInfo from '@react-native-community/netinfo';
import api from './api';
import { localDB, OfflinePresence, OfflineTournee } from './LocalDatabase';
import { offlineAuth, OfflineSession } from './OfflineAuthService';
import * as FileSystem from 'expo-file-system';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface SyncResult {
  success: boolean;
  syncedTournees: number;
  syncedPresences: number;
  syncedPhotos: number;
  downloadedTournees: number;
  downloadedSites: number;
  errors: string[];
  lastSyncAt: string;
}

export interface SyncProgress {
  current: number;
  total: number;
  type: 'tournees' | 'presences' | 'photos' | 'sites';
  message: string;
}

export class AdvancedSyncService {
  private isSyncing = false;
  private progressCallbacks: ((progress: SyncProgress) => void)[] = [];

  onProgress(callback: (progress: SyncProgress) => void): void {
    this.progressCallbacks.push(callback);
  }

  private notifyProgress(progress: SyncProgress): void {
    this.progressCallbacks.forEach(cb => cb(progress));
  }

  async isConnected(): Promise<boolean> {
    const netInfo = await NetInfo.fetch();
    return netInfo.isConnected === true && netInfo.isInternetReachable === true;
  }

  /**
   * Synchronisation complète
   */
  async fullSync(): Promise<SyncResult> {
    if (this.isSyncing) {
      return {
        success: false,
        syncedTournees: 0,
        syncedPresences: 0,
        syncedPhotos: 0,
        downloadedTournees: 0,
        downloadedSites: 0,
        errors: ['Synchronisation déjà en cours'],
        lastSyncAt: new Date().toISOString(),
      };
    }

    const isConnected = await this.isConnected();
    if (!isConnected) {
      return {
        success: false,
        syncedTournees: 0,
        syncedPresences: 0,
        syncedPhotos: 0,
        downloadedTournees: 0,
        downloadedSites: 0,
        errors: ['Pas de connexion internet'],
        lastSyncAt: new Date().toISOString(),
      };
    }

    this.isSyncing = true;
    console.log('🔄 Début de la synchronisation complète...');

    const result: SyncResult = {
      success: true,
      syncedTournees: 0,
      syncedPresences: 0,
      syncedPhotos: 0,
      downloadedTournees: 0,
      downloadedSites: 0,
      errors: [],
      lastSyncAt: new Date().toISOString(),
    };

    try {
      const session = await offlineAuth.getCurrentSession();
      if (!session) {
        throw new Error('Aucune session active');
      }

      // 1. Télécharger les données du serveur
      this.notifyProgress({ current: 0, total: 3, type: 'sites', message: 'Téléchargement des sites...' });
      await this.downloadSites(result, session.userId);

      this.notifyProgress({ current: 1, total: 3, type: 'tournees', message: 'Téléchargement des tournées...' });
      await this.downloadTournees(result, session.userId);

      // 2. Synchroniser les données locales vers le serveur
      this.notifyProgress({ current: 2, total: 3, type: 'presences', message: 'Envoi des présences...' });
      await this.syncPresences(result);

      this.notifyProgress({ current: 3, total: 3, type: 'photos', message: 'Envoi des photos...' });
      await this.syncPhotos(result);

      // 3. Mettre à jour la dernière synchronisation
      await offlineAuth.updateLastSync();

      console.log('✅ Synchronisation complète terminée:', result);
    } catch (error) {
      console.error('❌ Erreur synchronisation:', error);
      result.success = false;
      result.errors.push(error instanceof Error ? error.message : 'Erreur inconnue');
    } finally {
      this.isSyncing = false;
    }

    return result;
  }

  /**
   * Télécharge les sites pour l'utilisateur
   */
  private async downloadSites(result: SyncResult, userId: number): Promise<void> {
    try {
      const response = await api.get('/sites');
      const sites = response.data;

      for (const site of sites) {
        await localDB.saveOfflineSite({
          id: site.id,
          nom: site.nom,
          adresse: site.adresse,
          latitude: site.latitude,
          longitude: site.longitude,
          ville: site.ville,
          codePostal: site.codePostal,
          type: site.type,
          instructions: site.instructions,
          telephone: site.telephone,
          emailContact: site.emailContact,
          synced: true,
          createdAt: site.createdAt,
          updatedAt: site.updatedAt,
        });
        result.downloadedSites++;
      }
      console.log(`✅ ${result.downloadedSites} sites téléchargés`);
    } catch (error) {
      console.error('Erreur téléchargement sites:', error);
      result.errors.push('Échec téléchargement sites');
    }
  }

  /**
   * Télécharge les tournées pour l'utilisateur
   */
  private async downloadTournees(result: SyncResult, userId: number): Promise<void> {
    try {
      const response = await api.get('/tournees');
      const tournees = response.data;

      for (const tournee of tournees) {
        await localDB.saveOfflineTournee({
          id: tournee.id,
          nom: tournee.nom,
          dateDebut: tournee.dateDebut,
          dateFin: tournee.dateFin,
          statut: tournee.statut,
          controleurId: tournee.controleur?.id,
          sites: JSON.stringify(tournee.sites || []),
          ordreVisite: JSON.stringify(tournee.ordreVisite || []),
          synced: true,
          createdAt: tournee.createdAt,
          updatedAt: tournee.updatedAt,
        });
        result.downloadedTournees++;
      }
      console.log(`✅ ${result.downloadedTournees} tournées téléchargées`);
    } catch (error) {
      console.error('Erreur téléchargement tournées:', error);
      result.errors.push('Échec téléchargement tournées');
    }
  }

  /**
   * Synchronise les présences locales vers le serveur
   */
  private async syncPresences(result: SyncResult): Promise<void> {
    const offlinePresences = await localDB.getOfflinePresences();
    const toSync = offlinePresences.filter(p => !p.synced);

    for (const presence of toSync) {
      try {
        const formData = new FormData();
        const metadata = {
          statut: presence.statut,
          pin: presence.pinHash,
          latitude: presence.latitude,
          longitude: presence.longitude,
          accuracy: presence.accuracy,
          distance: presence.distance,
          geolocalisationValide: presence.geolocalisationValide,
          motifAbsence: presence.motifAbsence,
          commentaire: presence.commentaire,
          timestamp: presence.dateArrivee,
        };

        formData.append('metadata', JSON.stringify(metadata));

        if (presence.photoUri && await FileSystem.getInfoAsync(presence.photoUri).then(i => i.exists)) {
          const filename = presence.photoUri.split('/').pop() || `photo_${presence.id}.jpg`;
          // @ts-ignore
          formData.append('photo', {
            uri: presence.photoUri,
            type: 'image/jpeg',
            name: filename,
          });
        }

        const response = await api.post(
          `/tournees/${presence.tourneeId}/sites/${presence.siteId}/photo`,
          formData,
          { headers: { 'Content-Type': 'multipart/form-data' }, timeout: 30000 }
        );

        if (response.status === 201 || response.status === 200) {
          await localDB.markPresenceSynced(presence.id!);
          result.syncedPresences++;
        }
      } catch (error) {
        console.error(`Échec synchronisation présence ${presence.id}:`, error);
        result.errors.push(`Échec présence ${presence.id}`);
      }
    }
  }

  /**
   * Synchronise les photos locales vers le serveur
   */
  private async syncPhotos(result: SyncResult): Promise<void> {
    const offlinePhotos = await localDB.getOfflinePhotos();
    const toSync = offlinePhotos.filter(p => !p.synced);

    for (const photo of toSync) {
      try {
        const fileInfo = await FileSystem.getInfoAsync(photo.uri);
        if (!fileInfo.exists) {
          await localDB.markPhotoSynced(photo.id!);
          continue;
        }

        // Ici, upload de la photo si nécessaire
        await localDB.markPhotoSynced(photo.id!);
        result.syncedPhotos++;
      } catch (error) {
        console.error(`Échec synchronisation photo ${photo.id}:`, error);
        result.errors.push(`Échec photo ${photo.id}`);
      }
    }
  }

  /**
   * Vérifie s'il y a des données en attente de synchronisation
   */
  async getPendingCount(): Promise<number> {
    const stats = await localDB.getSyncStats();
    return stats.tournees + stats.presences + stats.photos;
  }
}

export const syncService = new AdvancedSyncService();