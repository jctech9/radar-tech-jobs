export const JOB_CATEGORIES = [
  'frontend',
  'backend',
  'fullstack',
  'mobile',
  'data_ai',
  'devops_cloud',
  'infrastructure_networks',
  'cybersecurity',
  'qa_testing',
  'support',
  'automation',
  'other_it',
] as const;

export const JOB_SENIORITIES = [
  'internship',
  'junior',
  'mid',
  'senior',
  'lead',
  'unspecified',
] as const;

export const WORK_MODELS = ['remote', 'hybrid', 'onsite', 'unspecified'] as const;

export type JobCategory = (typeof JOB_CATEGORIES)[number];
export type JobSeniority = (typeof JOB_SENIORITIES)[number];
export type WorkModel = (typeof WORK_MODELS)[number];

export interface Job {
  id: string;
  title: string;
  normalizedTitle: string;
  company: string | null;
  location: string | null;
  country: string | null;
  category: JobCategory;
  seniority: JobSeniority;
  workModel: WorkModel;
  employmentType: string | null;
  salaryMin: number | null;
  salaryMax: number | null;
  salaryCurrency: string | null;
  technologies: string[];
  descriptionExcerpt: string | null;
  source: string;
  relatedSources: string[];
  sourceJobId: string | null;
  sourceUrl: string;
  publishedAt: string | null;
  firstSeenAt: string;
  lastSeenAt: string;
  active: boolean;
  fingerprint: string;
}
