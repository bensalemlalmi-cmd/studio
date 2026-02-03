'use client';

import { firebaseConfig } from '@/firebase/config';
import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import { initializeAuth, browserSessionPersistence } from 'firebase/auth';
import { getFirestore, enableIndexedDbPersistence } from 'firebase/firestore';

// IMPORTANT: DO NOT MODIFY THIS FUNCTION
export function initializeFirebase() {
  if (!getApps().length) {
    let firebaseApp;
    try {
      firebaseApp = initializeApp(firebaseConfig);
    } catch (e) {
      console.warn('Initialization with config object failed.', e);
      // Fallback for environments where config is not auto-injected.
      firebaseApp = getApp(); // Should already be initialized if config fails but apps exist.
    }
    return getSdks(firebaseApp);
  }

  // If already initialized, return the SDKs with the already initialized App
  return getSdks(getApp());
}

export function getSdks(firebaseApp: FirebaseApp) {
  const firestore = getFirestore(firebaseApp);

  // Explicitly enable offline persistence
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
