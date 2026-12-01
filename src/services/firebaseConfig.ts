import { initializeApp, getApps, getApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import * as firebaseAuth from 'firebase/auth';
import { getStorage } from 'firebase/storage';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

// Credenciais reais do projeto OficinaTrack no Firebase Console
const firebaseConfig = {
  apiKey: "AIzaSyBITkfCNVBzsIw9bL3-0iO0bIQTWpKDENs",
  authDomain: "oficina-track.firebaseapp.com",
  projectId: "oficina-track",
  storageBucket: "oficina-track.firebasestorage.app",
  messagingSenderId: "1033520300498",
  appId: "1:1033520300498:web:d2f53a9627be65d906480b",
  measurementId: "G-8ZQ0EBWFWS"
};

// Detecta automaticamente se credenciais reais do Firebase Console já foram configuradas
export const isFirebaseConfigured: boolean =
  Boolean(firebaseConfig.apiKey) &&
  !firebaseConfig.apiKey.includes('DemoKey') &&
  !firebaseConfig.apiKey.includes('SUA_API_KEY') &&
  !firebaseConfig.apiKey.includes('COLE_SUA');

const isNewApp = getApps().length === 0;
const app = isNewApp ? initializeApp(firebaseConfig) : getApp();

// Configura persistência nativa com AsyncStorage no React Native para eliminar warning do Firebase Auth
let authInstance: firebaseAuth.Auth;
const getRNPersistence = (firebaseAuth as unknown as {
  getReactNativePersistence?: (storage: typeof AsyncStorage) => firebaseAuth.Persistence;
}).getReactNativePersistence;

if (isNewApp && Platform.OS !== 'web' && typeof getRNPersistence === 'function') {
  try {
    authInstance = firebaseAuth.initializeAuth(app, {
      persistence: getRNPersistence(AsyncStorage),
    });
  } catch {
    authInstance = firebaseAuth.getAuth(app);
  }
} else {
  authInstance = firebaseAuth.getAuth(app);
}

export const db = getFirestore(app);
export const auth = authInstance;
export const storage = getStorage(app);
