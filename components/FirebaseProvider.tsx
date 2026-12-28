'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import { auth, googleProvider, firebaseProjectId } from '@/lib/firebase';
import {
  upsertFirebaseUserProfile,
  pushLocalDataToFirestore,
  pullFirestoreDataToLocal,
  type CloudSyncSummary,
} from '@/lib/firebase-sync';

interface FirebaseContextValue {
  user: User | null;
  authReady: boolean;
  projectId: string;
  isSyncing: boolean;
  lastError: string | null;
  signInWithGoogle: () => Promise<User | null>;
  logOut: () => Promise<void>;
  syncUpload: () => Promise<CloudSyncSummary | null>;
  syncDownload: () => Promise<CloudSyncSummary | null>;
  clearError: () => void;
}

const FirebaseContext = createContext<FirebaseContextValue | null>(null);

export function FirebaseProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastError, setLastError] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  const signInWithGoogle = useCallback(async () => {
    setLastError(null);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      if (cred.user) {
        await upsertFirebaseUserProfile(cred.user);
      }
      return cred.user;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'មិនអាចចូលគណនី Google បានទេ';
      setLastError(msg);
      return null;
    }
  }, []);

  const logOut = useCallback(async () => {
    setLastError(null);
    try {
      await signOut(auth);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'មិនអាចចាកចេញបានទេ';
      setLastError(msg);
    }
  }, []);

  const syncUpload = useCallback(async () => {
    if (!user) return null;
    setLastError(null);
    setIsSyncing(true);
    try {
      return await pushLocalDataToFirestore(user);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'មិនអាចរក្សាទុកឡើង Cloud បានទេ';
      setLastError(msg);
      return null;
    } finally {
      setIsSyncing(false);
    }
  }, [user]);

  const syncDownload = useCallback(async () => {
    if (!user) return null;
    setLastError(null);
    setIsSyncing(true);
    try {
      return await pullFirestoreDataToLocal(user);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'មិនអាចទាញទិន្នន័យពី Cloud បានទេ';
      setLastError(msg);
      return null;
    } finally {
      setIsSyncing(false);
    }
  }, [user]);

  const clearError = useCallback(() => setLastError(null), []);

  return (
    <FirebaseContext.Provider
      value={{
        user,
        authReady,
        projectId: firebaseProjectId,
        isSyncing,
        lastError,
        signInWithGoogle,
        logOut,
        syncUpload,
        syncDownload,
        clearError,
      }}
    >
      {children}
    </FirebaseContext.Provider>
  );
}

export function useFirebase() {
  const ctx = useContext(FirebaseContext);
  if (!ctx) {
    throw new Error('useFirebase must be used inside FirebaseProvider');
  }
  return ctx;
}
