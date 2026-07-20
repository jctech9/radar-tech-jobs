import type { WeeklySnapshot } from '../../shared/snapshot';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

export function hasFirebaseConfig(): boolean {
  return Boolean(
    firebaseConfig.apiKey &&
    firebaseConfig.authDomain &&
    firebaseConfig.projectId &&
    firebaseConfig.appId,
  );
}

export async function fetchSnapshots(): Promise<WeeklySnapshot[]> {
  if (!hasFirebaseConfig()) throw new Error('Firebase Web não configurado');
  const [{ initializeApp }, { collection, getDocs, getFirestore, limit, orderBy, query }] =
    await Promise.all([import('firebase/app'), import('firebase/firestore')]);
  const app = initializeApp(firebaseConfig);
  const db = getFirestore(app);
  const snapshotQuery = query(
    collection(db, 'weekly_snapshots'),
    orderBy('collectedAt', 'desc'),
    limit(52),
  );
  const result = await getDocs(snapshotQuery);
  return result.docs
    .map((document) => document.data() as WeeklySnapshot)
    .sort((left, right) => left.collectedAt.localeCompare(right.collectedAt));
}
