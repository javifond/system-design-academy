// Visible text for the transport timeline, kept out of the view so a test can check acronyms.
import type { TransportId } from './model';

export interface Preset {
  id: 'sparse' | 'burst' | 'steady';
  label: string;
  description: string;
  windowMs: number;
  events: readonly number[];
}

/** Illustrative event patterns over 30 seconds. */
export const PRESETS: readonly Preset[] = [
  {
    id: 'sparse',
    label: 'Quiet',
    description: 'Four updates spread over 30 seconds.',
    windowMs: 30_000,
    events: [2000, 9000, 17_500, 26_000],
  },
  {
    id: 'burst',
    label: 'Burst',
    description: 'A goal: four updates within a second, then one more much later.',
    windowMs: 30_000,
    events: [6000, 6200, 6400, 6600, 21_000],
  },
  {
    id: 'steady',
    label: 'Busy',
    description: 'An update every second.',
    windowMs: 30_000,
    events: Array.from({ length: 30 }, (_, i) => 500 + i * 1000),
  },
];

/** When the client sends something of its own (a chat message, say), if that is switched on. */
export const CLIENT_MESSAGES: readonly number[] = [4000, 13_000, 24_000];

export const LANES: Record<TransportId, { name: string; note: string }> = {
  'short-poll': {
    name: 'Short polling',
    note: 'Asks on a timer. Many answers are empty, and an update waits for the next poll.',
  },
  'long-poll': {
    name: 'Long polling',
    note: 'The server holds each request until it has news or times out, then the client asks again.',
  },
  sse: {
    name: 'Server-sent events',
    note: 'One response that never ends. Server to client only; the client sends with separate requests.',
  },
  websocket: {
    name: 'WebSocket',
    note: 'One upgrade handshake, then frames both ways on the same connection.',
  },
};

export const COPY = {
  title: 'The same updates over four transports',
  intro:
    'Each row is the client’s view of one transport receiving the same server updates. Change the pattern, the poll interval and the round trip time, and watch requests and delays move.',
  assumption:
    'A simplified model: one client, no packet loss, connection setup and TLS ignored, and the server answers instantly. Real numbers depend on the network, proxies and the server.',
  clientToggle: 'The client also sends messages',
} as const;
