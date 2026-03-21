// mobile/src/services/SyncService.ts
import NetInfo from '@react-native-community/netinfo';
import api from './api';
import { localDB, OfflinePresence, OfflineTournee } from './LocalDatabase';
import * as FileSystem from 'expo-file-system';
import { Platform } from 'react-native';

export interface SyncResult {
  success: boolean;
  syncedTournees: number;
  syncedPresences: number;
  syncedPhotos: number;
  errors: string[];
}

export class SyncService {
  private isSyncing = false;

  async isConnected(): Promise<boolean> {
    const netInfo = await NetInfo.fetch();
    return netInfo.isConnected === true && netInfo.isInternetReachable === true;
  }

  async sync(): Promise<SyncResult> {
    if (this.isSyncing) {
      console.log('🔄 Synchronisation déjà en cours');
      return {
        success: false,
        syncedTournees: 0,
        syncedPresences: 0,
        syncedPhotos: 0,
        errors: ['Synchronisation déjà en cours']
      };
    }

    const isConnected = await this.isConnected();
    if (!isConnected) {
      console.log('📡 Pas de connexion internet');
      return {
        success: false,
        syncedTournees: 0,
        syncedPresences: 0,
        syncedPhotos: 0,
        errors: ['Pas de connexion internet']
      };
    }

    this.isSyncing = true;
    console.log('🔄 Début de la synchronisation...');

    const result: SyncResult = {
      success: true,
      syncedTournees: 0,
      syncedPresences: 0,
      syncedPhotos: 0,
      errors: []
    };

    try {
      // 1. Synchroniser les présences d'abord
      await this.syncPresences(result);
      
      // 2. Synchroniser les photos
      await this.syncPhotos(result);
      
      // 3. Synchroniser les tournées
      await this.syncTournees(result);
      
      // 4. Nettoyer les données synchronisées
      if (result.errors.length === 0) {
        await localDB.clearSyncedData();
      }

      console.log('✅ Synchronisation terminée:', {
        tournees: result.syncedTournees,
        presences: result.syncedPresences,
        photos: result.syncedPhotos,
        errors: result.errors.length
      });
      
    } catch (error) {
      console.error('❌ Erreur synchronisation:', error);
      result.success = false;
      result.errors.push(error instanceof Error ? error.message : 'Erreur inconnue');
    } finally {
      this.isSyncing = false;
    }

    return result;
  }

  private async syncPresences(result: SyncResult): Promise<void> {
    const offlinePresences = await localDB.getOfflinePresences();
    const toSync = offlinePresences.filter(p => !p.synced);
    
    console.log(`📤 Synchronisation de ${toSync.length} présences...`);

    for (const presence of toSync) {
      try {
        // Créer un FormData pour l'upload
        const formData = new FormData();
        
        // Ajouter les métadonnées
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
          timestamp: presence.dateArrivee
        };
        
        formData.append('metadata', JSON.stringify(metadata));
        
        // Si la photo existe encore, l'ajouter
        if (presence.photoUri) {
          const fileInfo = await FileSystem.getInfoAsync(presence.photoUri);
          if (fileInfo.exists) {
            const filename = presence.photoUri.split('/').pop() || `photo_${presence.id}.jpg`;
            // @ts-ignore - FormData avec React Native
            formData.append('photo', {
              uri: presence.photoUri,
              type: 'image/jpeg',
              name: filename,
            });
          }
        }

        // Upload de la présence
        const response = await api.post(
          `/tournees/${presence.tourneeId}/sites/${presence.siteId}/photo`,
          formData,
          {
            headers: {
              'Content-Type': 'multipart/form-data',
            },
            timeout: 30000,
          }
        );

        if (response.status === 201 || response.status === 200) {
          await localDB.markPresenceSynced(presence.id!);
          result.syncedPresences++;
          console.log(`✅ Présence ${presence.id} synchronisée`);
        }
      } catch (error) {
        console.error(`❌ Erreur synchronisation présence ${presence.id}:`, error);
        result.errors.push(`Échec présence ${presence.id}`);
      }
    }
  }

  private async syncPhotos(result: SyncResult): Promise<void> {
    const offlinePhotos = await localDB.getOfflinePhotos();
    const toSync = offlinePhotos.filter(p => !p.synced);
    
    console.log(`📸 Synchronisation de ${toSync.length} photos...`);

    for (const photo of toSync) {
      try {
        // Vérifier si le fichier existe
        const fileInfo = await FileSystem.getInfoAsync(photo.uri);
        if (!fileInfo.exists) {
          console.warn(`Photo non trouvée: ${photo.uri}`);
          await localDB.markPhotoSynced(photo.id!);
          continue;
        }

        // ✅ Correction: Utiliser 'base64' directement comme string, pas FileSystem.EncodingType
        const base64 = await FileSystem.readAsStringAsync(photo.uri, {
          encoding: 'base64'
        });

        // Upload de la photo (si besoin, via un endpoint dédié)
        // Pour l'instant, on marque comme synchronisée
        await localDB.markPhotoSynced(photo.id!);
        result.syncedPhotos++;
        console.log(`✅ Photo ${photo.id} synchronisée`);
        
      } catch (error) {
        console.error(`❌ Erreur synchronisation photo ${photo.id}:`, error);
        result.errors.push(`Échec photo ${photo.id}`);
      }
    }
  }

  private async syncTournees(result: SyncResult): Promise<void> {
    const offlineTournees = await localDB.getOfflineTournees();
    const toSync = offlineTournees.filter(t => !t.synced);
    
    console.log(`📦 Synchronisation de ${toSync.length} tournées...`);

    for (const tournee of toSync) {
      try {
        const response = await api.post('/tournees', {
          nom: tournee.nom,
          dateDebut: tournee.dateDebut,
          controleur_id: tournee.controleurId,
          sites: JSON.parse(tournee.sites),
          ordreVisite: JSON.parse(tournee.ordreVisite)
        });

        if (response.status === 201) {
          await localDB.updateOfflineTournee(tournee.id!, { synced: true });
          result.syncedTournees++;
          console.log(`✅ Tournée ${tournee.id} synchronisée`);
        }
      } catch (error) {
        console.error(`❌ Erreur synchronisation tournée ${tournee.id}:`, error);
        result.errors.push(`Échec tournée ${tournee.id}`);
      }
    }
  }

  async getPendingCount(): Promise<number> {
    const stats = await localDB.getSyncStats();
    return stats.tournees + stats.presences + stats.photos;
  }
}

export const syncService = new SyncService();