// ---- The client every caller uses: fetch-like, one function ----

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

// ---- Your code ----
// export function withTimeout(client: HttpClient, ms: number): HttpClient { … }
// export function withRetry(client: HttpClient, options: RetryOptions): HttpClient { … }
