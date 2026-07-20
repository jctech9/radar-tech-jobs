import { applicationDefault, getApps, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import type { Job } from '../shared/job.js';
import type { CollectionRun, WeeklySnapshot } from '../shared/snapshot.js';

export interface PersistenceResult {
  jobs: Job[];
  saved: number;
}

export function createFirestore(projectId: string) {
  if (getApps().length === 0) initializeApp({ projectId, credential: applicationDefault() });
  return getFirestore();
}

export async function persistJobs(projectId: string, jobs: Job[]): Promise<PersistenceResult> {
  const db = createFirestore(projectId);
  const refs = jobs.map((job) => db.collection('jobs').doc(job.id));
  const existingSnapshots = refs.length ? await db.getAll(...refs) : [];
  const jobsWithHistory = jobs.map((job, index) => {
    const existing = existingSnapshots[index]?.data() as Partial<Job> | undefined;
    return {
      ...job,
      firstSeenAt: existing?.firstSeenAt ?? job.firstSeenAt,
      relatedSources: [
        ...new Set([...(existing?.relatedSources ?? []), ...job.relatedSources]),
      ].sort(),
    };
  });

  for (let offset = 0; offset < jobsWithHistory.length; offset += 400) {
    const batch = db.batch();
    for (const job of jobsWithHistory.slice(offset, offset + 400)) {
      batch.set(db.collection('jobs').doc(job.id), job, { merge: true });
    }
    await batch.commit();
  }
  return { jobs: jobsWithHistory, saved: jobsWithHistory.length };
}

export async function persistSnapshot(projectId: string, snapshot: WeeklySnapshot): Promise<void> {
  const db = createFirestore(projectId);
  await db.collection('weekly_snapshots').doc(snapshot.weekId).set(snapshot);
}

export async function persistRun(projectId: string, run: CollectionRun): Promise<void> {
  const db = createFirestore(projectId);
  await db.collection('collection_runs').doc(run.runId).set(run, { merge: true });
}
