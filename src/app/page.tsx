import { getSession } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { doc, getDoc } from 'firebase/firestore';
import { adminDb } from '@/lib/firebase-admin';
import { AdminDashboardClient } from '@/components/dashboard/admin-dashboard-client';

async function adminUserExists() {
  try {
    const metadataSnap = await getDoc(doc(adminDb, 'metadata', 'user_setup'));
    return metadataSnap.exists() && metadataSnap.data()?.adminExists === true;
  } catch (e) {
    console.warn("Could not check for admin user existence, assuming false.", e);
    return false;
  }
}

export default async function Home() {
  const hasAdmin = await adminUserExists();
  if (!hasAdmin) {
    redirect('/setup');
  }

  const session = await getSession();

  if (!session) {
    redirect('/login');
  }

  if (session.user.role !== 'Admin') {
    if (session.user.role === 'Employé' && session.user.warehouse) {
      const warehouseSlug = session.user.warehouse.toLowerCase().replace(/ /g, '-');
      redirect(`/warehouse/${warehouseSlug}`);
    } else {
      // Invalid employee state, log them out.
      redirect('/login');
    }
    return null; // Stop rendering for non-admins
  }
  
  // The AdminDashboardClient will now fetch its own data on the client-side
  return (
    <AdminDashboardClient sessionUser={session.user} />
  );
}
