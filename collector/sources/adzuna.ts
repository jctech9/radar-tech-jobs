import { SEARCH_TERMS } from '../config.js';
import { fetchJson } from './http.js';
import type { FetchLike, JobSource, RawJob } from './types.js';

export class AdzunaSource implements JobSource {
  readonly name = 'adzuna';
  readonly enabled: boolean;
  readonly disabledReason?: string;

  constructor(
    private readonly appId?: string,
    private readonly appKey?: string,
    private readonly fetchFn: FetchLike = fetch,
  ) {
    this.enabled = Boolean(appId && appKey);
    if (!this.enabled) this.disabledReason = 'ADZUNA_APP_ID/ADZUNA_APP_KEY ausentes';
  }

  async fetchJobs(): Promise<RawJob[]> {
    if (!this.enabled || !this.appId || !this.appKey) return [];
    const results: RawJob[] = [];
    for (let page = 1; page <= 2; page += 1) {
      const params = new URLSearchParams({
        app_id: this.appId,
        app_key: this.appKey,
        results_per_page: '50',
        what_or: SEARCH_TERMS.slice(0, 12).join(' '),
        content_type: 'application/json',
      });
      const payload = await fetchJson(
        `https://api.adzuna.com/v1/api/jobs/br/search/${page}?${params.toString()}`,
        {},
        { fetchFn: this.fetchFn },
      );
      if (!isRecord(payload) || !Array.isArray(payload.results)) {
        throw new Error('Resposta inválida da Adzuna');
      }
      const pageJobs = payload.results.map(toRawJob).filter((job): job is RawJob => job !== null);
      results.push(...pageJobs);
      if (pageJobs.length < 50) break;
    }
    return results;
  }
}

function toRawJob(value: unknown): RawJob | null {
  if (
    !isRecord(value) ||
    typeof value.title !== 'string' ||
    typeof value.redirect_url !== 'string'
  ) {
    return null;
  }
  const company =
    isRecord(value.company) && typeof value.company.display_name === 'string'
      ? value.company.display_name
      : null;
  const location =
    isRecord(value.location) && typeof value.location.display_name === 'string'
      ? value.location.display_name
      : null;
  return {
    title: value.title,
    company,
    location,
    country: 'Brasil',
    description: typeof value.description === 'string' ? value.description : null,
    source: 'adzuna',
    sourceJobId: typeof value.id === 'string' ? value.id : null,
    sourceUrl: value.redirect_url,
    publishedAt: typeof value.created === 'string' ? value.created : null,
    salaryMin: typeof value.salary_min === 'number' ? value.salary_min : null,
    salaryMax: typeof value.salary_max === 'number' ? value.salary_max : null,
    salaryCurrency: 'BRL',
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}
