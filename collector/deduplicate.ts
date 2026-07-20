import type { Job } from '../shared/job.js';
import { normalizeComparisonText } from './classify.js';

export interface DeduplicationResult {
  jobs: Job[];
  removed: number;
  exactRemoved: number;
  similarRemoved: number;
}

export function deduplicateJobs(input: Job[], similarityThreshold = 0.72): DeduplicationResult {
  const exact = new Map<string, Job>();
  let exactRemoved = 0;
  for (const job of input) {
    const existing = exact.get(job.fingerprint);
    if (existing) {
      exact.set(job.fingerprint, mergeJobs(existing, job));
      exactRemoved += 1;
    } else exact.set(job.fingerprint, job);
  }

  const unique: Job[] = [];
  let similarRemoved = 0;
  for (const candidate of exact.values()) {
    const duplicateIndex = unique.findIndex((job) =>
      areSimilar(job, candidate, similarityThreshold),
    );
    if (duplicateIndex >= 0) {
      unique[duplicateIndex] = mergeJobs(unique[duplicateIndex], candidate);
      similarRemoved += 1;
    } else unique.push(candidate);
  }

  return {
    jobs: unique,
    removed: exactRemoved + similarRemoved,
    exactRemoved,
    similarRemoved,
  };
}

export function textualSimilarity(left: string, right: string): number {
  const a = new Set(tokens(left));
  const b = new Set(tokens(right));
  if (a.size === 0 && b.size === 0) return 1;
  const intersection = [...a].filter((token) => b.has(token)).length;
  const union = new Set([...a, ...b]).size;
  return intersection / union;
}

function areSimilar(left: Job, right: Job, threshold: number): boolean {
  const companiesMatch =
    !left.company || !right.company || textualSimilarity(left.company, right.company) >= 0.8;
  if (!companiesMatch) return false;
  const titleScore = textualSimilarity(left.normalizedTitle, right.normalizedTitle);
  const locationScore = textualSimilarity(left.location ?? '', right.location ?? '');
  return titleScore >= threshold && (locationScore >= 0.3 || left.workModel === right.workModel);
}

function mergeJobs(left: Job, right: Job): Job {
  const primary = completeness(right) > completeness(left) ? right : left;
  const secondary = primary === left ? right : left;
  return {
    ...primary,
    technologies: [...new Set([...left.technologies, ...right.technologies])].sort(),
    relatedSources: [...new Set([...left.relatedSources, ...right.relatedSources])].sort(),
    firstSeenAt: left.firstSeenAt < right.firstSeenAt ? left.firstSeenAt : right.firstSeenAt,
    lastSeenAt: left.lastSeenAt > right.lastSeenAt ? left.lastSeenAt : right.lastSeenAt,
    descriptionExcerpt: primary.descriptionExcerpt ?? secondary.descriptionExcerpt,
  };
}

function completeness(job: Job): number {
  return (
    [
      job.company,
      job.location,
      job.country,
      job.descriptionExcerpt,
      job.publishedAt,
      job.employmentType,
      job.salaryMin,
      job.salaryMax,
    ].filter((value) => value !== null).length + job.technologies.length
  );
}

function tokens(value: string): string[] {
  return normalizeComparisonText(value)
    .split(' ')
    .filter((token) => token.length > 1 && !['de', 'da', 'do', 'e', 'the'].includes(token));
}
