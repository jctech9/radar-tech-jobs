import 'dotenv/config';
import { randomUUID } from 'node:crypto';
import type { Job } from '../shared/job.js';
import type { CollectionRun } from '../shared/snapshot.js';
import { aggregateSnapshot } from './aggregate.js';
import { AiJobClassifier } from './ai-classifier.js';
import { loadConfig } from './config.js';
import { deduplicateJobs } from './deduplicate.js';
import { fixtureJobs } from './fixtures/jobs.js';
import { persistJobs, persistRun, persistSnapshot } from './firestore.js';
import { normalizeJobs } from './normalize.js';
import { AdzunaSource } from './sources/adzuna.js';
import { JoobleSource } from './sources/jooble.js';
import { RemotiveSource } from './sources/remotive.js';
import type { JobSource, RawJob } from './sources/types.js';

const COLLECTOR_VERSION = '1.0.0';

export async function runCollector(args = process.argv.slice(2)): Promise<void> {
  const config = loadConfig();
  const dryRun = args.includes('--dry-run');
  const useFixtures = dryRun || config.fixtures;
  const startedAt = new Date();
  const runId = randomUUID();
  const errors: Record<string, string> = {};
  const receivedBySource: Record<string, number> = {};
  const run: CollectionRun = {
    runId,
    startedAt: startedAt.toISOString(),
    finishedAt: null,
    status: 'running',
    receivedBySource,
    normalized: 0,
    duplicatesRemoved: 0,
    saved: 0,
    errors,
    collectorVersion: COLLECTOR_VERSION,
  };

  if (!dryRun && !config.firebaseProjectId) {
    throw new Error('FIREBASE_PROJECT_ID é obrigatório fora do modo dry-run');
  }

  if (!dryRun && config.firebaseProjectId) await persistRun(config.firebaseProjectId, run);

  try {
    const rawJobs = useFixtures
      ? loadFixtureJobs(receivedBySource)
      : await collectFromSources(
          [
            new RemotiveSource(),
            new AdzunaSource(config.adzunaAppId, config.adzunaAppKey),
            new JoobleSource(config.joobleApiKey),
          ],
          receivedBySource,
          errors,
        );
    if (rawJobs.length === 0)
      throw new Error('Nenhuma fonte produziu vagas para um snapshot válido');

    let jobs: Job[] = await normalizeJobs(rawJobs, startedAt);
    run.normalized = jobs.length;
    const deduplicated = deduplicateJobs(jobs);
    jobs = deduplicated.jobs;
    run.duplicatesRemoved = deduplicated.removed;

    if (config.aiEnabled && config.openAiApiKey) {
      jobs = await new AiJobClassifier(config.openAiApiKey, config.openAiModel).enrich(jobs);
    } else if (config.aiEnabled) {
      console.warn('[ai] classificação solicitada, mas OPENAI_API_KEY está ausente; usando regras');
    }

    if (dryRun) {
      const snapshot = aggregateSnapshot(jobs, startedAt, runId, errors);
      run.saved = 0;
      run.status = 'dry_run';
      printSummary(run, snapshot);
    } else {
      const projectId = config.firebaseProjectId as string;
      const persisted = await persistJobs(projectId, jobs);
      const snapshot = aggregateSnapshot(persisted.jobs, startedAt, runId, errors);
      await persistSnapshot(projectId, snapshot);
      run.saved = persisted.saved;
      run.status = Object.keys(errors).length ? 'partial' : 'success';
      printSummary(run, snapshot);
    }
  } catch (error) {
    run.status = 'failed';
    errors.collector = safeError(error);
    throw error;
  } finally {
    run.finishedAt = new Date().toISOString();
    if (!dryRun && config.firebaseProjectId) await persistRun(config.firebaseProjectId, run);
  }
}

async function collectFromSources(
  sources: JobSource[],
  received: Record<string, number>,
  errors: Record<string, string>,
): Promise<RawJob[]> {
  const jobs: RawJob[] = [];
  for (const source of sources) {
    if (!source.enabled) {
      console.warn(
        `[source:${source.name}] ignorada: ${source.disabledReason ?? 'não configurada'}`,
      );
      continue;
    }
    try {
      const sourceJobs = await source.fetchJobs();
      received[source.name] = sourceJobs.length;
      jobs.push(...sourceJobs);
      console.info(`[source:${source.name}] recebidas=${sourceJobs.length}`);
    } catch (error) {
      errors[source.name] = safeError(error);
      console.warn(`[source:${source.name}] falhou: ${errors[source.name]}`);
    }
  }
  return jobs;
}

function loadFixtureJobs(received: Record<string, number>): RawJob[] {
  for (const job of fixtureJobs) received[job.source] = (received[job.source] ?? 0) + 1;
  console.info(`[fixtures] carregadas=${fixtureJobs.length}`);
  return fixtureJobs;
}

function printSummary(run: CollectionRun, snapshot: ReturnType<typeof aggregateSnapshot>): void {
  console.info(
    JSON.stringify({
      runId: run.runId,
      status: run.status,
      weekId: snapshot.weekId,
      receivedBySource: run.receivedBySource,
      normalized: run.normalized,
      duplicatesRemoved: run.duplicatesRemoved,
      saved: run.saved,
      totalActive: snapshot.totalActive,
      totalNew: snapshot.totalNew,
      sourceErrors: Object.keys(run.errors).length,
    }),
  );
}

function safeError(error: unknown): string {
  if (!(error instanceof Error)) return 'Erro desconhecido';
  return error.message
    .replace(/[?&](?:app_key|app_id|key)=[^&\s]+/gi, '$1=[REDACTED]')
    .slice(0, 300);
}

const isMain =
  process.argv[1] &&
  import.meta.url === new URL(`file://${process.argv[1].replace(/\\/g, '/')}`).href;
if (isMain) {
  runCollector().catch((error: unknown) => {
    console.error(`[collector] falha: ${safeError(error)}`);
    process.exitCode = 1;
  });
}
