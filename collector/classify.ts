import type { Job, JobCategory, JobSeniority, WorkModel } from '../shared/job.js';
import { JOB_CATEGORIES, JOB_SENIORITIES, WORK_MODELS } from '../shared/job.js';
import { TECHNOLOGY_TERMS } from './config.js';
import type { RawJob } from './sources/types.js';

export interface JobClassification {
  category: JobCategory;
  seniority: JobSeniority;
  workModel: WorkModel;
  technologies: string[];
}

export interface JobClassifier {
  classify(job: RawJob): Promise<JobClassification>;
}

export class RuleBasedJobClassifier implements JobClassifier {
  async classify(job: RawJob): Promise<JobClassification> {
    const text = normalizeComparisonText(
      `${job.title} ${job.description ?? ''} ${job.location ?? ''}`,
    );
    return {
      category: classifyCategory(text),
      seniority: classifySeniority(text),
      workModel: classifyWorkModel(text, job.remoteHint),
      technologies: extractTechnologies(text),
    };
  }
}

export function normalizeComparisonText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9+#.]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function classifyCategory(text: string): JobCategory {
  const rules: Array<[JobCategory, RegExp]> = [
    ['fullstack', /\b(full[ -]?stack)\b/],
    ['frontend', /\b(front[ -]?end|react|angular|vue)\b/],
    ['backend', /\b(back[ -]?end|api|node\.?(?:js)?|java|golang|php|\.net)\b/],
    ['mobile', /\b(mobile|android|ios|flutter|react native|kotlin|swift)\b/],
    ['data_ai', /\b(dados|data|machine learning|inteligencia artificial|ai|ml|bi)\b/],
    ['devops_cloud', /\b(devops|sre|cloud|aws|azure|gcp|kubernetes|terraform)\b/],
    ['cybersecurity', /\b(seguranca|security|cyber|pentest|soc)\b/],
    ['qa_testing', /\b(qa|quality assurance|test(?:e|ing|es)|sdet)\b/],
    ['infrastructure_networks', /\b(infraestrutura|infrastructure|redes|network|sysadmin)\b/],
    ['support', /\b(suporte|support|help desk|service desk)\b/],
    ['automation', /\b(automacao|automation|rpa)\b/],
  ];
  return rules.find(([, pattern]) => pattern.test(text))?.[0] ?? 'other_it';
}

export function classifySeniority(text: string): JobSeniority {
  if (/\b(estagio|estagiari|internship|intern)\b/.test(text)) return 'internship';
  if (/\b(junior|jr\.?|entry level)\b/.test(text)) return 'junior';
  if (/\b(senior|sr\.?|especialista)\b/.test(text)) return 'senior';
  if (/\b(lead|lider|coordenador|manager|principal|staff)\b/.test(text)) return 'lead';
  if (/\b(pleno|mid(?:dle)?|intermediario)\b/.test(text)) return 'mid';
  return 'unspecified';
}

export function classifyWorkModel(text: string, remoteHint = false): WorkModel {
  if (/\b(hibrid\w*|hybrid)\b/.test(text)) return 'hybrid';
  if (remoteHint || /\b(remot\w*|home office|anywhere)\b/.test(text)) return 'remote';
  if (/\b(presencial\w*|onsite|on site)\b/.test(text)) return 'onsite';
  return 'unspecified';
}

export function extractTechnologies(text: string): string[] {
  const padded = ` ${normalizeComparisonText(text)} `;
  return Object.entries(TECHNOLOGY_TERMS)
    .filter(([, aliases]) =>
      aliases.some((alias) => {
        const normalized = normalizeComparisonText(alias);
        return new RegExp(`(?:^|[^a-z0-9])${escapeRegex(normalized)}(?:$|[^a-z0-9])`).test(padded);
      }),
    )
    .map(([name]) => name)
    .sort((a, b) => a.localeCompare(b));
}

export function isValidClassification(value: JobClassification): boolean {
  return (
    JOB_CATEGORIES.includes(value.category) &&
    JOB_SENIORITIES.includes(value.seniority) &&
    WORK_MODELS.includes(value.workModel) &&
    value.technologies.every((item) => typeof item === 'string' && item.length <= 40)
  );
}

export function applyClassification(job: Job, classification: JobClassification): Job {
  return {
    ...job,
    ...classification,
    technologies: [...new Set(classification.technologies)].slice(0, 12),
  };
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
