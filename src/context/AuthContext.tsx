import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { UserProfile, UserRole } from '../types';

interface AuthContextData {
  user: UserProfile | null;
  isLoading: boolean;
  loginMechanic: (pin: string) => Promise<{ success: boolean; error?: string }>;
  loginClient: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  registerClient: (name: string, email: string, password: string, phone: string) => Promise<{ success: boolean; error?: string }>;
  signOut: () => Promise<void>;
  switchRole: () => Promise<void>;
  clientAccounts: UserProfile[];
}

const AUTH_USER_KEY = '@oficina_track_current_user';
const USERS_LIST_KEY = '@oficina_track_all_users';

export const MECHANIC_PROFILE: UserProfile = {
  id: 'mechanic_001',
  name: 'Seu Carlos',
  email: 'carlos@oficinatrack.com.br',
  role: 'mechanic',
  phone: '(11) 98888-7766',
  avatarUrl: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=400&q=80',
};

export const INITIAL_CLIENTS: UserProfile[] = [
  {
    id: 'client_001',
    name: 'Roberto Silva',
    email: 'roberto@gmail.com',
    password: '123456',
    role: 'client',
    phone: '(11) 98765-4321',
    avatarUrl: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=400&q=80',
  },
  {
    id: 'client_002',
    name: 'Marcos Oliveira',
    email: 'marcos@gmail.com',
    password: '123456',
    role: 'client',
    phone: '(11) 91234-5678',
    avatarUrl: 'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?auto=format&fit=crop&w=400&q=80',
  },
  {
    id: 'client_003',
    name: 'Camila Ramos',
    email: 'camila@gmail.com',
    password: '123456',
    role: 'client',
    phone: '(11) 99887-1122',
    avatarUrl: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=400&q=80',
  },
  {
    id: 'client_004',
    name: 'Fernando Souza',
    email: 'fernando@gmail.com',
    password: '123456',
    role: 'client',
    phone: '(11) 97766-5544',
    avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80',
  },
];

const AuthContext = createContext<AuthContextData>({} as AuthContextData);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [clientAccounts, setClientAccounts] = useState<UserProfile[]>(INITIAL_CLIENTS);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    initAuth();
  }, []);

  const initAuth = async () => {
    try {
      // Carrega ou inicializa a lista de usuários cadastrados
      const storedUsers = await AsyncStorage.getItem(USERS_LIST_KEY);
      if (storedUsers) {
        setClientAccounts(JSON.parse(storedUsers));
      } else {
        await AsyncStorage.setItem(USERS_LIST_KEY, JSON.stringify(INITIAL_CLIENTS));
      }

      // Carrega usuário da sessão anterior se houver
      const storedCurrent = await AsyncStorage.getItem(AUTH_USER_KEY);
      if (storedCurrent) {
        setUser(JSON.parse(storedCurrent));
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  const loginMechanic = async (pin: string): Promise<{ success: boolean; error?: string }> => {
    if (pin.trim() !== '12345') {
      return { success: false, error: 'PIN de acesso incorreto. O PIN correto é 12345.' };
    }
    setUser(MECHANIC_PROFILE);
    await AsyncStorage.setItem(AUTH_USER_KEY, JSON.stringify(MECHANIC_PROFILE));
    return { success: true };
  };

  const loginClient = async (email: string, password: string): Promise<{ success: boolean; error?: string }> => {
    const cleanEmail = email.trim().toLowerCase();
    const cleanPass = password.trim();

    if (!cleanEmail || !cleanPass) {
      return { success: false, error: 'Preencha o e-mail e a senha.' };
    }

    const found = clientAccounts.find(
      c => c.email.toLowerCase() === cleanEmail && (c.password === cleanPass || !c.password)
    );

    if (!found) {
      return { success: false, error: 'E-mail ou senha inválidos. Verifique suas credenciais.' };
    }

    setUser(found);
    await AsyncStorage.setItem(AUTH_USER_KEY, JSON.stringify(found));
    return { success: true };
  };

  const registerClient = async (
    name: string, 
    email: string, 
    password: string, 
    phone: string
  ): Promise<{ success: boolean; error?: string }> => {
    const cleanEmail = email.trim().toLowerCase();
    if (!name.trim() || !cleanEmail || !password.trim()) {
      return { success: false, error: 'Nome, e-mail e senha são obrigatórios.' };
    }

    // Verifica se já existe
    if (clientAccounts.some(c => c.email.toLowerCase() === cleanEmail)) {
      return { success: false, error: 'Este e-mail já está cadastrado. Faça login.' };
    }

    const newClient: UserProfile = {
      id: `client_${Date.now()}`,
      name: name.trim(),
      email: cleanEmail,
      password: password.trim(),
      phone: phone.trim() || '(11) 99999-9999',
      role: 'client',
      avatarUrl: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=400&q=80',
    };

    const updated = [...clientAccounts, newClient];
    setClientAccounts(updated);
    await AsyncStorage.setItem(USERS_LIST_KEY, JSON.stringify(updated));

    setUser(newClient);
    await AsyncStorage.setItem(AUTH_USER_KEY, JSON.stringify(newClient));
    return { success: true };
  };

  const signOut = async () => {
    setUser(null);
    await AsyncStorage.removeItem(AUTH_USER_KEY);
  };

  const switchRole = async () => {
    if (user?.role === 'mechanic') {
      const defaultClient = clientAccounts[0] || INITIAL_CLIENTS[0];
      setUser(defaultClient);
      await AsyncStorage.setItem(AUTH_USER_KEY, JSON.stringify(defaultClient));
    } else {
      setUser(MECHANIC_PROFILE);
      await AsyncStorage.setItem(AUTH_USER_KEY, JSON.stringify(MECHANIC_PROFILE));
    }
  };

  return (
    <AuthContext.Provider value={{ 
      user, 
      isLoading, 
      loginMechanic, 
      loginClient, 
      registerClient, 
      signOut, 
      switchRole,
      clientAccounts
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
