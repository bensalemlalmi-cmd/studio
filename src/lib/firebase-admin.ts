import admin from 'firebase-admin';

if (!admin.apps.length) {
  try {
    // This will use the service account from the environment variables
    // on Firebase App Hosting. For local development, you would need
    // to set up a service account file.
    admin.initializeApp();
  } catch (error) {
    console.error('Firebase admin initialization error', error);
  }
}

export const adminDb = admin.firestore();
export const adminAuth = admin.auth();
