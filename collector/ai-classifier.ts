import OpenAI from 'openai';
import { zodTextFormat } from 'openai/helpers/zod';
import { z } from 'zod';
import type { Job } from '../shared/job.js';
import { JOB_CATEGORIES, JOB_SENIORITIES, WORK_MODELS } from '../shared/job.js';
import { applyClassification, isValidClassification } from './classify.js';
import type { JobClassification } from './classify.js';

const ClassificationSchema = z.object({
  results: z.array(
    z.object({
      id: z.string(),
      category: z.enum(JOB_CATEGORIES),
      seniority: z.enum(JOB_SENIORITIES),
      workModel: z.enum(WORK_MODELS),
      technologies: z.array(z.string().max(40)).max(12),
    }),
  ),
});

export class AiJobClassifier {
  private readonly client: OpenAI;

  constructor(
    apiKey: string,
    private readonly model = 'gpt-5.6-luna',
  ) {
    this.client = new OpenAI({ apiKey, timeout: 30_000, maxRetries: 1 });
  }

  async enrich(jobs: Job[], batchSize = 8): Promise<Job[]> {
    const enriched: Job[] = [];
    for (let offset = 0; offset < jobs.length; offset += batchSize) {
      const batch = jobs.slice(offset, offset + batchSize);
      try {
        const response = await this.client.responses.parse({
          model: this.model,
          input: [
            {
              role: 'system',
              content:
                'Classifique vagas de TI usando somente os enums fornecidos. Tecnologias devem ser nomes curtos. Não invente informações ausentes.',
            },
            {
              role: 'user',
              content: JSON.stringify(
                batch.map(({ id, title, location, descriptionExcerpt }) => ({
                  id,
                  title,
                  location,
                  description: descriptionExcerpt,
                })),
              ),
            },
          ],
          text: { format: zodTextFormat(ClassificationSchema, 'job_classifications') },
        });
        const byId = new Map(response.output_parsed?.results.map((item) => [item.id, item]) ?? []);
        enriched.push(
          ...batch.map((job) => {
            const result = byId.get(job.id);
            if (!result) return job;
            const classification: JobClassification = {
              category: result.category,
              seniority: result.seniority,
              workModel: result.workModel,
              technologies: result.technologies,
            };
            return isValidClassification(classification)
              ? applyClassification(job, classification)
              : job;
          }),
        );
        console.info(`[ai] lote=${batch.length} classificados=${byId.size}`);
      } catch (error) {
        console.warn(`[ai] fallback para regras no lote: ${safeError(error)}`);
        enriched.push(...batch);
      }
    }
    return enriched;
  }
}

function safeError(error: unknown): string {
  return error instanceof Error ? error.name : 'erro desconhecido';
}
