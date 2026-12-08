// Visible text for the circuit breaker widget, kept out of the view so a test can check acronyms.
import type { BreakerConfig, BreakerState, Preset } from './model';

export const STATE_NAMES: Record<BreakerState, string> = {
  closed: 'closed',
  open: 'open',
  'half-open': 'half-open',
};

export const CONTROL_LABELS: Record<keyof BreakerConfig, { label: string; unit: string }> = {
  failureRateThreshold: { label: 'Failure rate that opens it', unit: '%' },
  slidingWindowSize: { label: 'Window: last N calls', unit: 'calls' },
  minimumNumberOfCalls: { label: 'Minimum calls before judging', unit: 'calls' },
  waitDurationInOpenStateMs: { label: 'Wait while open', unit: 's' },
  permittedNumberOfCallsInHalfOpenState: { label: 'Trial calls in half-open', unit: 'calls' },
};

export const PRESET_TEXT: Record<Preset['id'], string> = {
  blip: 'The dependency fails every call for 2 seconds. Four failures in a window of ten stay under the threshold, so the breaker stays closed and only those four calls fail.',
  outage:
    'The dependency fails every call for 30 seconds. The breaker opens, probes it every few seconds with trial calls, and closes once it recovers: most failing calls are never made.',
  flapping:
    'The dependency fails for 4 seconds in every 12. The breaker opens each time, but it also stays open after the dependency has recovered, turning away calls that would have worked.',
};

export const COPY = {
  title: 'A circuit breaker over a minute of calls',
  intro:
    'One call every half second goes through a circuit breaker to a dependency that has outages. Pick a pattern, change the settings, and compare how many calls reach the dependency, how many fail there, and how many the breaker turns away at once.',
  presetLegend: 'Dependency behaviour',
  defaults:
    'These settings are illustrative, scaled down so a minute shows every state: a 10-call window that judges after 5 calls, 5 s open, 3 trial calls. Resilience4j’s documented defaults are failureRateThreshold 50%, slidingWindowSize 100 calls, minimumNumberOfCalls 100, waitDurationInOpenState 60 s and permittedNumberOfCallsInHalfOpenState 10.',
  assumption:
    'A count-based window, as in Resilience4j: no failure rate is computed until the minimum number of calls has been recorded, a minimum above the window size counts as the window size, and the breaker opens when the rate is equal to or above the threshold. Open turns into half-open only when a call arrives after the wait has passed, which is Resilience4j’s default. Half-open decides once all its trial calls have completed, and closing starts a fresh window. Calls here never overlap, so half-open never has to turn one away. Real breakers can also open on slow calls; this one counts only failures.',
} as const;
