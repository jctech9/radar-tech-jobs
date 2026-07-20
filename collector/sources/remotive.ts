import { fetchJson } from './http.js';
import type { FetchLike, JobSource, RawJob } from './types.js';

interface RemotiveJob {
  id?: number;
  title?: string;
  company_name?: string;
  candidate_required_location?: string;
  description?: string;
  url?: string;
  publication_date?: string;
  job_type?: string;
  salary?: string;
}

export class RemotiveSource implements JobSource {
  readonly name = 'remotive';
  readonly enabled = true;

  constructor(private readonly fetchFn: FetchLike = fetch) {}

  async fetchJobs(): Promise<RawJob[]> {
    const payload = await fetchJson(
      'https://remotive.com/api/remote-jobs?category=software-dev&limit=100',
      {},
      {
        fetchFn: this.fetchFn,
      },
    );
    if (!isRecord(payload) || !Array.isArray(payload.jobs)) {
      throw new Error('Resposta inválida da Remotive');
    }
    return payload.jobs.map(toRawJob).filter((job): job is RawJob => job !== null);
  }
}

function toRawJob(value: unknown): RawJob | null {
  if (!isRecord(value)) return null;
  const job = value as RemotiveJob;
  if (!job.title || !job.url) return null;
  return {
    title: job.title,
    company: job.company_name ?? null,
    location: job.candidate_required_location ?? 'Remoto',
    description: job.description ?? null,
    source: 'remotive',
    sourceJobId: job.id?.toString() ?? null,
    sourceUrl: job.url,
    publishedAt: job.publication_date ?? null,
    employmentType: job.job_type ?? null,
    remoteHint: true,
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}
