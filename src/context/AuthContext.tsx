import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInAnonymously,
  signOut as firebaseSignOut,
  updateProfile,
} from 'firebase/auth';
import { collection, doc, getDoc, getDocs, setDoc, query, where } from 'firebase/firestore';
import { auth, db, isFirebaseConfigured } from '../services/firebaseConfig';
import { notificationService } from '../services/notificationService';
import { UserProfile } from '../types';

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
};

export const INITIAL_CLIENTS: UserProfile[] = [
  {
    id: 'client_001',
    name: 'Roberto Silva',
    email: 'roberto@gmail.com',
    password: '123456',
    role: 'client',
    phone: '(11) 98765-4321',
  },
  {
    id: 'client_002',
    name: 'Marcos Oliveira',
    email: 'marcos@gmail.com',
    password: '123456',
    role: 'client',
    phone: '(11) 91234-5678',
  },
  {
    id: 'client_003',
    name: 'Camila Ramos',
    email: 'camila@gmail.com',
    password: '123456',
    role: 'client',
    phone: '(11) 99887-1122',
  },
  {
    id: 'client_004',
    name: 'Fernando Souza',
    email: 'fernando@gmail.com',
    password: '123456',
    role: 'client',
    phone: '(11) 97766-5544',
  },
];

const AuthContext = createContext<AuthContextData>({} as AuthContextData);

