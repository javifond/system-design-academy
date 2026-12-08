import { afterEach, describe, expect, test, vi } from 'vitest';
import {
  TimeoutError,
  withRetry,
  withTimeout,
  type HttpClient,
  type HttpRequest,
  type HttpResponse,
} from './timeout-retry-decorator.solution';
import type { HttpClient as StarterClient } from './timeout-retry-decorator.starter';

const response = (status: number): HttpResponse => ({ status, headers: {}, body: '' });
const get: HttpRequest = { method: 'GET', url: 'https://api.example/orders' };

/** A client that answers from a script: a status, or an error to throw. */
function scripted(script: (number | Error)[]) {
  const requests: HttpRequest[] = [];
  const client: HttpClient = (request) => {
    requests.push(request);
    const next = script.shift() ?? 200;
    return next instanceof Error ? Promise.reject(next) : Promise.resolve(response(next));
  };
  return { client, requests };
}

function retrying(client: HttpClient, maxAttempts = 4) {
  const delays: number[] = [];
  const retry = withRetry(client, {
    maxAttempts,
    baseDelayMs: 100,
    maxDelayMs: 500,
    sleep: (ms) => {
      delays.push(ms);
      return Promise.resolve();
    },
    random: () => 0.5,
  });
  return { retry, delays };
}

afterEach(() => {
  vi.useRealTimers();
});

describe('shape', () => {
  test('both decorators return the starter’s HttpClient type, so they stack', () => {
    const base: StarterClient = () => Promise.resolve(response(200));
    const stacked: StarterClient = withRetry(withTimeout(base, 1000), {
      maxAttempts: 2,
      baseDelayMs: 1,
      maxDelayMs: 1,
    });
    expect(typeof stacked).toBe('function');
  });
});

describe('withRetry', () => {
  test('a success needs one call and no wait', async () => {
    const { client, requests } = scripted([200]);
    const { retry, delays } = retrying(client);
    await expect(retry(get)).resolves.toEqual(response(200));
    expect(requests).toHaveLength(1);
    expect(delays).toEqual([]);
  });

  test('retries 429, 502, 503 and 504, then returns the success', async () => {
    const { client, requests } = scripted([429, 502, 503, 200]);
    const { retry } = retrying(client);
    await expect(retry(get)).resolves.toEqual(response(200));
    expect(requests).toHaveLength(4);
    const gateway = scripted([504, 200]);
    await expect(retrying(gateway.client).retry(get)).resolves.toEqual(response(200));
  });

  test('retries 408 Request Timeout, which Lesson 6 lists with 429 as the client errors worth retrying', async () => {
    const { client, requests } = scripted([408, 200]);
    await expect(retrying(client).retry(get)).resolves.toEqual(response(200));
    expect(requests).toHaveLength(2);
  });

  test('backs off exponentially with full jitter, capped at maxDelayMs', async () => {
    const { client } = scripted([503, 503, 503, 503, 200]);
    const { retry, delays } = retrying(client, 5);
    await retry(get);
    // random() = 0.5 of min(500, 100 × 2^(attempt − 1)): 100, 200, 400, then the 500 cap.
    expect(delays).toEqual([50, 100, 200, 250]);
  });

  test('a full jitter delay can be anything from 0 up to the ceiling', async () => {
    for (const r of [0, 0.25, 0.999]) {
      const { client } = scripted([503, 200]);
      const delays: number[] = [];
      await withRetry(client, {
        maxAttempts: 2,
        baseDelayMs: 100,
        maxDelayMs: 500,
        sleep: (ms) => {
          delays.push(ms);
          return Promise.resolve();
        },
        random: () => r,
      })(get);
      expect(delays).toEqual([r * 100]);
    }
  });

  test('stops after maxAttempts and returns the last response', async () => {
    const { client, requests } = scripted([503, 503, 503, 200]);
    const { retry } = retrying(client, 3);
    await expect(retry(get)).resolves.toEqual(response(503));
    expect(requests).toHaveLength(3);
  });

  test('retries thrown errors and rethrows the last one', async () => {
    const recovered = scripted([new TypeError('fetch failed'), 200]);
    await expect(retrying(recovered.client).retry(get)).resolves.toEqual(response(200));
    const last = new TypeError('still down');
    const down = scripted([new TypeError('down'), new TypeError('down'), last]);
    await expect(retrying(down.client, 3).retry(get)).rejects.toBe(last);
    expect(down.requests).toHaveLength(3);
  });

  test('never retries client errors such as 400 or 404', async () => {
    for (const status of [400, 404, 409]) {
      const { client, requests } = scripted([status, 200]);
      await expect(retrying(client).retry(get)).resolves.toEqual(response(status));
      expect(requests).toHaveLength(1);
    }
  });

  test('does not retry a POST unless it carries an Idempotency-Key', async () => {
    const plain = scripted([503, 200]);
    const post: HttpRequest = { method: 'POST', url: 'https://api.example/payments', body: '{}' };
    await expect(retrying(plain.client).retry(post)).resolves.toEqual(response(503));
    expect(plain.requests).toHaveLength(1);

    const keyed = scripted([503, 200]);
    const withKey: HttpRequest = { ...post, headers: { 'idempotency-key': 'k1' } };
    await expect(retrying(keyed.client).retry(withKey)).resolves.toEqual(response(200));
    expect(keyed.requests).toHaveLength(2);
  });

  test('retries PUT and DELETE, which are idempotent', async () => {
    for (const method of ['PUT', 'DELETE'] as const) {
      const { client, requests } = scripted([503, 200]);
      await retrying(client).retry({ ...get, method });
      expect(requests).toHaveLength(2);
    }
  });

  test('stops at once when the caller aborts', async () => {
    const controller = new AbortController();
    const aborted = new DOMException('Navigated away', 'AbortError');
    const client: HttpClient = () => {
      controller.abort(aborted);
      return Promise.reject(aborted);
    };
    const { retry, delays } = retrying(client);
    await expect(retry({ ...get, signal: controller.signal })).rejects.toBe(aborted);
    expect(delays).toEqual([]);
  });

  test('an abort during the backoff wait rejects at once and makes no further call', async () => {
    vi.useFakeTimers();
    const controller = new AbortController();
    const aborted = new DOMException('Navigated away', 'AbortError');
    const { client, requests } = scripted([503, 200]);
    const call = withRetry(client, {
      maxAttempts: 3,
      baseDelayMs: 1000,
      maxDelayMs: 1000,
      random: () => 1,
    })({ ...get, signal: controller.signal });
    let outcome: unknown = 'pending';
    call.then(
      () => (outcome = 'resolved'),
      (error: unknown) => (outcome = error),
    );
    await vi.advanceTimersByTimeAsync(10); // the first attempt got a 503; the 1,000 ms wait has begun
    expect(requests).toHaveLength(1);

    controller.abort(aborted);
    await vi.advanceTimersByTimeAsync(0); // no time passes: the wait must not run to its end
    expect(outcome).toBe(aborted);
    expect(vi.getTimerCount()).toBe(0);

    await vi.advanceTimersByTimeAsync(5000);
    expect(requests).toHaveLength(1);
  });

  test('with an injected sleep that ignores the signal, an abort still stops the next attempt', async () => {
    const controller = new AbortController();
    const aborted = new DOMException('Navigated away', 'AbortError');
    const { client, requests } = scripted([503, 200]);
    const call = withRetry(client, {
      maxAttempts: 3,
      baseDelayMs: 100,
      maxDelayMs: 100,
      sleep: () => {
        controller.abort(aborted); // the caller gives up while we wait
        return Promise.resolve();
      },
    })({ ...get, signal: controller.signal });
    await expect(call).rejects.toBe(aborted);
    expect(requests).toHaveLength(1);
  });
});

