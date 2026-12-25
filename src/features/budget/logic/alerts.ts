import { spendingRoom, type EnvelopeState } from './budget';

/** Stored threshold for "over the limit". Percent thresholds use 1 to 100. */
export const OVER = 101;

export interface AlertDecision {
  /** The one alert to show, or null when nothing new was crossed. */
  notify: number | null;
  /** Every threshold to record, so none of them fires again this period. */
  record: number[];
}

/**
 * Decides which alert to send. Only the highest newly crossed threshold is shown, and all lower
 * ones are recorded with it, so one large expense produces a single notification.
 */
export const decideAlert = (
  envelope: EnvelopeState,
  thresholds: number[],
  alreadySent: number[],
): AlertDecision => {
  const room = spendingRoom(envelope);
  if (room === null || envelope.spent <= 0) return { notify: null, record: [] };
  const crossed = thresholds.filter(
    (t) => t >= 1 && t <= 100 && BigInt(envelope.spent) * 100n >= BigInt(room) * BigInt(t),
  );
  if (envelope.spent > room) crossed.push(OVER);
  const record = [...new Set(crossed)].filter((t) => !alreadySent.includes(t)).sort((a, b) => a - b);
  const highest = record.at(-1) ?? null;
  const highestSent = Math.max(0, ...alreadySent);
  return { notify: highest !== null && highest > highestSent ? highest : null, record };
};

export const parseThresholds = (text: string): number[] | null => {
  const values = text
    .split(/[\s,;]+/)
    .filter(Boolean)
    .map(Number);
  if (!values.length || values.some((v) => !Number.isInteger(v) || v < 1 || v > 100)) return null;
  return [...new Set(values)].sort((a, b) => a - b);
};
