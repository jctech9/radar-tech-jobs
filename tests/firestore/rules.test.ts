import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, it } from 'vitest';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc } from 'firebase/firestore';

let environment: RulesTestEnvironment;

describe('regras do Firestore', () => {
  beforeAll(async () => {
    environment = await initializeTestEnvironment({
      projectId: 'radar-tech-jobs-test',
      firestore: { rules: readFileSync('firestore.rules', 'utf8') },
    });
    await environment.withSecurityRulesDisabled(async (context) => {
      await setDoc(doc(context.firestore(), 'weekly_snapshots/2026-W29'), { totalActive: 1 });
      await setDoc(doc(context.firestore(), 'jobs/job-1'), { title: 'Privada' });
    });
  });
  afterAll(async () => environment.cleanup());

  it('permite leitura pública somente de snapshots', async () => {
    const db = environment.unauthenticatedContext().firestore();
    await assertSucceeds(getDoc(doc(db, 'weekly_snapshots/2026-W29')));
    await assertFails(getDoc(doc(db, 'jobs/job-1')));
  });

  it('nega qualquer escrita do cliente', async () => {
    const db = environment.authenticatedContext('user').firestore();
    await assertFails(setDoc(doc(db, 'weekly_snapshots/2026-W30'), { totalActive: 2 }));
  });
});
