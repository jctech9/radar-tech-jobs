export interface RawJob {
  title: string;
  company?: string | null;
  location?: string | null;
  country?: string | null;
  description?: string | null;
  source: string;
  sourceJobId?: string | null;
  sourceUrl: string;
  publishedAt?: string | null;
  employmentType?: string | null;
  salaryMin?: number | null;
  salaryMax?: number | null;
  salaryCurrency?: string | null;
  remoteHint?: boolean;
}

export interface JobSource {
  readonly name: string;
  readonly enabled: boolean;
  readonly disabledReason?: string;
  fetchJobs(): Promise<RawJob[]>;
}

export type FetchLike = (input: string | URL, init?: RequestInit) => Promise<Response>;
