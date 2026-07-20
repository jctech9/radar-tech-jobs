import { describe, expect, it } from 'vitest';
import { RemotiveSource } from '../../collector/sources/remotive.js';

describe('RemotiveSource', () => {
  it('converte uma fixture válida', async () => {
    const source = new RemotiveSource(
      async () =>
        new Response(
          JSON.stringify({
            jobs: [
              {
                id: 10,
                title: 'React Developer',
                company_name: 'Acme',
                url: 'https://example.com/10',
                description: 'TypeScript',
              },
            ],
          }),
          { status: 200 },
        ),
    );
    const jobs = await source.fetchJobs();
    expect(jobs).toHaveLength(1);
    expect(jobs[0]).toMatchObject({ source: 'remotive', sourceJobId: '10', remoteHint: true });
  });

  it('rejeita uma resposta inválida', async () => {
    const source = new RemotiveSource(
      async () => new Response(JSON.stringify({ unexpected: [] }), { status: 200 }),
    );
    await expect(source.fetchJobs()).rejects.toThrow('Resposta inválida da Remotive');
  });
});