const saveUserToFirestore = async (profile: UserProfile) => {
  if (!isFirebaseConfigured) return;
  try {
    const { password: _omit, ...safeProfile } = profile;
    await setDoc(doc(db, 'users', profile.id), safeProfile, { merge: true });
  } catch (error) {
    console.warn('Não foi possível salvar perfil no Firestore:', error);
  }
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [clientAccounts, setClientAccounts] = useState<UserProfile[]>(INITIAL_CLIENTS);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    initAuth();
  }, []);

  const initAuth = async () => {
    try {
      // Carrega lista local de contas de clientes
      const storedUsers = await AsyncStorage.getItem(USERS_LIST_KEY);
      if (storedUsers) {
        setClientAccounts(JSON.parse(storedUsers));
      } else {
        await AsyncStorage.setItem(USERS_LIST_KEY, JSON.stringify(INITIAL_CLIENTS));
      }

      // Sincroniza clientes do Firestore se configurado
      if (isFirebaseConfigured) {
        try {
          const snap = await getDocs(query(collection(db, 'users'), where('role', '==', 'client')));
          if (!snap.empty) {
            const remoteClients = snap.docs.map(d => ({
              id: d.id,
              ...(d.data() as Omit<UserProfile, 'id'>),
            }));
            const merged = [...INITIAL_CLIENTS];
            remoteClients.forEach(rc => {
              if (!merged.some(m => m.email.toLowerCase() === rc.email.toLowerCase())) {
                merged.push(rc);
              }
            });
            setClientAccounts(merged);
          }
        } catch (err) {
          console.warn('Erro ao carregar clientes do Firestore:', err);
        }
      }

      // Restaura sessão anterior se existir
      const storedCurrent = await AsyncStorage.getItem(AUTH_USER_KEY);
      if (storedCurrent) {
        const parsed: UserProfile = JSON.parse(storedCurrent);
        setUser(parsed);
        notificationService.registerForPushNotificationsAsync(parsed);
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

    if (isFirebaseConfigured) {
      try {
        if (!auth.currentUser) {
          await signInAnonymously(auth);
        }
      } catch (err) {
        // Caso login anônimo não esteja ativado no Console, segue normalmente
        console.warn('Login anônimo Firebase opcional falhou:', err);
      }
      await saveUserToFirestore(MECHANIC_PROFILE);
    }

    setUser(MECHANIC_PROFILE);
    await AsyncStorage.setItem(AUTH_USER_KEY, JSON.stringify(MECHANIC_PROFILE));
    await notificationService.registerForPushNotificationsAsync(MECHANIC_PROFILE);
    return { success: true };
  };

  const loginClient = async (email: string, password: string): Promise<{ success: boolean; error?: string }> => {
    const cleanEmail = email.trim().toLowerCase();
    const cleanPass = password.trim();

    if (!cleanEmail || !cleanPass) {
      return { success: false, error: 'Preencha o e-mail e a senha.' };
    }

    if (isFirebaseConfigured) {
      try {
        const cred = await signInWithEmailAndPassword(auth, cleanEmail, cleanPass);
        const matchingInitial = INITIAL_CLIENTS.find(c => c.email.toLowerCase() === cleanEmail);
        const targetId = matchingInitial ? matchingInitial.id : cred.user.uid;

        let profile: UserProfile = matchingInitial || {
          id: targetId,
          name: cred.user.displayName || cleanEmail.split('@')[0],
          email: cleanEmail,
          role: 'client',
          phone: '(11) 99999-9999',
        };

        try {
          const userDoc = await getDoc(doc(db, 'users', targetId));
          if (userDoc.exists()) {
            profile = { id: targetId, ...(userDoc.data() as Omit<UserProfile, 'id'>) };
          } else {
            await saveUserToFirestore(profile);
          }
        } catch (err) {
          console.warn('Falha ao buscar perfil no Firestore:', err);
        }

        setUser(profile);
        await AsyncStorage.setItem(AUTH_USER_KEY, JSON.stringify(profile));
        await notificationService.registerForPushNotificationsAsync(profile);
        return { success: true };
      } catch (error: any) {
        const code = error?.code || '';
        const matchingInitial = INITIAL_CLIENTS.find(
          c => c.email.toLowerCase() === cleanEmail && c.password === cleanPass
        );

        // Auto-cria os clientes de teste no Firebase Auth na primeira vez que entrarem
        if (matchingInitial && (code === 'auth/user-not-found' || code === 'auth/invalid-credential')) {
          try {
            await createUserWithEmailAndPassword(auth, cleanEmail, cleanPass);
            await saveUserToFirestore(matchingInitial);
            setUser(matchingInitial);
            await AsyncStorage.setItem(AUTH_USER_KEY, JSON.stringify(matchingInitial));
            await notificationService.registerForPushNotificationsAsync(matchingInitial);
            return { success: true };
          } catch (createErr) {
            console.warn('Falha ao provisionar conta demo no Firebase Auth:', createErr);
          }
        }

        if (code === 'auth/wrong-password' || code === 'auth/invalid-credential' || code === 'auth/user-not-found') {
          return { success: false, error: 'E-mail ou senha inválidos. Verifique suas credenciais.' };
        }
        if (code === 'auth/invalid-email') {
          return { success: false, error: 'Formato de e-mail inválido.' };
        }
        // Fallback local caso Firebase Auth não esteja ativado no console ainda
        console.warn('Firebase Auth login fallback local:', code);
      }
    }

    const found = clientAccounts.find(
      c => c.email.toLowerCase() === cleanEmail && (c.password === cleanPass || !c.password)
    );

    if (!found) {
      return { success: false, error: 'E-mail ou senha inválidos. Verifique suas credenciais.' };
    }

    setUser(found);
    await AsyncStorage.setItem(AUTH_USER_KEY, JSON.stringify(found));
    await notificationService.registerForPushNotificationsAsync(found);
    return { success: true };
  };

  const registerClient = async (
    name: string,
    email: string,
    password: string,
    phone: string
  ): Promise<{ success: boolean; error?: string }> => {
    const cleanEmail = email.trim().toLowerCase();
    const cleanPass = password.trim();
    if (!name.trim() || !cleanEmail || !cleanPass) {
      return { success: false, error: 'Nome, e-mail e senha são obrigatórios.' };
    }
    if (cleanPass.length < 6) {
      return { success: false, error: 'A senha deve ter pelo menos 6 caracteres.' };
    }

    let userId = `client_${Date.now()}`;

    if (isFirebaseConfigured) {
      try {
        const cred = await createUserWithEmailAndPassword(auth, cleanEmail, cleanPass);
        userId = cred.user.uid;
        await updateProfile(cred.user, { displayName: name.trim() });
      } catch (error: any) {
        const code = error?.code || '';
        if (code === 'auth/email-already-in-use') {
          return { success: false, error: 'Este e-mail já está cadastrado. Faça login.' };
        }
        if (code === 'auth/invalid-email') {
          return { success: false, error: 'Formato de e-mail inválido.' };
        }
        if (code === 'auth/weak-password') {
          return { success: false, error: 'A senha deve ter pelo menos 6 caracteres.' };
        }
        console.warn('Firebase Auth register fallback local:', code);
      }
    } else if (clientAccounts.some(c => c.email.toLowerCase() === cleanEmail)) {
      return { success: false, error: 'Este e-mail já está cadastrado. Faça login.' };
    }

    const newClient: UserProfile = {
      id: userId,
      name: name.trim(),
      email: cleanEmail,
      password: cleanPass,
      phone: phone.trim() || '(11) 99999-9999',
      role: 'client',
    };

    await saveUserToFirestore(newClient);

    const updated = [...clientAccounts.filter(c => c.email.toLowerCase() !== cleanEmail), newClient];
    setClientAccounts(updated);
    await AsyncStorage.setItem(USERS_LIST_KEY, JSON.stringify(updated));

    setUser(newClient);
    await AsyncStorage.setItem(AUTH_USER_KEY, JSON.stringify(newClient));
    await notificationService.registerForPushNotificationsAsync(newClient);
    return { success: true };
  };

  const signOut = async () => {
    if (isFirebaseConfigured) {
      try {
        await firebaseSignOut(auth);
      } catch (e) {
        console.warn('Erro ao sair do Firebase Auth:', e);
      }
    }
    setUser(null);
    await AsyncStorage.removeItem(AUTH_USER_KEY);
  };

  const switchRole = async () => {
    if (user?.role === 'mechanic') {
      const defaultClient = clientAccounts[0] || INITIAL_CLIENTS[0];
      setUser(defaultClient);
      await AsyncStorage.setItem(AUTH_USER_KEY, JSON.stringify(defaultClient));
      await notificationService.registerForPushNotificationsAsync(defaultClient);
    } else {
      setUser(MECHANIC_PROFILE);
      await AsyncStorage.setItem(AUTH_USER_KEY, JSON.stringify(MECHANIC_PROFILE));
      await notificationService.registerForPushNotificationsAsync(MECHANIC_PROFILE);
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
