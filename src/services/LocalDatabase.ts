// mobile/src/services/LocalDatabase.ts
import * as SQLite from 'expo-sqlite';
import * as FileSystem from 'expo-file-system';
import { Platform } from 'react-native';

export interface OfflineTournee {
  id?: number;
  nom: string;
  dateDebut: string;
  statut: string;
  controleurId: number;
  sites: string; // JSON string
  ordreVisite: string; // JSON string
  synced: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface OfflinePresence {
  id?: number;
  tourneeId: number;
  siteId: number;
  statut: 'present' | 'absent' | 'en_attente';
  dateArrivee: string;
  motifAbsence?: string;
  commentaire?: string;
  photoUri: string;
  latitude?: number;
  longitude?: number;
  accuracy?: number;
  distance?: number;
  geolocalisationValide?: boolean;
  pinHash?: string;
  synced: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface OfflinePhoto {
  id?: number;
  presenceId?: number;
  uri: string;
  filename: string;
  synced: boolean;
  createdAt: string;
}

export class LocalDatabase {
  private db: SQLite.SQLiteDatabase;

  constructor() {
    this.db = SQLite.openDatabaseSync('securite_presence.db');
  }

  async init(): Promise<void> {
    console.log('📀 Initialisation de la base de données locale...');
    
    // Table des tournées hors ligne
    await this.db.execAsync(`
      CREATE TABLE IF NOT EXISTS offline_tournees (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        nom TEXT NOT NULL,
        dateDebut TEXT NOT NULL,
        statut TEXT NOT NULL,
        controleurId INTEGER NOT NULL,
        sites TEXT NOT NULL,
        ordreVisite TEXT NOT NULL,
        synced INTEGER DEFAULT 0,
        createdAt TEXT NOT NULL,
        updatedAt TEXT NOT NULL
      );
    `);

    // Table des présences hors ligne
    await this.db.execAsync(`
      CREATE TABLE IF NOT EXISTS offline_presences (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        tourneeId INTEGER NOT NULL,
        siteId INTEGER NOT NULL,
        statut TEXT NOT NULL,
        dateArrivee TEXT NOT NULL,
        motifAbsence TEXT,
        commentaire TEXT,
        photoUri TEXT NOT NULL,
        latitude REAL,
        longitude REAL,
        accuracy REAL,
        distance REAL,
        geolocalisationValide INTEGER,
        pinHash TEXT,
        synced INTEGER DEFAULT 0,
        createdAt TEXT NOT NULL,
        updatedAt TEXT NOT NULL
      );
    `);

    // Table des photos hors ligne
    await this.db.execAsync(`
      CREATE TABLE IF NOT EXISTS offline_photos (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        presenceId INTEGER,
        uri TEXT NOT NULL,
        filename TEXT NOT NULL,
        synced INTEGER DEFAULT 0,
        createdAt TEXT NOT NULL
      );
    `);

    console.log('✅ Base de données locale initialisée');
  }

  // ========== TOURNÉES ==========
  async saveOfflineTournee(tournee: OfflineTournee): Promise<number> {
    const result = await this.db.runAsync(
      `INSERT INTO offline_tournees (
        nom, dateDebut, statut, controleurId, sites, ordreVisite, 
        synced, createdAt, updatedAt
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      tournee.nom,
      tournee.dateDebut,
      tournee.statut,
      tournee.controleurId,
      tournee.sites,
      tournee.ordreVisite,
      tournee.synced ? 1 : 0,
      tournee.createdAt,
      tournee.updatedAt
    );
    console.log('💾 Tournée sauvegardée localement:', result.lastInsertRowId);
    return result.lastInsertRowId;
  }

  async getOfflineTournees(): Promise<OfflineTournee[]> {
    const results = await this.db.getAllAsync(
      `SELECT * FROM offline_tournees ORDER BY dateDebut DESC`
    );
    // ✅ Correction: typage explicite du résultat
    return results.map((row: any) => ({
      id: row.id,
      nom: row.nom,
      dateDebut: row.dateDebut,
      statut: row.statut,
      controleurId: row.controleurId,
      sites: row.sites,
      ordreVisite: row.ordreVisite,
      synced: row.synced === 1,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt
    }));
  }

  async getOfflineTourneeById(id: number): Promise<OfflineTournee | null> {
    const result = await this.db.getFirstAsync(
      `SELECT * FROM offline_tournees WHERE id = ?`,
      id
    );
    if (!result) return null;
    // ✅ Correction: typage explicite du résultat
    const row = result as any;
    return {
      id: row.id,
      nom: row.nom,
      dateDebut: row.dateDebut,
      statut: row.statut,
      controleurId: row.controleurId,
      sites: row.sites,
      ordreVisite: row.ordreVisite,
      synced: row.synced === 1,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt
    };
  }

  async updateOfflineTournee(id: number, updates: Partial<OfflineTournee>): Promise<void> {
    const fields: string[] = [];
    const values: any[] = [];

    Object.entries(updates).forEach(([key, value]) => {
      if (value !== undefined) {
        fields.push(`${key} = ?`);
        if (key === 'synced') {
          values.push(value ? 1 : 0);
        } else {
          values.push(value);
        }
      }
    });

    if (fields.length === 0) return;

    values.push(id);
    await this.db.runAsync(
      `UPDATE offline_tournees SET ${fields.join(', ')}, updatedAt = ? WHERE id = ?`,
      ...values,
      new Date().toISOString(),
      id
    );
  }

  async deleteOfflineTournee(id: number): Promise<void> {
    await this.db.runAsync(`DELETE FROM offline_tournees WHERE id = ?`, id);
  }

  // ========== PRÉSENCES ==========
  async saveOfflinePresence(presence: OfflinePresence): Promise<number> {
    const result = await this.db.runAsync(
      `INSERT INTO offline_presences (
        tourneeId, siteId, statut, dateArrivee, motifAbsence, commentaire,
        photoUri, latitude, longitude, accuracy, distance, geolocalisationValide,
        pinHash, synced, createdAt, updatedAt
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      presence.tourneeId,
      presence.siteId,
      presence.statut,
      presence.dateArrivee,
      presence.motifAbsence || null,
      presence.commentaire || null,
      presence.photoUri,
      presence.latitude || null,
      presence.longitude || null,
      presence.accuracy || null,
      presence.distance || null,
      presence.geolocalisationValide ? 1 : null,
      presence.pinHash || null,
      presence.synced ? 1 : 0,
      presence.createdAt,
      presence.updatedAt
    );
    console.log('💾 Présence sauvegardée localement:', result.lastInsertRowId);
    return result.lastInsertRowId;
  }

  async getOfflinePresences(tourneeId?: number): Promise<OfflinePresence[]> {
    let query = `SELECT * FROM offline_presences`;
    const params: any[] = [];
    
    if (tourneeId) {
      query += ` WHERE tourneeId = ?`;
      params.push(tourneeId);
    }
    
    query += ` ORDER BY dateArrivee DESC`;
    
    const results = await this.db.getAllAsync(query, ...params);
    // ✅ Correction: typage explicite du résultat
    return results.map((row: any) => ({
      id: row.id,
      tourneeId: row.tourneeId,
      siteId: row.siteId,
      statut: row.statut,
      dateArrivee: row.dateArrivee,
      motifAbsence: row.motifAbsence,
      commentaire: row.commentaire,
      photoUri: row.photoUri,
      latitude: row.latitude,
      longitude: row.longitude,
      accuracy: row.accuracy,
      distance: row.distance,
      geolocalisationValide: row.geolocalisationValide === 1,
      pinHash: row.pinHash,
      synced: row.synced === 1,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt
    }));
  }

  async getOfflinePresenceBySite(tourneeId: number, siteId: number): Promise<OfflinePresence | null> {
    const result = await this.db.getFirstAsync(
      `SELECT * FROM offline_presences WHERE tourneeId = ? AND siteId = ?`,
      tourneeId,
      siteId
    );
    if (!result) return null;
    // ✅ Correction: typage explicite du résultat
    const row = result as any;
    return {
      id: row.id,
      tourneeId: row.tourneeId,
      siteId: row.siteId,
      statut: row.statut,
      dateArrivee: row.dateArrivee,
      motifAbsence: row.motifAbsence,
      commentaire: row.commentaire,
      photoUri: row.photoUri,
      latitude: row.latitude,
      longitude: row.longitude,
      accuracy: row.accuracy,
      distance: row.distance,
      geolocalisationValide: row.geolocalisationValide === 1,
      pinHash: row.pinHash,
      synced: row.synced === 1,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt
    };
  }

  async updateOfflinePresence(id: number, updates: Partial<OfflinePresence>): Promise<void> {
    const fields: string[] = [];
    const values: any[] = [];

    Object.entries(updates).forEach(([key, value]) => {
      if (value !== undefined) {
        fields.push(`${key} = ?`);
        values.push(value);
      }
    });

    if (fields.length === 0) return;

    values.push(id);
    await this.db.runAsync(
      `UPDATE offline_presences SET ${fields.join(', ')}, updatedAt = ? WHERE id = ?`,
      ...values,
      new Date().toISOString(),
      id
    );
  }

  async markPresenceSynced(id: number): Promise<void> {
    await this.db.runAsync(
      `UPDATE offline_presences SET synced = 1, updatedAt = ? WHERE id = ?`,
      new Date().toISOString(),
      id
    );
  }

  // ========== PHOTOS ==========
  async saveOfflinePhoto(photo: OfflinePhoto): Promise<number> {
    const result = await this.db.runAsync(
      `INSERT INTO offline_photos (presenceId, uri, filename, synced, createdAt)
       VALUES (?, ?, ?, ?, ?)`,
      photo.presenceId || null,
      photo.uri,
      photo.filename,
      photo.synced ? 1 : 0,
      photo.createdAt
    );
    return result.lastInsertRowId;
  }

  async getOfflinePhotos(synced: boolean = false): Promise<OfflinePhoto[]> {
    const results = await this.db.getAllAsync(
      `SELECT * FROM offline_photos WHERE synced = ? ORDER BY createdAt ASC`,
      synced ? 1 : 0
    );
    // ✅ Correction: typage explicite du résultat
    return results.map((row: any) => ({
      id: row.id,
      presenceId: row.presenceId,
      uri: row.uri,
      filename: row.filename,
      synced: row.synced === 1,
      createdAt: row.createdAt
    }));
  }

  async markPhotoSynced(id: number): Promise<void> {
    await this.db.runAsync(`UPDATE offline_photos SET synced = 1 WHERE id = ?`, id);
  }

  // ========== NETTOYAGE ==========
  async clearSyncedData(): Promise<void> {
    await this.db.runAsync(`DELETE FROM offline_tournees WHERE synced = 1`);
    await this.db.runAsync(`DELETE FROM offline_presences WHERE synced = 1`);
    await this.db.runAsync(`DELETE FROM offline_photos WHERE synced = 1`);
    console.log('🧹 Données synchronisées nettoyées');
  }

  async getSyncStats(): Promise<{
    tournees: number;
    presences: number;
    photos: number;
  }> {
    const tournees = await this.db.getFirstAsync(
      `SELECT COUNT(*) as count FROM offline_tournees WHERE synced = 0`
    );
    const presences = await this.db.getFirstAsync(
      `SELECT COUNT(*) as count FROM offline_presences WHERE synced = 0`
    );
    const photos = await this.db.getFirstAsync(
      `SELECT COUNT(*) as count FROM offline_photos WHERE synced = 0`
    );
    
    return {
      tournees: (tournees as any)?.count || 0,
      presences: (presences as any)?.count || 0,
      photos: (photos as any)?.count || 0
    };
  }
}

// Singleton
export const localDB = new LocalDatabase();