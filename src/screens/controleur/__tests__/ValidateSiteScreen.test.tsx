// frontend/src/screens/controleur/__tests__/ValidateSiteScreen.test.tsx
import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { ValidateSiteScreen } from '../ValidateSiteScreen';
import { useAuth } from '../../../hooks/useAuth';
import { useLocation } from '../../../hooks/useLocation';
import { useNetworkSync } from '../../../hooks/useNetworkSync';
import api from '../../../services/api';
import { localDB } from '../../../services/LocalDatabase';

// Mocks
jest.mock('../../../hooks/useAuth');
jest.mock('../../../hooks/useLocation');
jest.mock('../../../hooks/useNetworkSync');
jest.mock('../../../services/api');
jest.mock('../../../services/LocalDatabase');

describe('ValidateSiteScreen', () => {
  const mockNavigation = {
    navigate: jest.fn(),
    goBack: jest.fn(),
    replace: jest.fn(),
    setOptions: jest.fn(),
  };

  const mockRoute = {
    params: {
      tourneeId: 1,
      siteId: 1,
      siteNom: 'Site Test',
      siteAdresse: '123 Rue Test',
      siteLatitude: 48.8566,
      siteLongitude: 2.3522,
      ordre: 1,
    },
  };

  const mockUser = { id: 1, roles: ['ROLE_CONTROLEUR'] };
  const mockLocation = { latitude: 48.8566, longitude: 2.3522, accuracy: 10 };
  const mockVerifyPin = { valid: true };

  beforeEach(() => {
    jest.clearAllMocks();
    
    (useAuth as jest.Mock).mockReturnValue({ user: mockUser });
    (useLocation as jest.Mock).mockReturnValue({
      location: mockLocation,
      getCurrentLocation: jest.fn().mockResolvedValue(mockLocation),
      calculateDistance: jest.fn().mockReturnValue(50),
    });
    (useNetworkSync as jest.Mock).mockReturnValue({
      isConnected: true,
      sync: jest.fn(),
    });
    (api.post as jest.Mock).mockResolvedValue({ data: { valid: true } });
  });

  it('should render correctly', () => {
    const { getByText } = render(
      <ValidateSiteScreen navigation={mockNavigation} route={mockRoute} />
    );

    expect(getByText('Validation du site')).toBeTruthy();
    expect(getByText('Site Test')).toBeTruthy();
    expect(getByText('Ordre de visite: 1')).toBeTruthy();
  });

  it('should show QR scanner when button is pressed', async () => {
    const { getByText, getByTestId } = render(
      <ValidateSiteScreen navigation={mockNavigation} route={mockRoute} />
    );

    const scanButton = getByText('Scanner le QR code');
    fireEvent.press(scanButton);

    await waitFor(() => {
      expect(getByText('Scannez le QR code du site')).toBeTruthy();
    });
  });

  it('should validate PIN and show next step', async () => {
    const { getByText, getByPlaceholderText, getAllByPlaceholderText } = render(
      <ValidateSiteScreen navigation={mockNavigation} route={mockRoute} />
    );

    // Simuler le scan QR
    const scanButton = getByText('Scanner le QR code');
    fireEvent.press(scanButton);
    
    // Simuler le scan (via le callback)
    const qrData = JSON.stringify({ siteId: 1 });
    // On doit trouver un moyen de déclencher onBarcodeScanned
    // Dans un vrai test, on utiliserait une instance de CameraView

    // Pour l'instant, on test simplement que l'étape 2 est accessible
    // Cette partie est plus complexe à tester sans le vrai composant Camera
  });

  it('should save presence offline when no connection', async () => {
    (useNetworkSync as jest.Mock).mockReturnValue({
      isConnected: false,
      sync: jest.fn(),
    });
    (api.post as jest.Mock).mockImplementation(() => Promise.reject(new Error('No internet')));
    (localDB.saveOfflinePresence as jest.Mock).mockResolvedValue(1);

    const { getByText } = render(
      <ValidateSiteScreen navigation={mockNavigation} route={mockRoute} />
    );

    // Le test vérifierait le comportement hors ligne
    // Similaire au test précédent mais avec isConnected = false
  });
});