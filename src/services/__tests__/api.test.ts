// frontend/src/services/__tests__/api.test.ts
/// <reference types="jest" />

import api from '../api';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Mock du module AsyncStorage
jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
  clear: jest.fn(),
}));

// Déclarer fetch comme mock pour TypeScript
declare const fetch: jest.Mock;

describe('API Service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    fetch.mockClear();
  });

  describe('GET requests', () => {
    it('should make a GET request with token', async () => {
      const mockToken = 'test-token';
      (AsyncStorage.getItem as jest.Mock).mockResolvedValue(mockToken);
      
      fetch.mockResolvedValue({
        ok: true,
        json: async () => ({ data: 'test' }),
      });

      await api.get('/test');
      
      expect(fetch).toHaveBeenCalledWith(
        expect.stringContaining('/test'),
        expect.objectContaining({
          headers: expect.objectContaining({
            'Authorization': `Bearer ${mockToken}`,
          }),
        })
      );
    });

    it('should handle error response', async () => {
      (AsyncStorage.getItem as jest.Mock).mockResolvedValue(null);
      fetch.mockResolvedValue({
        ok: false,
        status: 404,
        json: async () => ({ error: 'Not found' }),
      });

      await expect(api.get('/test')).rejects.toThrow();
    });
  });

  describe('POST requests', () => {
    it('should make a POST request with data', async () => {
      (AsyncStorage.getItem as jest.Mock).mockResolvedValue('token');
      fetch.mockResolvedValue({
        ok: true,
        json: async () => ({ success: true }),
      });

      const data = { name: 'test' };
      await api.post('/test', data);
      
      expect(fetch).toHaveBeenCalledWith(
        expect.stringContaining('/test'),
        expect.objectContaining({
          method: 'POST',
          body: JSON.stringify(data),
        })
      );
    });
  });
});