// frontend/src/services/__tests__/tourneeService.test.ts
import { tourneeService } from '../tourneeService';
import api from '../api';

jest.mock('../api');

describe('TourneeService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('getMyTournees', () => {
    it('should fetch user tournees successfully', async () => {
      const mockTournees = [
        { id: 1, nom: 'Tournée 1', statut: 'planifiee' as const },
        { id: 2, nom: 'Tournée 2', statut: 'en_cours' as const },
      ];
      
      (api.get as jest.Mock).mockResolvedValue({ data: mockTournees });

      const result = await tourneeService.getMyTournees();
      
      expect(api.get).toHaveBeenCalledWith('/tournees?order[dateDebut]=desc');
      expect(result).toEqual(mockTournees);
    });

    it('should apply filters correctly', async () => {
      (api.get as jest.Mock).mockResolvedValue({ data: [] });

      await tourneeService.getMyTournees({ statut: 'en_cours', dateDebut: '2024-01-01' });
      
      expect(api.get).toHaveBeenCalledWith(
        expect.stringContaining('statut=en_cours')
      );
      expect(api.get).toHaveBeenCalledWith(
        expect.stringContaining('date_debut=2024-01-01')
      );
    });
  });

  describe('getTourneeById', () => {
    it('should fetch tournee details', async () => {
      const mockTournee = {
        id: 1,
        nom: 'Tournée Test',
        statut: 'en_cours' as const,
        sites: [{ id: 1, nom: 'Site 1' }],
        presences: [{ id: 1, siteId: 1, statut: 'present' as const }],
      };
      
      (api.get as jest.Mock).mockResolvedValue({ data: mockTournee });

      const result = await tourneeService.getTourneeById(1);
      
      expect(api.get).toHaveBeenCalledWith('/tournees/1');
      expect(result.id).toBe(1);
    });
  });

  describe('startTournee', () => {
    it('should start a tournee', async () => {
      const location = { latitude: 48.8566, longitude: 2.3522 };
      (api.post as jest.Mock).mockResolvedValue({ data: { statut: 'en_cours' as const } });

      const result = await tourneeService.startTournee(1, location);
      
      expect(api.post).toHaveBeenCalledWith('/tournees/1/start', location);
      expect(result.statut).toBe('en_cours');
    });
  });

  describe('uploadSitePhoto', () => {
    it('should upload photo with form data', async () => {
      const photoUri = 'file://test.jpg';
      const data = {
        statut: 'present' as const,
        pin: '12345',
        timestamp: new Date().toISOString(),
      };
      
      (api.post as jest.Mock).mockResolvedValue({ 
        data: { success: true, filename: 'photo.jpg' } 
      });

      const result = await tourneeService.uploadSitePhoto(1, 2, photoUri, data);
      
      expect(api.post).toHaveBeenCalledWith(
        '/tournees/1/sites/2/photo',
        expect.any(FormData),
        expect.objectContaining({
          headers: { 'Content-Type': 'multipart/form-data' },
          timeout: 30000,
        })
      );
    });
  });

  describe('calculateProgress', () => {
    it('should calculate progress correctly', () => {
      const tournee = {
        id: 1,
        dateDebut: '2024-01-01',
        statut: 'en_cours' as const,
        controleur: { id: 1, nom: '', prenom: '' },
        createdAt: '',
        ordreVisite: [
          { siteId: 1, ordre: 1, visite: true },
          { siteId: 2, ordre: 2, visite: false },
          { siteId: 3, ordre: 3, visite: true },
          { siteId: 4, ordre: 4, visite: false },
        ],
      };

      const result = tourneeService.calculateProgress(tournee);
      
      expect(result.visited).toBe(2);
      expect(result.total).toBe(4);
      expect(result.percentage).toBe(50);
    });
  });

  describe('canControleurDelete', () => {
    it('should return true for planifiee tournee', () => {
      const tournee = {
        id: 1,
        dateDebut: '2024-01-01',
        statut: 'planifiee' as const,
        controleur: { id: 1, nom: '', prenom: '' },
        createdAt: '',
      };
      
      expect(tourneeService.canControleurDelete(tournee)).toBe(true);
    });

    it('should return false for non-planifiee tournee', () => {
      const tournee = {
        id: 1,
        dateDebut: '2024-01-01',
        statut: 'en_cours' as const,
        controleur: { id: 1, nom: '', prenom: '' },
        createdAt: '',
      };
      
      expect(tourneeService.canControleurDelete(tournee)).toBe(false);
    });
  });

  describe('canArchive', () => {
    it('should return true for terminee tournee', () => {
      const tournee = {
        id: 1,
        dateDebut: '2024-01-01',
        statut: 'terminee' as const,
        controleur: { id: 1, nom: '', prenom: '' },
        createdAt: '',
      };
      
      expect(tourneeService.canArchive(tournee)).toBe(true);
    });

    it('should return true for en_cours tournee', () => {
      const tournee = {
        id: 1,
        dateDebut: '2024-01-01',
        statut: 'en_cours' as const,
        controleur: { id: 1, nom: '', prenom: '' },
        createdAt: '',
      };
      
      expect(tourneeService.canArchive(tournee)).toBe(true);
    });

    it('should return false for planifiee tournee', () => {
      const tournee = {
        id: 1,
        dateDebut: '2024-01-01',
        statut: 'planifiee' as const,
        controleur: { id: 1, nom: '', prenom: '' },
        createdAt: '',
      };
      
      expect(tourneeService.canArchive(tournee)).toBe(false);
    });
  });
});