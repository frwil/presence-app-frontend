// frontend/jest.setup.js
import '@testing-library/jest-native/extend-expect';
import { NativeModules } from 'react-native';

// Mock des modules Expo
jest.mock('expo-camera', () => ({
  useCameraPermissions: jest.fn(() => [true, jest.fn()]),
  CameraView: jest.fn(() => null),
}));

jest.mock('expo-location', () => ({
  requestForegroundPermissionsAsync: jest.fn(() => Promise.resolve({ status: 'granted' })),
  getCurrentPositionAsync: jest.fn(() => Promise.resolve({
    coords: { latitude: 48.8566, longitude: 2.3522, accuracy: 10 }
  })),
}));

jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn(),
  notificationAsync: jest.fn(),
  ImpactFeedbackStyle: { Medium: 'medium' },
  NotificationFeedbackType: { Success: 'success', Error: 'error' },
}));

jest.mock('expo-image-picker', () => ({
  launchCameraAsync: jest.fn(() => Promise.resolve({ canceled: false, assets: [{ uri: 'test-uri' }] })),
  MediaTypeOptions: { Images: 'images' },
}));

jest.mock('expo-image-manipulator', () => ({
  manipulateAsync: jest.fn((uri) => Promise.resolve({ uri: 'manipulated-uri', width: 1024, height: 768 })),
  SaveFormat: { JPEG: 'jpeg' },
}));

jest.mock('expo-file-system', () => ({
  documentDirectory: 'file://test/',
  getInfoAsync: jest.fn(() => Promise.resolve({ exists: true })),
  makeDirectoryAsync: jest.fn(() => Promise.resolve()),
  copyAsync: jest.fn(() => Promise.resolve()),
}));

jest.mock('expo-sqlite', () => ({
  openDatabaseSync: jest.fn(() => ({
    execAsync: jest.fn(),
    runAsync: jest.fn(() => Promise.resolve({ lastInsertRowId: 1 })),
    getAllAsync: jest.fn(() => Promise.resolve([])),
    getFirstAsync: jest.fn(() => Promise.resolve(null)),
  })),
}));

// Mock de react-native-paper
jest.mock('react-native-paper', () => ({
  Text: 'Text',
  Card: 'Card',
  Button: 'Button',
  ActivityIndicator: 'ActivityIndicator',
  TextInput: 'TextInput',
  IconButton: 'IconButton',
  HelperText: 'HelperText',
  Chip: 'Chip',
  List: { Item: 'ListItem', Icon: 'ListIcon' },
  Divider: 'Divider',
  Menu: { Item: 'MenuItem' },
  FAB: 'FAB',
  Provider: ({ children }) => children,
}));

// Mock de @react-native-community/netinfo
jest.mock('@react-native-community/netinfo', () => ({
  fetch: jest.fn(() => Promise.resolve({ isConnected: true, isInternetReachable: true })),
  addEventListener: jest.fn(() => ({ unsubscribe: jest.fn() })),
}));

// Mock de react-native-vector-icons
jest.mock('react-native-vector-icons/MaterialCommunityIcons', () => 'Icon');

// Mock de @react-navigation/native
jest.mock('@react-navigation/native', () => ({
  useFocusEffect: jest.fn((callback) => callback()),
  useNavigation: () => ({ navigate: jest.fn(), goBack: jest.fn(), replace: jest.fn() }),
  useRoute: () => ({ params: {} }),
}));

// Mock de AsyncStorage
jest.mock('@react-native-async-storage/async-storage', () => ({
  setItem: jest.fn(),
  getItem: jest.fn(),
  removeItem: jest.fn(),
}));

// Supprimer les warnings de console pendant les tests
global.console = {
  ...console,
  error: jest.fn(),
  warn: jest.fn(),
  info: jest.fn(),
};