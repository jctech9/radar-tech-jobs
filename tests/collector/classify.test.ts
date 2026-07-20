import { describe, expect, it } from 'vitest';
import { RuleBasedJobClassifier } from '../../collector/classify.js';

describe('RuleBasedJobClassifier', () => {
  it('classifica categoria, nível e modalidade', async () => {
    const result = await new RuleBasedJobClassifier().classify({
      title: 'Senior DevOps Engineer',
      description: 'AWS, Terraform e Kubernetes',
      location: 'Remoto - Brasil',
      source: 'fixture',
      sourceUrl: 'https://example.com/job',
    });
    expect(result).toMatchObject({
      category: 'devops_cloud',
      seniority: 'senior',
      workModel: 'remote',
    });
    expect(result.technologies).toEqual(expect.arrayContaining(['AWS', 'Terraform', 'Kubernetes']));
  });
});
