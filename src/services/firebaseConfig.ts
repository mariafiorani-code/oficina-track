import { initializeApp, getApps, getApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import { getStorage } from 'firebase/storage';

// Configuração do Firebase Console:
// 1. Acesse https://console.firebase.google.com/ e crie seu projeto
// 2. Registre um app Web (</>) e cole abaixo o objeto firebaseConfig gerado
// 3. Ative Authentication (E-mail/Senha e Anônimo), Firestore Database e Storage
const firebaseConfig = {
  apiKey: "AIzaSyDemoKeyForOficinaTrackProject2026",
  authDomain: "oficina-track-extensao.firebaseapp.com",
  projectId: "oficina-track-extensao",
  storageBucket: "oficina-track-extensao.appspot.com",
  messagingSenderId: "123456789012",
  appId: "1:123456789012:web:abcdef123456789"
};

// Detecta automaticamente se credenciais reais do Firebase Console já foram configuradas
export const isFirebaseConfigured: boolean =
  Boolean(firebaseConfig.apiKey) &&
  !firebaseConfig.apiKey.includes('DemoKey') &&
  !firebaseConfig.apiKey.includes('SUA_API_KEY') &&
  !firebaseConfig.apiKey.includes('COLE_SUA');

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

export const db = getFirestore(app);
export const auth = getAuth(app);
export const storage = getStorage(app);
