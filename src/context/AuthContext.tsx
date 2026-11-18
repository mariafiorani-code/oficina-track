import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { UserProfile, UserRole } from '../types';

interface AuthContextData {
  user: UserProfile | null;
  isLoading: boolean;
  signIn: (role: UserRole) => Promise<void>;
  signOut: () => Promise<void>;
  switchRole: () => Promise<void>;
}

const AUTH_USER_KEY = '@oficina_track_user';

const MECHANIC_PROFILE: UserProfile = {
  id: 'mechanic_001',
  name: 'Seu Carlos',
  email: 'carlos.mecanica@oficinatrack.com.br',
  role: 'mechanic',
  phone: '(11) 98888-7766',
  avatarUrl: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=400&q=80',
};

const CLIENT_PROFILE: UserProfile = {
  id: 'client_001',
  name: 'Roberto Silva',
  email: 'roberto.silva@gmail.com',
  role: 'client',
  phone: '(11) 98765-4321',
  avatarUrl: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=400&q=80',
};

const AuthContext = createContext<AuthContextData>({} as AuthContextData);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadStoredUser();
  }, []);

  const loadStoredUser = async () => {
    try {
      const stored = await AsyncStorage.getItem(AUTH_USER_KEY);
      if (stored) {
        setUser(JSON.parse(stored));
      } else {
        // Inicializa como mecânico por padrão
        setUser(MECHANIC_PROFILE);
      }
    } catch {
      setUser(MECHANIC_PROFILE);
    } finally {
      setIsLoading(false);
    }
  };

  const signIn = async (role: UserRole) => {
    const profile = role === 'mechanic' ? MECHANIC_PROFILE : CLIENT_PROFILE;
    setUser(profile);
    await AsyncStorage.setItem(AUTH_USER_KEY, JSON.stringify(profile));
  };

  const signOut = async () => {
    setUser(null);
    await AsyncStorage.removeItem(AUTH_USER_KEY);
  };

  const switchRole = async () => {
    const nextRole: UserRole = user?.role === 'mechanic' ? 'client' : 'mechanic';
    await signIn(nextRole);
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, signIn, signOut, switchRole }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
