'use client';

import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import {
  initializeFirestore,
  getFirestore,
  doc,
  getDocFromServer,
  type Firestore,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

function createFirestoreInstance(): Firestore {
  // Always pass the explicit provisioned firestoreDatabaseId (never rely on '(default)').
  if (typeof window === 'undefined') {
    return getFirestore(app, firebaseConfig.firestoreDatabaseId);
  }
  try {
    // Force short-lived HTTPS long-polling in browsers to avoid 10s WebChannel
    // streaming stalls inside preview iframes, proxies, or unstable networks.
    return initializeFirestore(
      app,
      {
        experimentalForceLongPolling: true,
        experimentalLongPollingOptions: { timeoutSeconds: 15 },
        ignoreUndefinedProperties: true,
      },
      firebaseConfig.firestoreDatabaseId
    );
  } catch {
    return getFirestore(app, firebaseConfig.firestoreDatabaseId);
  }
}

export const db = createFirestoreInstance();
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
export const firebaseProjectId = firebaseConfig.projectId;
export const firestoreDatabaseId = firebaseConfig.firestoreDatabaseId;

let connectionChecked = false;

async function testConnection() {
  if (connectionChecked) return;
  connectionChecked = true;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return;
  }

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      await getDocFromServer(doc(db, 'test', 'connection'));
      return;
    } catch (error) {
      const code = (error as { code?: string })?.code || '';
      // A permission-denied response confirms Firestore is reachable and rules are active.
      if (code === 'permission-denied') {
        return;
      }
      if (code === 'not-found' || code === 'invalid-argument') {
        console.error('Please check your Firebase configuration.', error);
        return;
      }
      const isOffline =
        error instanceof Error &&
        (error.message.includes('the client is offline') ||
          error.message.includes("Backend didn't respond") ||
          code === 'unavailable');
      if (isOffline && attempt === 0) {
        await new Promise((resolve) => setTimeout(resolve, 1500));
        continue;
      }
      if (isOffline) {
        console.warn(
          'Cloud Firestore is temporarily unreachable; operating in offline mode until reconnected.'
        );
      }
      return;
    }
  }
}

if (typeof window !== 'undefined') {
  testConnection();
}
