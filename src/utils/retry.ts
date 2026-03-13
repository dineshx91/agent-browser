export type RetryOptions = {
  maxAttempts?: number;   // default 3
  baseDelayMs?: number;   // default 1000
};

export class NodeError extends Error {
  constructor(
    public readonly nodeName: string,
    public readonly attempt: number,
    public readonly cause: unknown,
  ) {
    super(`[${nodeName}] failed after ${attempt} attempt(s): ${cause instanceof Error ? cause.message : String(cause)}`);
    this.name = 'NodeError';
  }
}

export async function withRetry<T>(
  nodeName: string,
  fn: () => Promise<T>,
  opts: RetryOptions = {},
): Promise<T> {
  const maxAttempts = opts.maxAttempts ?? 3;
  const baseDelayMs = opts.baseDelayMs ?? 1000;
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      if (attempt < maxAttempts) {
        const delay = baseDelayMs * Math.pow(2, attempt - 1);
        console.warn(`[${nodeName}] attempt ${attempt} failed, retrying in ${delay}ms:`, err instanceof Error ? err.message : err);
        await new Promise(r => setTimeout(r, delay));
      }
    }
  }
  throw new NodeError(nodeName, maxAttempts, lastError);
}
