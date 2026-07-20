import type { Job, JobCategory, JobSeniority, WorkModel } from '../shared/job.js';
import { JOB_CATEGORIES, JOB_SENIORITIES, WORK_MODELS } from '../shared/job.js';
import type { WeeklySnapshot } from '../shared/snapshot.js';

export function getIsoWeekId(date: Date, timeZone = 'America/Sao_Paulo'): string {
  const localParts = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    })
      .formatToParts(date)
      .filter((part) => part.type !== 'literal')
      .map((part) => [part.type, Number(part.value)]),
  );
  const utc = new Date(Date.UTC(localParts.year, localParts.month - 1, localParts.day));
  const day = utc.getUTCDay() || 7;
  utc.setUTCDate(utc.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((utc.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7);
  return `${utc.getUTCFullYear()}-W${String(week).padStart(2, '0')}`;
}

export function aggregateSnapshot(
  jobs: Job[],
  collectedAt: Date,
  runId: string,
  errorsBySource: Record<string, string> = {},
): WeeklySnapshot {
  const weekId = getIsoWeekId(collectedAt);
  const active = jobs.filter((job) => job.active);
  const technologies = new Map<string, number>();
  const bySource: Record<string, number> = {};
  for (const job of active) {
    for (const source of job.relatedSources) bySource[source] = (bySource[source] ?? 0) + 1;
    for (const technology of job.technologies) {
      technologies.set(technology, (technologies.get(technology) ?? 0) + 1);
    }
  }
  return {
    weekId,
    collectedAt: collectedAt.toISOString(),
    totalActive: active.length,
    totalNew: active.filter((job) => getIsoWeekId(new Date(job.firstSeenAt)) === weekId).length,
    totalSources: Object.keys(bySource).length,
    byCategory: countBy(active, JOB_CATEGORIES, (job) => job.category),
    bySeniority: countBy(active, JOB_SENIORITIES, (job) => job.seniority),
    byWorkModel: countBy(active, WORK_MODELS, (job) => job.workModel),
    bySource,
    topTechnologies: [...technologies.entries()]
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
      .slice(0, 12),
    errorsBySource,
    runId,
  };
}

function countBy<T extends string>(
  jobs: Job[],
  values: readonly T[],
  select: (job: Job) => T,
): Record<T, number> {
  const result = Object.fromEntries(values.map((value) => [value, 0])) as Record<T, number>;
  for (const job of jobs) result[select(job)] += 1;
  return result;
}

export type CategoryCounts = Record<JobCategory, number>;
export type SeniorityCounts = Record<JobSeniority, number>;
export type WorkModelCounts = Record<WorkModel, number>;
