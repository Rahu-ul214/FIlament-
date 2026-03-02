import { initializeApp } from 'firebase/app';
import { getDatabase } from 'firebase/database';

// Firebase config for project inventory-90afa
// Override any value with VITE_FIREBASE_* env vars in .env.local
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "REPLACE_WITH_YOUR_FIREBASE_API_KEY",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "inventory-90afa.firebaseapp.com",
  databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL || "https://inventory-90afa-default-rtdb.firebaseio.com/",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "inventory-90afa",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "inventory-90afa.appspot.com",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "",
};

const app = initializeApp(firebaseConfig);
export const db = getDatabase(app);

// Base URL for Cloud Functions (override with VITE_FUNCTIONS_BASE_URL env var for local dev)
export const FUNCTIONS_BASE_URL =
  import.meta.env.VITE_FUNCTIONS_BASE_URL || '';
