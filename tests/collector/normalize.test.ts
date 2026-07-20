import { describe, expect, it } from 'vitest';
import { extractTechnologies } from '../../collector/classify.js';
import { generateFingerprint, normalizeTitle } from '../../collector/normalize.js';

describe('normalização', () => {
  it('normaliza cargo, acentos e senioridade', () => {
    expect(normalizeTitle('  Pessoa Desenvolvedora Front-End Sênior  ')).toBe(
      'pessoa desenvolvedora frontend senior',
    );
  });

  it('extrai tecnologias sem duplicar aliases', () => {
    expect(extractTechnologies('React.js, TypeScript, Node.js, AWS e PostgreSQL')).toEqual([
      'AWS',
      'Node.js',
      'PostgreSQL',
      'React',
      'TypeScript',
    ]);
  });

  it('gera fingerprint determinístico', () => {
    const first = generateFingerprint('backend senior', 'Ácme Ltda.', 'São Paulo');
    const second = generateFingerprint('backend senior', 'Acme Ltda.', 'Sao Paulo');
    expect(first).toBe(second);
    expect(first).toHaveLength(32);
  });
});
