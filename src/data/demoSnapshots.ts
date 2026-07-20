import type { WeeklySnapshot } from '../../shared/snapshot';

const categories = {
  frontend: 0,
  backend: 0,
  fullstack: 0,
  mobile: 0,
  data_ai: 0,
  devops_cloud: 0,
  infrastructure_networks: 0,
  cybersecurity: 0,
  qa_testing: 0,
  support: 0,
  automation: 0,
  other_it: 0,
};

const seniorities = { internship: 0, junior: 0, mid: 0, senior: 0, lead: 0, unspecified: 0 };
const workModels = { remote: 0, hybrid: 0, onsite: 0, unspecified: 0 };

const weekly = [
  ['2026-W23', '2026-06-01T12:17:00.000Z', 684, 91],
  ['2026-W24', '2026-06-08T12:17:00.000Z', 721, 104],
  ['2026-W25', '2026-06-15T12:17:00.000Z', 706, 87],
  ['2026-W26', '2026-06-22T12:17:00.000Z', 758, 116],
  ['2026-W27', '2026-06-29T12:17:00.000Z', 793, 128],
  ['2026-W28', '2026-07-06T12:17:00.000Z', 821, 119],
  ['2026-W29', '2026-07-13T12:17:00.000Z', 847, 137],
] as const;

export const demoSnapshots: WeeklySnapshot[] = weekly.map(
  ([weekId, collectedAt, total, totalNew], index) => ({
    weekId,
    collectedAt,
    totalActive: total,
    totalNew,
    totalSources: 3,
    byCategory: {
      ...categories,
      backend: 164 + index * 4,
      frontend: 121 + index * 3,
      fullstack: 94 + index * 2,
      data_ai: 88 + index * 4,
      devops_cloud: 73 + index * 3,
      mobile: 42 + index,
      qa_testing: 38 + index,
      cybersecurity: 31 + index,
      infrastructure_networks: 29,
      support: 27,
      automation: 18 + index,
      other_it: Math.max(0, total - (725 + index * 19)),
    },
    bySeniority: {
      ...seniorities,
      internship: 25 + index,
      junior: 133 + index * 3,
      mid: 214 + index * 5,
      senior: 219 + index * 6,
      lead: 41 + index,
      unspecified: total - (632 + index * 16),
    },
    byWorkModel: {
      ...workModels,
      remote: 298 + index * 8,
      hybrid: 217 + index * 7,
      onsite: 139 + index * 3,
      unspecified: total - (654 + index * 18),
    },
    bySource: {
      remotive: 281 + index * 8,
      adzuna: 246 + index * 7,
      jooble: total - (527 + index * 15),
    },
    topTechnologies: [
      { name: 'JavaScript', count: 188 + index * 4 },
      { name: 'Python', count: 171 + index * 5 },
      { name: 'React', count: 149 + index * 3 },
      { name: 'SQL', count: 137 + index * 4 },
      { name: 'AWS', count: 116 + index * 3 },
      { name: 'TypeScript', count: 109 + index * 4 },
      { name: 'Docker', count: 91 + index * 3 },
      { name: 'Java', count: 84 + index * 2 },
    ],
    errorsBySource: {},
    runId: `demo-run-${index + 1}`,
    demo: true,
  }),
);
