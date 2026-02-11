'use client';

import { firebaseConfig } from '@/firebase/config';
import { initializeApp, getApps, getApp, type FirebaseApp } from 'firebase/app';
import { getAuth, initializeAuth, browserLocalPersistence, type Auth } from 'firebase/auth';
import { 
    initializeFirestore, 
    enableIndexedDbPersistence, 
    type Firestore, 
    experimentalForceLongPolling 
} from 'firebase/firestore';


let firebaseApp: FirebaseApp | undefined;
let auth: Auth | undefined;
let firestore: Firestore | undefined;

// This function ensures firebase is initialized only once
function _initializeFirebase() {
    if (getApps().length) {
        firebaseApp = getApp();
    } else {
        firebaseApp = initializeApp(firebaseConfig);
    }
    
    auth = getAuth(firebaseApp);
    firestore = initializeFirestore(firebaseApp, {
        experimentalForceLongPolling: true,
    });

    // This is the only place where we attempt to enable persistence
    try {
        enableIndexedDbPersistence(firestore).catch((err) => {
            if (err.code === 'failed-precondition') {
                // This can happen if multiple tabs are open.
                console.warn("Firestore persistence failed: can only be enabled in one tab at a time.");
            } else if (err.code === 'unimplemented') {
                // The current browser does not support all of the
                // features required to enable persistence.
                console.warn("Firestore persistence is not supported in this browser.");
            }
        });
    } catch (e) {
        console.error("An error occurred while enabling Firestore persistence:", e);
    }
    
    return { firebaseApp, auth, firestore };
}


export function initializeFirebase() {
    // This is now just a wrapper to ensure single initialization
    if (!firebaseApp) {
        return _initializeFirebase();
    }
    return { firebaseApp, auth: auth!, firestore: firestore! };
}

export * from './provider';
export * from './client-provider';
export * from './firestore/use-collection';
export * from './firestore/use-doc';
export * from './non-blocking-updates';
export * from './non-blocking-login';
export * from './errors';
export * from './error-emitter';
