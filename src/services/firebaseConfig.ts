import { initializeApp, getApps, getApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import { getStorage } from 'firebase/storage';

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

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

export const db = getFirestore(app);
export const auth = getAuth(app);
export const storage = getStorage(app);
