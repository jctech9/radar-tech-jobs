import type { FetchLike } from './types.js';

export class SourceHttpError extends Error {
  constructor(
    message: string,
    public readonly status?: number,
  ) {
    super(message);
    this.name = 'SourceHttpError';
  }
}

export async function fetchJson(
  url: string,
  init: RequestInit = {},
  options: { timeoutMs?: number; retries?: number; fetchFn?: FetchLike } = {},
): Promise<unknown> {
  const { timeoutMs = 10_000, retries = 2, fetchFn = fetch } = options;

  for (let attempt = 0; attempt <= retries; attempt += 1) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetchFn(url, { ...init, signal: controller.signal });
      if (!response.ok) {
        const transient = response.status === 429 || response.status >= 500;
        if (transient && attempt < retries) {
          await backoff(attempt);
          continue;
        }
        throw new SourceHttpError(`Resposta HTTP ${response.status}`, response.status);
      }
      return (await response.json()) as unknown;
    } catch (error) {
      const retryable =
        error instanceof TypeError ||
        (error instanceof DOMException && error.name === 'AbortError') ||
        (error instanceof SourceHttpError && (error.status === 429 || (error.status ?? 0) >= 500));
      if (!retryable || attempt >= retries) throw error;
      await backoff(attempt);
    } finally {
      clearTimeout(timeout);
    }
  }
  throw new SourceHttpError('Número máximo de tentativas excedido');
}

function backoff(attempt: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 250 * 2 ** attempt));
}
