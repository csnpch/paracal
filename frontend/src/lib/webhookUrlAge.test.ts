import { describe, it, expect } from 'vitest';
import { WEBHOOK_URL_MAX_AGE_DAYS, getWebhookUrlAgeDays } from './webhookUrlAge';

describe('webhook URL age', () => {
  const now = new Date('2026-12-10T09:00:00Z');
  it('counts whole days since the URL was set', () => {
    expect(getWebhookUrlAgeDays('2026-12-10T08:00:00Z', now)).toBe(0);
    expect(getWebhookUrlAgeDays('2026-12-09T09:00:00Z', now)).toBe(1);
    expect(getWebhookUrlAgeDays('2026-11-10T09:00:00Z', now)).toBe(WEBHOOK_URL_MAX_AGE_DAYS);
  });
  it('returns null for a missing or invalid date and never goes negative', () => {
    expect(getWebhookUrlAgeDays(undefined, now)).toBeNull();
    expect(getWebhookUrlAgeDays('not a date', now)).toBeNull();
    expect(getWebhookUrlAgeDays('2026-12-11T09:00:00Z', now)).toBe(0);
  });
});
