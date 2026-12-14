/**
 * How long raw event rows are kept.
 *
 * Longer than chat transcripts (90 days) because a year-on-year comparison
 * of viewer usage is genuinely useful, while an individual row stops being
 * interesting almost immediately. Enforced by purge_old_events, called from
 * the same cron endpoint that purges transcripts.
 */
export const EVENT_RETENTION_DAYS = 180;
