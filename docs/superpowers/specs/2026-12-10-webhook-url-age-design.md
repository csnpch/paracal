# Webhook URL age reminder — design (short)

Date: 2026-12-10

## Why

On 2026-12-10 the Teams Workflows flow behind the QA-AT webhook stopped posting
cards (its Microsoft Teams connection returned `Unauthorized`). Paracal never
noticed: a Power Automate webhook answers `202 Accepted` before the flow runs,
so the HTTP reply says nothing about delivery.

## Constraints found

- A synchronous `Response` action needs a Power Automate Premium license (the
  flow gets suspended without one).
- The Mail connector (`Send an email notification (V3)`) returns `Unauthorized`
  in the CJ tenant, so the flow cannot email a warning.
- Reading run history needs an Azure AD app and a stored user token.

## Approaches considered

1. **Chosen: URL age reminder.** Paracal records when each cronjob card's webhook
   URL was set and, after 30 days, tells the admin on the Cronjob page to
   recreate the workflow. Free, no Microsoft setup, no false "success" claims.
2. Health check + ack callback through the RSS connector. Deferred: needs flow
   changes and a public ack endpoint; can be added later.
3. Query run history through the Flow management API. Rejected: admin consent
   and an expiring token, the same failure mode as the original problem.

## Design

- New column `cronjob_config.webhook_url_updated_at` (`TIMESTAMP(3)`, not null,
  default now). Existing rows are backfilled from `updated_at`, the best known
  approximation of when the URL was last set.
- The timestamp resets only when `webhook_url` changes to a different value
  (create, or update with a new URL). Other edits and toggles leave it alone.
  There is no manual reset button (decided by the user).
- API: `webhook_url_updated_at` is returned with each cronjob config.
- Cronjob page, each card: "ใช้ URL นี้มาแล้ว N วัน" under the webhook URL.
  At 30 days or more it turns into a warning asking to create a new workflow
  and paste the new URL.

## Non-goals

Health checks, home-page alerts, email, delivery confirmation.
