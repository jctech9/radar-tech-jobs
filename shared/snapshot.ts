import type { JobCategory, JobSeniority, WorkModel } from './job.js';

export interface TechnologyCount {
  name: string;
  count: number;
}

export interface WeeklySnapshot {
  weekId: string;
  collectedAt: string;
  totalActive: number;
  totalNew: number;
  totalSources: number;
  byCategory: Record<JobCategory, number>;
  bySeniority: Record<JobSeniority, number>;
  byWorkModel: Record<WorkModel, number>;
  bySource: Record<string, number>;
  topTechnologies: TechnologyCount[];
  errorsBySource: Record<string, string>;
  runId: string;
  demo?: boolean;
}

export interface CollectionRun {
  runId: string;
  startedAt: string;
  finishedAt: string | null;
  status: 'running' | 'success' | 'partial' | 'failed' | 'dry_run';
  receivedBySource: Record<string, number>;
  normalized: number;
  duplicatesRemoved: number;
  saved: number;
  errors: Record<string, string>;
  collectorVersion: string;
}
