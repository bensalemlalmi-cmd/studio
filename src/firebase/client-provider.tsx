'use client';

import { ReactNode, useState, useEffect } from 'react';
import { initializeFirebase, FirebaseProvider } from '@/firebase';

export function FirebaseClientProvider({ children }: { children: ReactNode }) {
  const [firebaseInstances, setFirebaseInstances] = useState<{
    app: any;
    auth: any;
    db: any;
  } | null>(null);

  useEffect(() => {
    // Initialize Firebase on the client side
    const instances = initializeFirebase();
    setFirebaseInstances(instances);
  }, []);

  if (!firebaseInstances) {
    // You can return a loader here if you want
    return null;
  }

  return (
    <FirebaseProvider
      app={firebaseInstances.app}
      auth={firebaseInstances.auth}
      db={firebaseInstances.db}
    >
      {children}
    </FirebaseProvider>
  );
}
