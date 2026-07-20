import { createHash } from 'node:crypto';
import type { Job } from '../shared/job.js';
import { RuleBasedJobClassifier, normalizeComparisonText } from './classify.js';
import type { JobClassifier } from './classify.js';
import type { RawJob } from './sources/types.js';

export async function normalizeJob(
  raw: RawJob,
  now = new Date(),
  classifier: JobClassifier = new RuleBasedJobClassifier(),
): Promise<Job> {
  const title = cleanText(raw.title);
  const company = nullableClean(raw.company);
  const location = nullableClean(raw.location);
  const normalizedTitle = normalizeTitle(title);
  const classification = await classifier.classify(raw);
  const timestamp = now.toISOString();
  const fingerprint = generateFingerprint(normalizedTitle, company, location);

  return {
    id: fingerprint,
    title,
    normalizedTitle,
    company,
    location,
    country: nullableClean(raw.country),
    ...classification,
    employmentType: nullableClean(raw.employmentType),
    salaryMin: finiteOrNull(raw.salaryMin),
    salaryMax: finiteOrNull(raw.salaryMax),
    salaryCurrency: nullableClean(raw.salaryCurrency)?.toUpperCase() ?? null,
    descriptionExcerpt: excerpt(raw.description),
    source: raw.source,
    relatedSources: [raw.source],
    sourceJobId: nullableClean(raw.sourceJobId),
    sourceUrl: raw.sourceUrl,
    publishedAt: validDateOrNull(raw.publishedAt),
    firstSeenAt: timestamp,
    lastSeenAt: timestamp,
    active: true,
    fingerprint,
  };
}

export async function normalizeJobs(rawJobs: RawJob[], now = new Date()): Promise<Job[]> {
  return Promise.all(rawJobs.map((job) => normalizeJob(job, now)));
}

export function cleanText(value: string): string {
  return decodeEntities(value.replace(/<[^>]*>/g, ' '))
    .replace(/\s+/g, ' ')
    .trim();
}

export function normalizeTitle(value: string): string {
  return normalizeComparisonText(cleanText(value))
    .replace(/\b(sr|senior)\.?(?=\s|$)/g, 'senior')
    .replace(/\b(jr|junior)\.?(?=\s|$)/g, 'junior')
    .replace(/\b(full[ -]?stack)\b/g, 'fullstack')
    .replace(/\bfront[ -]?end\b/g, 'frontend')
    .replace(/\bback[ -]?end\b/g, 'backend')
    .replace(/\s+/g, ' ')
    .trim();
}

export function generateFingerprint(
  normalizedTitle: string,
  company: string | null,
  location: string | null,
): string {
  const stable = [normalizedTitle, company, location]
    .map((item) => normalizeComparisonText(item ?? ''))
    .join('|');
  return createHash('sha256').update(stable).digest('hex').slice(0, 32);
}

function nullableClean(value: string | null | undefined): string | null {
  if (!value) return null;
  const cleaned = cleanText(value);
  return cleaned || null;
}

function finiteOrNull(value: number | null | undefined): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function validDateOrNull(value: string | null | undefined): string | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

function excerpt(value: string | null | undefined): string | null {
  const cleaned = value ? cleanText(value) : '';
  return cleaned ? cleaned.slice(0, 500) : null;
}

function decodeEntities(value: string): string {
  return value
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'");
}
