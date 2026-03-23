// mobile/src/services/LocalDatabase.ts
import * as SQLite from 'expo-sqlite';
import * as FileSystem from 'expo-file-system';
import { Platform } from 'react-native';

export interface OfflineTournee {
  id?: number;
  nom: string;
  dateDebut: string;
  dateFin?: string; // ✅ Rendre optionnel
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

export interface OfflineSite {
  id?: number;
  nom: string;
  adresse: string;
  latitude: number;
  longitude: number;
  ville?: string;
  codePostal?: string;
  type?: string;
  instructions?: string;
  telephone?: string;
  emailContact?: string;
  synced: boolean;
  createdAt: string;
  updatedAt: string;
}

// ✅ Ajout de l'interface OfflineUser
export interface OfflineUser {
  id?: number;
  email: string;
  passwordHash: string;
  nom: string;
  prenom: string;
  roles: string; // JSON string
  token: string;
  refreshToken: string;
  expiresAt: string;
  lastLogin: string;
  synced: boolean;
  createdAt: string;
  updatedAt: string;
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
        dateFin TEXT,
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

    // Table des sites hors ligne
    await this.db.execAsync(`
      CREATE TABLE IF NOT EXISTS offline_sites (
        id INTEGER PRIMARY KEY,
        nom TEXT NOT NULL,
        adresse TEXT NOT NULL,
        latitude REAL NOT NULL,
        longitude REAL NOT NULL,
        ville TEXT,
        codePostal TEXT,
        type TEXT,
        instructions TEXT,
        telephone TEXT,
        emailContact TEXT,
        synced INTEGER DEFAULT 0,
        createdAt TEXT NOT NULL,
        updatedAt TEXT NOT NULL
      );
    `);

    // ✅ Table des utilisateurs hors ligne (credentials en cache)
    await this.db.execAsync(`
      CREATE TABLE IF NOT EXISTS offline_users (
        id INTEGER PRIMARY KEY,
        email TEXT NOT NULL UNIQUE,
        passwordHash TEXT NOT NULL,
        nom TEXT NOT NULL,
        prenom TEXT NOT NULL,
        roles TEXT NOT NULL,
        token TEXT NOT NULL,
        refreshToken TEXT NOT NULL,
        expiresAt TEXT NOT NULL,
        lastLogin TEXT NOT NULL,
        synced INTEGER DEFAULT 0,
        createdAt TEXT NOT NULL,
        updatedAt TEXT NOT NULL
      );
    `);

    console.log('✅ Base de données locale initialisée');
  }

