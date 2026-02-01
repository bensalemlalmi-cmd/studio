'use client';
import { useEffect } from 'react';
import { errorEmitter, FirestorePermissionError } from '@/firebase';

export function FirebaseErrorListener() {
  useEffect(() => {
    const handlePermissionError = (error: FirestorePermissionError) => {
      // In a Next.js development environment, this will be caught by the dev overlay.
      // In production, it will be caught by the nearest ErrorBoundary.
      throw error;
    };

    errorEmitter.on('permission-error', handlePermissionError);

    return () => {
      errorEmitter.off('permission-error', handlePermissionError);
    };
  }, []);

  return null; // This component does not render anything.
}