describe('withTimeout', () => {
  test('fails with TimeoutError after the limit and aborts the request', async () => {
    vi.useFakeTimers();
    let seen: AbortSignal | undefined;
    const hangs: HttpClient = (request) => {
      seen = request.signal;
      return new Promise<HttpResponse>(() => undefined);
    };
    const call = withTimeout(hangs, 2000)(get);
    const outcome = expect(call).rejects.toBeInstanceOf(TimeoutError);
    await vi.advanceTimersByTimeAsync(1999);
    expect(seen?.aborted).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    await outcome;
    expect(seen?.aborted).toBe(true);
  });

  test('a fast response wins and leaves no timer behind', async () => {
    vi.useFakeTimers();
    const fast: HttpClient = () => Promise.resolve(response(200));
    await expect(withTimeout(fast, 2000)(get)).resolves.toEqual(response(200));
    expect(vi.getTimerCount()).toBe(0);
  });

  test('the caller’s own abort still reaches the request in flight', async () => {
    let seen: AbortSignal | undefined;
    const client: HttpClient = (request) => {
      seen = request.signal;
      return new Promise<HttpResponse>((_, reject) => {
        request.signal?.addEventListener('abort', () => {
          reject(new DOMException('Aborted', 'AbortError'));
        });
      });
    };
    const controller = new AbortController();
    const call = withTimeout(client, 2000)({ ...get, signal: controller.signal });
    controller.abort();
    await expect(call).rejects.toThrow('Aborted');
    expect(seen?.aborted).toBe(true);
  });
});

describe('stacked: a timeout per attempt inside the retry', () => {
  test('a first attempt that hangs times out, and the second attempt succeeds', async () => {
    vi.useFakeTimers();
    let calls = 0;
    const client: HttpClient = () => {
      calls += 1;
      return calls === 1
        ? new Promise<HttpResponse>(() => undefined)
        : Promise.resolve(response(200));
    };
    const call = withRetry(withTimeout(client, 1000), {
      maxAttempts: 3,
      baseDelayMs: 100,
      maxDelayMs: 100,
      random: () => 1,
    })(get);
    await vi.advanceTimersByTimeAsync(1000 + 100);
    await expect(call).resolves.toEqual(response(200));
    expect(calls).toBe(2);
  });
});
