import { SEARCH_TERMS } from '../config.js';
import { fetchJson } from './http.js';
import type { FetchLike, JobSource, RawJob } from './types.js';

export class JoobleSource implements JobSource {
  readonly name = 'jooble';
  readonly enabled: boolean;
  readonly disabledReason?: string;

  constructor(
    private readonly apiKey?: string,
    private readonly fetchFn: FetchLike = fetch,
  ) {
    this.enabled = Boolean(apiKey);
    if (!this.enabled) this.disabledReason = 'JOOBLE_API_KEY ausente';
  }

  async fetchJobs(): Promise<RawJob[]> {
    if (!this.enabled || !this.apiKey) return [];
    const results: RawJob[] = [];
    for (let page = 1; page <= 2; page += 1) {
      const payload = await fetchJson(
        `https://jooble.org/api/${this.apiKey}`,
        {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            keywords: SEARCH_TERMS.slice(0, 12).join(' OR '),
            location: 'Brasil',
            page,
          }),
        },
        { fetchFn: this.fetchFn },
      );
      if (!isRecord(payload) || !Array.isArray(payload.jobs))
        throw new Error('Resposta inválida da Jooble');
      const pageJobs = payload.jobs.map(toRawJob).filter((job): job is RawJob => job !== null);
      results.push(...pageJobs);
      if (pageJobs.length === 0) break;
    }
    return results;
  }
}

function toRawJob(value: unknown): RawJob | null {
  if (!isRecord(value) || typeof value.title !== 'string' || typeof value.link !== 'string')
    return null;
  return {
    title: value.title,
    company: typeof value.company === 'string' ? value.company : null,
    location: typeof value.location === 'string' ? value.location : null,
    country: 'Brasil',
    description: typeof value.snippet === 'string' ? value.snippet : null,
    source: 'jooble',
    sourceJobId: typeof value.id === 'string' ? value.id : null,
    sourceUrl: value.link,
    publishedAt: typeof value.updated === 'string' ? value.updated : null,
    employmentType: typeof value.type === 'string' ? value.type : null,
    salaryCurrency: typeof value.salary === 'string' && value.salary ? 'BRL' : null,
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}
