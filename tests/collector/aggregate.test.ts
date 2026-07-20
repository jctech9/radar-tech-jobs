import { describe, expect, it } from 'vitest';
import { aggregateSnapshot, getIsoWeekId } from '../../collector/aggregate.js';
import { normalizeJob } from '../../collector/normalize.js';

describe('agregação semanal', () => {
  it('gera semana ISO inclusive na virada do ano', () => {
    expect(getIsoWeekId(new Date('2021-01-01T12:00:00Z'))).toBe('2020-W53');
    expect(getIsoWeekId(new Date('2026-07-19T12:00:00Z'))).toBe('2026-W29');
    expect(getIsoWeekId(new Date('2026-07-20T00:30:00Z'))).toBe('2026-W29');
  });

  it('calcula novos e agregações', async () => {
    const now = new Date('2026-07-19T12:00:00Z');
    const backend = await normalizeJob(
      {
        title: 'Backend Developer Junior',
        description: 'Node.js AWS',
        location: 'Remoto',
        source: 'one',
        sourceUrl: 'https://example.com/1',
      },
      now,
    );
    const data = await normalizeJob(
      {
        title: 'Data Engineer Senior',
        description: 'Python SQL',
        location: 'São Paulo',
        source: 'two',
        sourceUrl: 'https://example.com/2',
      },
      now,
    );
    data.firstSeenAt = '2026-07-01T12:00:00Z';
    const snapshot = aggregateSnapshot([backend, data], now, 'run-1');
    expect(snapshot.totalNew).toBe(1);
    expect(snapshot.byCategory).toMatchObject({ backend: 1, data_ai: 1 });
    expect(snapshot.bySeniority).toMatchObject({ junior: 1, senior: 1 });
    expect(snapshot.byWorkModel.remote).toBe(1);
    expect(snapshot.bySource).toEqual({ one: 1, two: 1 });
  });
});
