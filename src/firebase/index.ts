'use client';

import { firebaseConfig } from '@/firebase/config';
import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import { initializeAuth, browserSessionPersistence } from 'firebase/auth';
import { getFirestore, enableIndexedDbPersistence } from 'firebase/firestore';

// IMPORTANT: DO NOT MODIFY THIS FUNCTION
export function initializeFirebase() {
  if (getApps().length) {
    // If already initialized, just get the instances.
    // DO NOT try to enable persistence here.
    const app = getApp();
    return {
      firebaseApp: app,
      auth: initializeAuth(app, { persistence: browserSessionPersistence }),
      firestore: getFirestore(app),
    };
  }

  // This is the first-time initialization block.
  const firebaseApp = initializeApp(firebaseConfig);
  const firestore = getFirestore(firebaseApp);

  // Explicitly enable offline persistence here, and only here.
  try {
    enableIndexedDbPersistence(firestore).catch((err) => {
      if (err.code === 'failed-precondition') {
        // This can happen if multiple tabs are open.
        console.warn(
          "Firestore persistence failed: can only be enabled in one tab at a time."
        );
      } else if (err.code === 'unimplemented') {
        // The current browser does not support all of the
        // features required to enable persistence.
        console.warn(
          "Firestore persistence is not supported in this browser."
        );
      }
    });
  } catch (e) {
      console.error("An error occurred while enabling Firestore persistence:", e);
  }

  // Return all initialized services.
  return {
    firebaseApp,
    auth: initializeAuth(firebaseApp, { persistence: browserSessionPersistence }),
    firestore: firestore,
  };
}

export * from './provider';
export * from './client-provider';
export * from './firestore/use-collection';
export * from './firestore/use-doc';
export * from './non-blocking-updates';
export * from './non-blocking-login';
export * from './errors';
export * from './error-emitter';
