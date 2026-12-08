import { MOCK_TOTAL_MINUTES } from '../data/constants';
import type { AppState } from './state-schema';

export type MockAttempt = AppState['mocks'][number];

export const MOCK_MINUTES = MOCK_TOTAL_MINUTES;

const MINUTE_MS = 60_000;

export interface MockClock {
  elapsedMs: number;
  /** Phase the interview should be in now; the last phase once time is up. */
  phaseIndex: number;
  phaseRemainingMs: number;
  totalRemainingMs: number;
  /** Time past the end of the interview; 0 until then. */
  overtimeMs: number;
}

/** Where a running interview stands at `nowMs`, derived only from its start time. */
export function mockClock(
  phases: readonly { minutes: number }[],
  startedAt: string,
  nowMs: number,
): MockClock {
  const start = Date.parse(startedAt);
  const raw = Number.isFinite(start) && Number.isFinite(nowMs) ? nowMs - start : 0;
  const elapsedMs = Math.max(0, raw);
  const totalMs = phases.reduce((sum, phase) => sum + phase.minutes * MINUTE_MS, 0);

  let phaseEnd = 0;
  for (const [index, phase] of phases.entries()) {
    phaseEnd += phase.minutes * MINUTE_MS;
    if (elapsedMs < phaseEnd) {
      return {
        elapsedMs,
        phaseIndex: index,
        phaseRemainingMs: phaseEnd - elapsedMs,
        totalRemainingMs: totalMs - elapsedMs,
        overtimeMs: 0,
      };
    }
  }
  return {
    elapsedMs,
    phaseIndex: Math.max(0, phases.length - 1),
    phaseRemainingMs: 0,
    totalRemainingMs: 0,
    overtimeMs: elapsedMs - totalMs,
  };
}

/** `mm:ss`, rounding partial seconds up so a countdown reaches 00:00 only when time is up. */
export function formatClock(ms: number): string {
  const seconds = Number.isFinite(ms) ? Math.max(0, Math.ceil(ms / 1000)) : 0;
  const pad = (n: number): string => String(n).padStart(2, '0');
  return `${pad(Math.floor(seconds / 60))}:${pad(seconds % 60)}`;
}

/** The running interview, if any: the latest unfinished attempt for a prompt that still exists. */
export function activeAttempt(
  attempts: readonly MockAttempt[],
  knownIds: ReadonlySet<string>,
): MockAttempt | undefined {
  return attempts.findLast((attempt) => attempt.endedAt === undefined && knownIds.has(attempt.id));
}

/** Finished attempts for prompts that still exist, newest first. */
export function finishedAttempts(
  attempts: readonly MockAttempt[],
  knownIds: ReadonlySet<string>,
): MockAttempt[] {
  return attempts
    .filter((attempt) => attempt.endedAt !== undefined && knownIds.has(attempt.id))
    .toSorted((a, b) => b.startedAt.localeCompare(a.startedAt));
}

/** How long a finished attempt took; 0 for unfinished or unreadable attempts. */
export function usedMs(attempt: MockAttempt): number {
  if (attempt.endedAt === undefined) return 0;
  const used = Date.parse(attempt.endedAt) - Date.parse(attempt.startedAt);
  return Number.isFinite(used) ? Math.max(0, used) : 0;
}

/**
 * Notes saved under a phase id the interview no longer has (a phase renamed or removed after the
 * attempt began): non-empty ones, sorted by id, so results and review can still show them.
 */
export function otherNotes(
  phases: readonly { id: string }[],
  notes: Readonly<Record<string, string>>,
): { phaseId: string; text: string }[] {
  const current = new Set(phases.map((phase) => phase.id));
  return Object.entries(notes)
    .filter(([phaseId, text]) => !current.has(phaseId) && text.trim() !== '')
    .map(([phaseId, text]) => ({ phaseId, text: text.trim() }))
    .toSorted((a, b) => a.phaseId.localeCompare(b.phaseId));
}
