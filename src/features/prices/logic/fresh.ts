const MINUTE = 60_000;

/** An online price is reused for 10 minutes. A price the user typed is kept for a day. */
export const needsFetch = (quote: { source: 'online' | 'manual'; quotedAt: number } | undefined, now: number) =>
  !quote || now - quote.quotedAt > (quote.source === 'manual' ? 24 * 60 : 10) * MINUTE;
