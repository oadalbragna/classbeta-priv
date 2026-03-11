// Firebase Configuration and Initialization (Modular SDK v10)
import { initializeApp } from 'firebase/app';
import { 
  getAuth, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut, 
  onAuthStateChanged,
  sendPasswordResetEmail
} from 'firebase/auth';
import { 
  getDatabase, 
  ref, 
  get, 
  set, 
  update, 
  remove, 
  push, 
  onValue, 
  query, 
  orderByChild, 
  equalTo,
  limitToFirst,
  startAt,
  serverTimestamp
} from 'firebase/database';
import { getStorage } from 'firebase/storage';
import { getAnalytics } from "firebase/analytics";

// Real-time Project Configuration (classedu-web-0703)
const firebaseConfig = {
  apiKey: "AIzaSyA_OMp2eGpt-dMC_wwu7988ClpM7ymjJS8",
  authDomain: "classedu-web-0703.firebaseapp.com",
  databaseURL: "https://classedu-web-0703-default-rtdb.firebaseio.com",
  projectId: "classedu-web-0703",
  storageBucket: "classedu-web-0703.firebasestorage.app",
  messagingSenderId: "928779780723",
  appId: "1:928779780723:web:f69e357641ca02e536e006",
  measurementId: "G-ETF35C0DE2"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = typeof window !== 'undefined' ? getAnalytics(app) : null;

// Initialize Services
export const auth = getAuth(app);
export const db = getDatabase(app);
export const storage = getStorage(app);

// Re-export Modular Functions for centralized access
export {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  sendPasswordResetEmail,
  ref,
  get,
  set,
  update,
  remove,
  push,
  onValue,
  query,
  orderByChild,
  equalTo,
  limitToFirst,
  startAt,
  serverTimestamp
};

console.info("Firebase: Connected to classedu-web-0703 successfully.");