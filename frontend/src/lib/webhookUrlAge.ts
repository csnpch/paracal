/** Days after which a Teams Workflows webhook should be recreated. */
export const WEBHOOK_URL_MAX_AGE_DAYS = 30;

const DAY_MS = 24 * 60 * 60 * 1000;

/** Whole days since the webhook URL was last set, or null when unknown. */
export function getWebhookUrlAgeDays(setAt: string | undefined, now: Date = new Date()): number | null {
  if (!setAt) return null;
  const time = Date.parse(setAt);
  if (Number.isNaN(time)) return null;
  return Math.max(0, Math.floor((now.getTime() - time) / DAY_MS));
}
