export const SEARCH_TERMS = [
  'desenvolvedor',
  'programador',
  'software engineer',
  'frontend',
  'front-end',
  'backend',
  'back-end',
  'full stack',
  'fullstack',
  'mobile',
  'devops',
  'cloud',
  'dados',
  'data engineer',
  'data analyst',
  'inteligência artificial',
  'machine learning',
  'segurança da informação',
  'redes',
  'infraestrutura',
  'suporte de TI',
  'QA',
  'automação',
] as const;

export const TECHNOLOGY_TERMS: Record<string, string[]> = {
  JavaScript: ['javascript'],
  TypeScript: ['typescript', 'ts'],
  React: ['react', 'react.js', 'reactjs'],
  Angular: ['angular'],
  'Vue.js': ['vue', 'vue.js', 'vuejs'],
  'Node.js': ['node', 'node.js', 'nodejs'],
  Python: ['python'],
  Java: ['java'],
  Kotlin: ['kotlin'],
  Swift: ['swift'],
  'C#': ['c#', '.net', 'dotnet'],
  Go: ['golang', 'go'],
  PHP: ['php'],
  SQL: ['sql'],
  PostgreSQL: ['postgresql', 'postgres'],
  AWS: ['aws', 'amazon web services'],
  Azure: ['azure'],
  GCP: ['gcp', 'google cloud'],
  Docker: ['docker'],
  Kubernetes: ['kubernetes', 'k8s'],
  Terraform: ['terraform'],
  Git: ['git', 'github', 'gitlab'],
  Linux: ['linux'],
  Spark: ['spark', 'pyspark'],
  PowerBI: ['power bi', 'powerbi'],
};

export interface CollectorConfig {
  firebaseProjectId?: string;
  adzunaAppId?: string;
  adzunaAppKey?: string;
  joobleApiKey?: string;
  openAiApiKey?: string;
  openAiModel: string;
  aiEnabled: boolean;
  fixtures: boolean;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): CollectorConfig {
  return {
    firebaseProjectId: env.FIREBASE_PROJECT_ID,
    adzunaAppId: env.ADZUNA_APP_ID,
    adzunaAppKey: env.ADZUNA_APP_KEY,
    joobleApiKey: env.JOOBLE_API_KEY,
    openAiApiKey: env.OPENAI_API_KEY,
    openAiModel: env.OPENAI_MODEL || 'gpt-5.6-luna',
    aiEnabled: env.AI_CLASSIFICATION_ENABLED?.toLowerCase() === 'true',
    fixtures: env.COLLECTOR_FIXTURES?.toLowerCase() === 'true',
  };
}