  // ========== UTILISATEURS ==========
  async saveOfflineUser(user: OfflineUser): Promise<number> {
    const result = await this.db.runAsync(
      `INSERT OR REPLACE INTO offline_users (
        id, email, passwordHash, nom, prenom, roles, token, refreshToken,
        expiresAt, lastLogin, synced, createdAt, updatedAt
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      user.id || null,
      user.email,
      user.passwordHash,
      user.nom,
      user.prenom,
      user.roles,
      user.token,
      user.refreshToken,
      user.expiresAt,
      user.lastLogin,
      user.synced ? 1 : 0,
      user.createdAt,
      user.updatedAt
    );
    console.log('💾 Utilisateur sauvegardé localement:', result.lastInsertRowId);
    return result.lastInsertRowId;
  }

  async getOfflineUserByEmail(email: string): Promise<OfflineUser | null> {
    const result = await this.db.getFirstAsync(
      `SELECT * FROM offline_users WHERE email = ?`,
      email
    );
    if (!result) return null;
    const row = result as any;
    return {
      id: row.id,
      email: row.email,
      passwordHash: row.passwordHash,
      nom: row.nom,
      prenom: row.prenom,
      roles: row.roles,
      token: row.token,
      refreshToken: row.refreshToken,
      expiresAt: row.expiresAt,
      lastLogin: row.lastLogin,
      synced: row.synced === 1,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }

  async getOfflineUserById(id: number): Promise<OfflineUser | null> {
    const result = await this.db.getFirstAsync(
      `SELECT * FROM offline_users WHERE id = ?`,
      id
    );
    if (!result) return null;
    const row = result as any;
    return {
      id: row.id,
      email: row.email,
      passwordHash: row.passwordHash,
      nom: row.nom,
      prenom: row.prenom,
      roles: row.roles,
      token: row.token,
      refreshToken: row.refreshToken,
      expiresAt: row.expiresAt,
      lastLogin: row.lastLogin,
      synced: row.synced === 1,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }

  async getAllOfflineUsers(): Promise<OfflineUser[]> {
    const results = await this.db.getAllAsync(
      `SELECT * FROM offline_users ORDER BY lastLogin DESC`
    );
    return results.map((row: any) => ({
      id: row.id,
      email: row.email,
      passwordHash: row.passwordHash,
      nom: row.nom,
      prenom: row.prenom,
      roles: row.roles,
      token: row.token,
      refreshToken: row.refreshToken,
      expiresAt: row.expiresAt,
      lastLogin: row.lastLogin,
      synced: row.synced === 1,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    }));
  }

  async updateOfflineUser(id: number, updates: Partial<OfflineUser>): Promise<void> {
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
      `UPDATE offline_users SET ${fields.join(', ')}, updatedAt = ? WHERE id = ?`,
      ...values,
      new Date().toISOString(),
      id
    );
  }

  async deleteOfflineUser(id: number): Promise<void> {
    await this.db.runAsync(`DELETE FROM offline_users WHERE id = ?`, id);
  }

  // ========== TOURNÉES ==========
  async saveOfflineTournee(tournee: OfflineTournee): Promise<number> {
    const result = await this.db.runAsync(
      `INSERT INTO offline_tournees (
        nom, dateDebut, dateFin, statut, controleurId, sites, ordreVisite, 
        synced, createdAt, updatedAt
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      tournee.nom,
      tournee.dateDebut,
      tournee.dateFin || null,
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
    return results.map((row: any) => ({
      id: row.id,
      nom: row.nom,
      dateDebut: row.dateDebut,
      dateFin: row.dateFin,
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
    const row = result as any;
    return {
      id: row.id,
      nom: row.nom,
      dateDebut: row.dateDebut,
      dateFin: row.dateFin,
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

  // ========== SITES ==========
  async saveOfflineSite(site: OfflineSite): Promise<number> {
    const result = await this.db.runAsync(
      `INSERT OR REPLACE INTO offline_sites (
        id, nom, adresse, latitude, longitude, ville, codePostal,
        type, instructions, telephone, emailContact, synced, createdAt, updatedAt
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      site.id || null,
      site.nom,
      site.adresse,
      site.latitude,
      site.longitude,
      site.ville || null,
      site.codePostal || null,
      site.type || null,
      site.instructions || null,
      site.telephone || null,
      site.emailContact || null,
      site.synced ? 1 : 0,
      site.createdAt,
      site.updatedAt
    );
    return result.lastInsertRowId;
  }

  async getOfflineSites(): Promise<OfflineSite[]> {
    const results = await this.db.getAllAsync(`SELECT * FROM offline_sites ORDER BY nom ASC`);
    return results.map((row: any) => ({
      id: row.id,
      nom: row.nom,
      adresse: row.adresse,
      latitude: row.latitude,
      longitude: row.longitude,
      ville: row.ville,
      codePostal: row.codePostal,
      type: row.type,
      instructions: row.instructions,
      telephone: row.telephone,
      emailContact: row.emailContact,
      synced: row.synced === 1,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    }));
  }

  async getOfflineSiteById(id: number): Promise<OfflineSite | null> {
    const result = await this.db.getFirstAsync(`SELECT * FROM offline_sites WHERE id = ?`, id);
    if (!result) return null;
    const row = result as any;
    return {
      id: row.id,
      nom: row.nom,
      adresse: row.adresse,
      latitude: row.latitude,
      longitude: row.longitude,
      ville: row.ville,
      codePostal: row.codePostal,
      type: row.type,
      instructions: row.instructions,
      telephone: row.telephone,
      emailContact: row.emailContact,
      synced: row.synced === 1,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }

  // ========== NETTOYAGE ==========
  async clearSyncedData(): Promise<void> {
    await this.db.runAsync(`DELETE FROM offline_tournees WHERE synced = 1`);
    await this.db.runAsync(`DELETE FROM offline_presences WHERE synced = 1`);
    await this.db.runAsync(`DELETE FROM offline_photos WHERE synced = 1`);
    await this.db.runAsync(`DELETE FROM offline_sites WHERE synced = 1`);
    console.log('🧹 Données synchronisées nettoyées');
  }

  async getSyncStats(): Promise<{
    tournees: number;
    presences: number;
    photos: number;
    sites: number;
    users: number;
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
    const sites = await this.db.getFirstAsync(
      `SELECT COUNT(*) as count FROM offline_sites WHERE synced = 0`
    );
    const users = await this.db.getFirstAsync(
      `SELECT COUNT(*) as count FROM offline_users WHERE synced = 0`
    );
    
    return {
      tournees: (tournees as any)?.count || 0,
      presences: (presences as any)?.count || 0,
      photos: (photos as any)?.count || 0,
      sites: (sites as any)?.count || 0,
      users: (users as any)?.count || 0,
    };
  }
}

// Singleton
export const localDB = new LocalDatabase();