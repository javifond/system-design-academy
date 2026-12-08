// Availability arithmetic for the Lesson 5 calculator. Availabilities are fractions (0.999) inside the
// model and percentages (99.9) at the edges, where people type them.

export type Period = 'year' | 'month' | 'week' | 'day';

const DAY = 86_400;
export const PERIOD_SECONDS: Record<Period, number> = {
  year: 365 * DAY,
  month: (365 * DAY) / 12,
  week: 7 * DAY,
  day: DAY,
};

export interface Stage {
  /** Percent, 0–100. */
  availability: number;
  /** Identical copies that can each serve on their own. */
  replicas: number;
}

export const MAX_REPLICAS = 9;

/** A typed percentage as a fraction in [0, 1]; anything unusable counts as 0. */
export function toFraction(percent: number): number {
  if (!Number.isFinite(percent)) return percent === Number.POSITIVE_INFINITY ? 1 : 0;
  return Math.min(1, Math.max(0, percent / 100));
}

export function clampReplicas(replicas: number): number {
  if (Number.isNaN(replicas)) return 1;
  return Math.min(MAX_REPLICAS, Math.max(1, Math.round(replicas)));
}

/** Seconds of downtime the availability allows per period. */
export function downtime(availability: number, period: Period): number {
  return (1 - Math.min(1, Math.max(0, availability))) * PERIOD_SECONDS[period];
}

/** A stage is down only when all its replicas are down (assumes they fail independently). */
export function stageAvailability(percent: number, replicas: number): number {
  const fraction = toFraction(percent);
  const result = 1 - (1 - fraction) ** clampReplicas(replicas);
  // Floating point turns 1 − 0.001⁹ into exactly 1; a stage below 100% must stay below it.
  return fraction < 1 ? Math.min(result, 1 - Number.EPSILON) : result;
}

/** Stages in series: the request needs every one of them (assumes independent failures). */
export function composite(stages: readonly Stage[]): number {
  return stages.reduce(
    (total, stage) => total * stageAvailability(stage.availability, stage.replicas),
    1,
  );
}

export function formatDuration(seconds: number): string {
  if (!(seconds > 0)) return 'none';
  if (seconds < 0.5) return 'under 1 s';
  if (seconds < 60) return `${String(Math.round(seconds))} s`;
  if (seconds < 3_600) {
    const total = Math.round(seconds);
    return `${String(Math.floor(total / 60))} min ${String(total % 60)} s`;
  }
  if (seconds < DAY) {
    const minutes = Math.round(seconds / 60);
    return `${String(Math.floor(minutes / 60))} h ${String(minutes % 60)} min`;
  }
  const hours = Math.round(seconds / 3_600);
  return `${String(Math.floor(hours / 24))} d ${String(hours % 24)} h`;
}

/** Up to four decimals, rounded down so a figure never looks better than it is. */
export function formatPercent(fraction: number): string {
  // Round away floating-point noise (0.99989999… for 99.99%) before flooring to 4 decimals.
  const scaled = Math.round(Math.min(1, Math.max(0, fraction)) * 1e12) / 1e6;
  // Anything short of 100% shows at most 99.9999%, never rounded up to a perfect figure.
  const floored = Math.min(Math.floor(scaled), fraction < 1 ? 999_999 : 1_000_000) / 10_000;
  return `${floored.toFixed(4).replace(/\.?0+$/, '')}%`;
}
