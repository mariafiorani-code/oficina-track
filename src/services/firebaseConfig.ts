import { initializeApp, getApps, getApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import { getStorage } from 'firebase/storage';

// Configuração padrão do Firebase.
// Substitua pelas credenciais do seu projeto no console do Firebase:
const firebaseConfig = {
  apiKey: "AIzaSyDemoKeyForOficinaTrackProject2026",
  authDomain: "oficina-track-extensao.firebaseapp.com",
  projectId: "oficina-track-extensao",
  storageBucket: "oficina-track-extensao.appspot.com",
  messagingSenderId: "123456789012",
  appId: "1:123456789012:web:abcdef123456789"
};

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

export const db = getFirestore(app);
export const auth = getAuth(app);
export const storage = getStorage(app);
