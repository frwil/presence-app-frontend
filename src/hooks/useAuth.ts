// mobile/src/hooks/useAuth.ts
import { useSelector, useDispatch } from 'react-redux';
import { useEffect, useState } from 'react';
import * as SecureStore from 'expo-secure-store';
import * as LocalAuthentication from 'expo-local-authentication';
import { AppDispatch, RootState } from '../store';
import { login, logout, loginWithBiometric, setBiometricEnabled, updateUser as updateUserAction } from '../store/slices/authSlice';
import { userService } from '../services/userService';
import { User } from '../types/user';

interface UseAuthReturn {
  user: User | null;
  isLoading: boolean;
  error: string | null;
  isBiometricEnabled: boolean;
  login: (email: string, password: string) => Promise<any>;
  logout: () => Promise<void>;
  loginWithBiometric: () => Promise<any>;
  toggleBiometric: (enabled: boolean) => void;
  checkBiometricAvailability: () => Promise<boolean>;
  updateUser: (userData: Partial<User>) => Promise<User | null>; // ✅ Nouvelle fonction
}

export const useAuth = (): UseAuthReturn => {
  const dispatch = useDispatch<AppDispatch>();
  const { user, isLoading, error, isBiometricEnabled } = useSelector(
    (state: RootState) => state.auth
  );

  const [biometricAvailable, setBiometricAvailable] = useState(false);

  useEffect(() => {
    checkBiometricSupport();
  }, []);

  const checkBiometricSupport = async () => {
    try {
      const compatible = await LocalAuthentication.hasHardwareAsync();
      const enrolled = await LocalAuthentication.isEnrolledAsync();
      setBiometricAvailable(compatible && enrolled);
    } catch (error) {
      console.error('Erreur vérification biométrie:', error);
      setBiometricAvailable(false);
    }
  };

  const handleLogin = async (email: string, password: string) => {
    try {
      const result = await dispatch(login({ email, password })).unwrap();
      return result;
    } catch (error) {
      throw error;
    }
  };

  const handleLogout = async () => {
    try {
      await dispatch(logout()).unwrap();
      await SecureStore.deleteItemAsync('authToken');
    } catch (error) {
      console.error('Erreur déconnexion:', error);
    }
  };

  const handleBiometricLogin = async () => {
    try {
      const result = await dispatch(loginWithBiometric()).unwrap();
      return result;
    } catch (error) {
      throw error;
    }
  };

  const handleToggleBiometric = (enabled: boolean) => {
    dispatch(setBiometricEnabled(enabled));
    if (enabled) {
      SecureStore.setItemAsync('biometricEnabled', 'true');
    } else {
      SecureStore.deleteItemAsync('biometricEnabled');
    }
  };

  const checkBiometricAvailability = async (): Promise<boolean> => {
    await checkBiometricSupport();
    return biometricAvailable;
  };

  // ✅ Nouvelle fonction pour mettre à jour le profil
  const handleUpdateUser = async (userData: Partial<User>): Promise<User | null> => {
    if (!user?.id) return null;
    
    try {
      const updatedUser = await userService.update(user.id, userData);
      dispatch(updateUserAction(updatedUser));
      return updatedUser;
    } catch (error) {
      console.error('Erreur mise à jour utilisateur:', error);
      throw error;
    }
  };

  return {
    user,
    isLoading,
    error,
    isBiometricEnabled,
    login: handleLogin,
    logout: handleLogout,
    loginWithBiometric: handleBiometricLogin,
    toggleBiometric: handleToggleBiometric,
    checkBiometricAvailability,
    updateUser: handleUpdateUser, 
  };
};