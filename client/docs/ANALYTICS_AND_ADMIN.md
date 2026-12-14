# Analytics pipeline and admin dashboard

Written for: whoever maintains FileViewerHub's admin area.

## Why this exists

The dashboard was blocked on one thing. Usage telemetry went to **GA4** via
`utils/analytics.ts` and errors went to **Sentry** via `utils/viewerTelemetry.ts`.
Neither can be joined against our own tables, so questions like "which viewer
fails most often in Safari" were unanswerable at any price.

Worse, the figures that *were* available came from `file_records`, which only
exists for signed-in users. On a site whose selling point is *no signup
required*, that is a small minority of real traffic — so "top viewer" was
real data and badly unrepresentative.

`public.events` fixes both.

## Privacy shape

Read this before adding a field.

**Never recorded:** filenames, file paths, file contents, IP addresses, raw
parser error strings, or any persistent visitor identifier.

**Recorded:** viewer id, outcome, extension, coarse size band, our own error
code and phase, duration, browser/OS/device *family*, pathname without query
string, search terms with result counts, blog slugs.

**Session id** is a random value in `sessionStorage`. It dies with the tab, is
not a cookie, and cannot link two visits. It exists so the funnel can count
*people* rather than *events*. The deliberate cost: returning visitors cannot
be measured, and a funnel percentage treats a second visit as a second
person. Keeping it tab-scoped is the trade. **Do not promote it to
`localStorage`** without revisiting the privacy policy.

**Search terms are stored.** This is the one field a visitor could type
something personal into. It is the most useful field here — "what are people
looking for that we do not have" — so it stays, lowercased and truncated to
80 characters, and it is disclosed in privacy policy section 4b.

Retention: 180 days for event rows, enforced by `purge_old_events` from the
same cron entry that purges chat transcripts.

## Setup

Run the migrations in order, in the Supabase SQL editor:

| File | Adds |
| --- | --- |
| `schema.sql` | accounts, file history, saved files |
| `schema-support.sql` | chat, tickets, admin roles, `is_admin_or_service()` |
| `schema-analytics.sql` | requested formats, auth stats, embed stats |
| `schema-events.sql` | the events table and its seven aggregates |

All are re-runnable. Until `schema-events.sql` is applied, the Insights tab
shows "run this migration" rather than empty tables — an empty table reads as
"no activity", which would be a lie.

Then extend the cron entry, which now purges both:

```
0 4 * * * curl -fsS -X POST -H "x-cron-secret: $CRON_SECRET" \
            https://fileviewerhub.com/api/support/purge
```

## How events get collected

**One sink covers every viewer.** `trackEvent` in `utils/analytics.ts` is the
funnel all 27 viewers already call, so `mirrorToOwnPipeline` hooks there
rather than at 20-odd call sites. A viewer added tomorrow is covered with no
extra work, and none can be forgotten.

| Event | Fired from | Carries |
| --- | --- | --- |
| `viewer_open` | `ViewerPageLayout.handleFileSelect` — the single path every drop, picker, sample and handover takes | viewer, extension, size band |
| `parse_success` | the existing GA helper, via the sink | duration |
| `parse_error` | same | our error code, phase |
| `viewer_click` | nav, homepage hero | viewer, source |
| `search` | mobile drawer search, on the debounced value | term, result count |
| `blog_read` | `PageEvent` in the article page | slug |

`PageEvent` is a component rather than a hook because the blog is a Server
Component and must stay statically generated for SEO. Verified: `/blog/[slug]`
still builds as `●` (SSG) with it in place.

Batching: events queue for 5s or 25 events, and flush on `pagehide` and
`visibilitychange` via `sendBeacon`, which survives the navigation that
usually follows the last event.

## Validation

All server-side validation lives in `lib/analytics/ingest.ts`, separate from
the route so it can be tested. 30 tests in `ingest.test.ts`.

The important ones:

- **The name allowlist.** An unknown event name is dropped, not stored.
  Without it a public write endpoint becomes whatever any caller wants.
- **`clampString` keeps spaces and punctuation.** An earlier version used an
  over-broad character class that stripped spaces and hyphens, which would
  have mangled every search term into `opencsvfile`. There is a test for it.
- **Tablet is checked before mobile.** An iPad's user-agent contains
  `Mobile/15E148`, so the obvious ordering files every iPad as a phone and
  quietly corrupts the desktop/mobile split. Caught by a test, not by review.
- Route strips query strings and hashes; a query string can carry a filename
  someone pasted.

## Admin screens

| Screen | Source |
| --- | --- |
| **Overview** | accounts, files, storage, shares, embeds, auth breakdown, requested formats, most-embedded viewers, system health |
| **Insights** | funnel, viewer analytics for all visitors, grouped error log, searches, clicks, blog, browsers |
| **Support tickets** | reply, status, internal notes, pre-ticket transcript |
| **Users** | signup, last seen, provider, files opened/saved/uploaded/shared, storage |

Access: `profiles.role = 'admin'`, or the `ADMIN_EMAILS` allowlist as a
bootstrap. Admin routes verify the caller in application code — the database
cannot see the allowlist — then read through the service-role client.

**`is_admin_or_service()` exists for a reason.** An `is_admin()`-only guard
inside those functions rejected every dashboard query with "admin only",
because `auth.uid()` is NULL for the service-role client. That bug 500'd the
whole overview page and was only found by calling the RPCs directly against
the live project. If you add an aggregate, use `is_admin_or_service()`, and
never grant EXECUTE to `anon`.

## What still is not built

Everything that only needed the pipeline is done. What remains needs
something else:

| Area | Blocked on |
| --- | --- |
| Traffic sources | GA Data API connection |
| SEO overview | Search Console API connection |
| Feedback / viewer requests | a feedback form and its own table |
| Content management | a UI over the registry and blog loader |
| Admin audit log | recording admin actions as they are added |
| Alerts | thresholds over events, plus a notification channel |
| Exports (CSV) | straightforward now; nobody has asked for a specific format |

The two highest-value next steps are **alerts** (the error log now has the
data to fire on) and **CSV export** (cheap, and it is how a CEO actually
wants to receive this).
