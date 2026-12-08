export type TransportId = 'short-poll' | 'long-poll' | 'sse' | 'websocket';

export const TRANSPORTS: readonly TransportId[] = ['short-poll', 'long-poll', 'sse', 'websocket'];

export interface TimelineInput {
  /** Events and client messages happen inside [0, windowMs). */
  windowMs: number;
  rttMs: number;
  pollIntervalMs: number;
  longPollTimeoutMs: number;
  /** When the server has something new, in ms. */
  serverEvents: readonly number[];
  /** When the client wants to send something, in ms. */
  clientMessages: readonly number[];
}

/** What the client sees on its side of the wire, and when. */
export type MarkKind = 'request' | 'response' | 'empty' | 'open' | 'push' | 'send';

export interface Mark {
  kind: MarkKind;
  atMs: number;
}

export interface Delivery {
  eventMs: number;
  deliveredMs: number;
}

export interface TransportResult {
  id: TransportId;
  marks: Mark[];
  /** HTTP requests the client made, including the one that opens a stream or socket. */
  requests: number;
  emptyResponses: number;
  deliveries: Delivery[];
  meanDelayMs: number;
  maxDelayMs: number;
  /** Time of the last mark, or the window's end if later. */
  endMs: number;
}

type NumericKey = 'windowMs' | 'rttMs' | 'pollIntervalMs' | 'longPollTimeoutMs';

export const LIMITS: Record<NumericKey, { min: number; max: number; default: number }> = {
  windowMs: { min: 1000, max: 120_000, default: 30_000 },
  rttMs: { min: 10, max: 1000, default: 100 },
  pollIntervalMs: { min: 500, max: 30_000, default: 5000 },
  // RFC 6202 suggests 30 s as a safe long-poll timeout.
  longPollTimeoutMs: { min: 1000, max: 60_000, default: 30_000 },
};

function clampNumber(value: number, key: NumericKey): number {
  const { min, max, default: fallback } = LIMITS[key];
  if (!Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, value));
}

const inWindow = (times: readonly number[], windowMs: number): number[] =>
  times.filter((t) => Number.isFinite(t) && t >= 0 && t < windowMs).toSorted((a, b) => a - b);

/** Numbers into their slider ranges; events outside the window or not finite are dropped. */
export function clampInput(input: TimelineInput): TimelineInput {
  const windowMs = clampNumber(input.windowMs, 'windowMs');
  return {
    windowMs,
    rttMs: clampNumber(input.rttMs, 'rttMs'),
    pollIntervalMs: clampNumber(input.pollIntervalMs, 'pollIntervalMs'),
    longPollTimeoutMs: clampNumber(input.longPollTimeoutMs, 'longPollTimeoutMs'),
    serverEvents: inWindow(input.serverEvents, windowMs),
    clientMessages: inWindow(input.clientMessages, windowMs),
  };
}

interface Run {
  marks: Mark[];
  requests: number;
  emptyResponses: number;
  deliveries: Delivery[];
}

/** Repeated requests: short polling (answer at once) or long polling (hold until an event or timeout). */
function polling(input: TimelineInput, hold: boolean): Run {
  const { windowMs, rttMs, pollIntervalMs, longPollTimeoutMs, serverEvents: events } = input;
  const oneWay = rttMs / 2;
  const run: Run = { marks: [], requests: 0, emptyResponses: 0, deliveries: [] };
  let next = 0; // first undelivered event
  let sendAt = 0;

  while (sendAt < windowMs || next < events.length) {
    run.requests += 1;
    run.marks.push({ kind: 'request', atMs: sendAt });
    const arrives = sendAt + oneWay;
    const pending = events[next];
    let answerAt = arrives;
    if (hold && (pending === undefined || pending > arrives)) {
      answerAt =
        pending !== undefined && pending <= arrives + longPollTimeoutMs
          ? pending
          : arrives + longPollTimeoutMs;
    }
    const receivedAt = answerAt + oneWay;
    // Nothing left to deliver and the answer would land after the window: the request is still open at the end.
    const carriesEvent = (events[next] ?? Infinity) <= answerAt;
    if (!carriesEvent && next >= events.length && receivedAt > windowMs) break;
    const start = next;
    while (next < events.length && (events[next] ?? Infinity) <= answerAt) {
      run.deliveries.push({ eventMs: events[next] ?? 0, deliveredMs: receivedAt });
      next += 1;
    }
    if (next > start) run.marks.push({ kind: 'response', atMs: receivedAt });
    else {
      run.emptyResponses += 1;
      run.marks.push({ kind: 'empty', atMs: receivedAt });
    }
    sendAt = hold ? receivedAt : sendAt + pollIntervalMs;
  }

  // Polling transports send client messages as separate HTTP requests.
  for (const at of input.clientMessages) {
    run.requests += 1;
    run.marks.push({ kind: 'request', atMs: at });
  }
  return run;
}

/** One long-lived stream or socket: opened by one request, then the server pushes. */
function streaming(input: TimelineInput, socket: boolean): Run {
  const { rttMs, serverEvents, clientMessages } = input;
  const oneWay = rttMs / 2;
  const run: Run = {
    marks: [
      { kind: 'request', atMs: 0 },
      { kind: 'open', atMs: rttMs },
    ],
    requests: 1,
    emptyResponses: 0,
    deliveries: [],
  };
  for (const eventMs of serverEvents) {
    // The server can write once it has answered the opening request (at one-way delay).
    const deliveredMs = Math.max(eventMs, oneWay) + oneWay;
    run.deliveries.push({ eventMs, deliveredMs });
    run.marks.push({ kind: 'push', atMs: deliveredMs });
  }
  for (const at of clientMessages) {
    if (socket) run.marks.push({ kind: 'send', atMs: Math.max(at, rttMs) });
    else {
      // SSE is one-way: the client sends with a separate HTTP request.
      run.requests += 1;
      run.marks.push({ kind: 'request', atMs: at });
    }
  }
  return run;
}

/** Illustrative timeline of one transport delivering the same server events. */
export function simulate(id: TransportId, raw: TimelineInput): TransportResult {
  const input = clampInput(raw);
  const run =
    id === 'short-poll'
      ? polling(input, false)
      : id === 'long-poll'
        ? polling(input, true)
        : streaming(input, id === 'websocket');
  const delays = run.deliveries.map((d) => d.deliveredMs - d.eventMs);
  return {
    id,
    ...run,
    marks: run.marks.toSorted((a, b) => a.atMs - b.atMs),
    meanDelayMs: delays.length > 0 ? delays.reduce((sum, d) => sum + d, 0) / delays.length : 0,
    maxDelayMs: delays.length > 0 ? Math.max(...delays) : 0,
    endMs: Math.max(input.windowMs, ...run.marks.map((m) => m.atMs)),
  };
}
