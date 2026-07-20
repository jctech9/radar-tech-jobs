import { describe, expect, it } from 'vitest';
import { deduplicateJobs } from '../../collector/deduplicate.js';
import { normalizeJob } from '../../collector/normalize.js';

describe('deduplicação', () => {
  it('remove duplicata exata e preserva fontes', async () => {
    const base = {
      title: 'Frontend Developer',
      company: 'Acme',
      location: 'Brasil',
      sourceUrl: 'https://example.com',
    };
    const first = await normalizeJob({ ...base, source: 'one' });
    const second = await normalizeJob({ ...base, source: 'two', description: 'React TypeScript' });
    const result = deduplicateJobs([first, second]);
    expect(result.exactRemoved).toBe(1);
    expect(result.jobs[0]?.relatedSources).toEqual(['one', 'two']);
    expect(result.jobs[0]?.technologies).toEqual(['React', 'TypeScript']);
  });

  it('remove duplicata textual entre fontes', async () => {
    const first = await normalizeJob({
      title: 'Backend Software Engineer Senior',
      company: 'Nuvem Labs',
      location: 'Remote Brazil',
      source: 'one',
      sourceUrl: 'https://example.com/1',
    });
    const second = await normalizeJob({
      title: 'Backend Software Engineer Sr.',
      company: 'Nuvem Labs',
      location: 'Brasil remoto',
      source: 'two',
      sourceUrl: 'https://example.com/2',
    });
    const result = deduplicateJobs([first, second]);
    expect(result.similarRemoved).toBe(1);
    expect(result.jobs).toHaveLength(1);
  });
});
