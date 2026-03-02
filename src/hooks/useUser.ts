import { useState, useEffect } from 'react';
import { ref, set, onDisconnect } from 'firebase/database';
import { db } from '../firebase';
import type { UserPresence } from '../types';

const USERS_KEY = 'spoolVaultUser';

export function useUser() {
  const [currentUser, setCurrentUser] = useState<string | null>(() => {
    return localStorage.getItem(USERS_KEY);
  });

  useEffect(() => {
    if (!currentUser) return;
    const uid = currentUser.toLowerCase().replace(/\s+/g, '_');
    const userRef = ref(db, `users/${uid}`);
    const presence: UserPresence = {
      name: currentUser,
      lastSeen: Date.now(),
      status: 'online',
    };
    set(userRef, presence).catch(console.error);

    const disconnectRef = onDisconnect(userRef);
    disconnectRef.update({ status: 'offline', lastSeen: Date.now() }).catch(console.error);
  }, [currentUser]);

  const login = (name: string) => {
    localStorage.setItem(USERS_KEY, name);
    setCurrentUser(name);
  };

  const logout = () => {
    localStorage.removeItem(USERS_KEY);
    setCurrentUser(null);
  };

  return { currentUser, login, logout };
}
