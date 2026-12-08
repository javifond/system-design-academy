// ---- The client every caller uses (unchanged from the starter) ----

export interface HttpRequest {
  method: 'GET' | 'HEAD' | 'OPTIONS' | 'PUT' | 'DELETE' | 'POST' | 'PATCH';
  url: string;
  headers?: Record<string, string>;
  body?: string;
  signal?: AbortSignal;
}

export interface HttpResponse {
  status: number;
  headers: Record<string, string>;
  body: string;
}

export type HttpClient = (request: HttpRequest) => Promise<HttpResponse>;

export class TimeoutError extends Error {
  constructor(readonly ms: number) {
    super(`Request timed out after ${String(ms)} ms`);
    this.name = 'TimeoutError';
  }
}

export interface RetryOptions {
  /** Attempts in total, counting the first. */
  maxAttempts: number;
  baseDelayMs: number;
  maxDelayMs: number;
  /** Injected so tests need no real waiting; defaults to setTimeout. */
  sleep?: (ms: number) => Promise<void>;
  /** Injected so tests are deterministic; defaults to Math.random. */
  random?: () => number;
}

// ---- Reference solution ----

/** Fails the call after `ms` and aborts the request; the caller's own signal still works. */
export function withTimeout(client: HttpClient, ms: number): HttpClient {
  return async (request) => {
    const timeout = new AbortController();
    const signal = request.signal
      ? AbortSignal.any([request.signal, timeout.signal])
      : timeout.signal;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const timedOut = new Promise<never>((_, reject) => {
      timer = setTimeout(() => {
        const error = new TimeoutError(ms);
        reject(error); // first, so the caller sees TimeoutError rather than the abort it causes
        timeout.abort(error); // stop the request, not just the waiting
      }, ms);
    });
    try {
      return await Promise.race([client({ ...request, signal }), timedOut]);
    } finally {
      clearTimeout(timer);
    }
  };
}

// Safe to send twice: the methods HTTP defines as idempotent, or a request carrying a key the
// server de-duplicates on (Lesson 1).
const IDEMPOTENT_METHODS: ReadonlySet<HttpRequest['method']> = new Set([
  'GET',
  'HEAD',
  'OPTIONS',
  'PUT',
  'DELETE',
]);
const RETRYABLE_STATUSES: ReadonlySet<number> = new Set([429, 502, 503, 504]);

function isRepeatable(request: HttpRequest): boolean {
  const hasKey = Object.keys(request.headers ?? {}).some(
    (name) => name.toLowerCase() === 'idempotency-key',
  );
  return IDEMPOTENT_METHODS.has(request.method) || hasKey;
}

const wait = (ms: number): Promise<void> =>
  new Promise((resolve) => {
    setTimeout(resolve, ms);
  });

/** Retries thrown errors and 429/502/503/504 with capped exponential backoff and full jitter. */
export function withRetry(client: HttpClient, options: RetryOptions): HttpClient {
  const sleep = options.sleep ?? wait;
  const random = options.random ?? Math.random;
  return async (request) => {
    const repeatable = isRepeatable(request);
    for (let attempt = 1; ; attempt += 1) {
      const last = !repeatable || attempt >= options.maxAttempts;
      try {
        const response = await client(request);
        if (last || !RETRYABLE_STATUSES.has(response.status) || request.signal?.aborted)
          return response;
      } catch (error) {
        // Network failures and timeouts throw. The caller giving up is not a failure to retry.
        if (last || request.signal?.aborted) throw error;
      }
      // Full jitter: anywhere from 0 to the exponential ceiling, so clients that failed together
      // do not all come back together.
      const ceiling = Math.min(options.maxDelayMs, options.baseDelayMs * 2 ** (attempt - 1));
      await sleep(random() * ceiling);
    }
  };
}

/**
 * The order matters. Timeout inside retry, as here, bounds each attempt: a hung attempt is cut off
 * and retried. Timeout outside retry would bound the whole call, retries included; stack both when
 * you need both.
 */
export const resilient = (client: HttpClient): HttpClient =>
  withRetry(withTimeout(client, 2000), { maxAttempts: 3, baseDelayMs: 100, maxDelayMs: 1000 });
