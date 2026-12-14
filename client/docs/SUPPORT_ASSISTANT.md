# Support assistant, tickets and admin

Written for: whoever maintains FileViewerHub's support stack.

Replaces the third-party chatgrain widget with an assistant that answers from
this site's own viewer registry, and a ticket system whose replies land in
this app's admin area.

## Will it match the AIVideo assistant?

Yes, on the part that matters: **the model**. The AIVideo assistant calls an
OpenAI-compatible endpoint (Ollama Cloud, `gpt-oss:120b`). This one calls the
same interface with the same settings, so pointing both at the same provider
and model gives the same reasoning quality and the same latency. Nothing about
Next.js versus Hono/tRPC changes what the model produces.

Three differences, all deliberate:

| | AIVideo | FileViewerHub |
| --- | --- | --- |
| Streaming | No — its own comment notes tRPC's batch link has no streaming transport, so the reader waits for the whole answer | **Yes.** Route handlers stream natively, so tokens appear as produced |
| Knowledge base | 16KB hand-written about the video editor | **Generated from the viewer registry** on every request, plus hand-written privacy and troubleshooting |
| Dictation / read-aloud | Server-side Whisper + server TTS | **Browser Web Speech APIs.** Uploading a visitor's voice would contradict this site's entire promise |

The browser-speech choice has an honest cost: `SpeechRecognition` is Chrome,
Edge and Safari only, so the microphone button is hidden in Firefox rather
than shown and then failing. Read-aloud works everywhere.

## The part that maintains itself

`lib/support/knowledge.ts` builds the assistant's product knowledge from
[`config/viewerRegistryData.ts`](../src/config/viewerRegistryData.ts) at
request time. When anyone adds a viewer to the registry, the assistant can
answer questions about it on the **next message** — no rebuild, no prompt
edit, no second list to keep in sync.

What is generated:

- Every live viewer, grouped by category, with its route, extensions,
  per-viewer size limit, capabilities and whether a sample file exists.
- An extension-to-viewer map, so the model can say "we cannot open that yet"
  instead of guessing.
- Announced-but-unbuilt viewers, listed as unavailable and excluded from the
  available catalogue.
- Published blog guides, so it links to real articles.

What is hand-written, because it cannot be derived from a data structure: the
privacy model, account behaviour, and troubleshooting traps.

`lib/support/knowledge.test.ts` asserts the generated knowledge covers
**every** registry entry. If someone hard-codes a viewer list into the prompt
later, those tests fail. The current prompt is ~13KB (~3,300 tokens).

## Setup

### 1. Apply the schema

Run [`supabase/schema-support.sql`](../supabase/schema-support.sql) in the
Supabase SQL Editor, after `schema.sql`. It adds:

| Object | Purpose |
| --- | --- |
| `profiles.role` | `'user'` or `'admin'`, with a trigger preventing self-promotion |
| `is_admin()` | Used by RLS policies |
| `support_chats` | Stored transcripts, signed-in users only |
| `support_tickets` | Human handoff, with `access_key` for anonymous visitors |
| `purge_old_support_chats()` | The 90-day retention purge |
| `admin_overview()`, `admin_top_viewers()` | Dashboard aggregates |

### 2. Environment

```
LLM_BASE_URL=https://ollama.com/v1
LLM_API_KEY=<the Ollama Cloud key>
LLM_MODEL=gpt-oss:120b
VISION_LLM_MODEL=gpt-oss:120b

ADMIN_EMAILS=you@example.com
CRON_SECRET=<random string>
```

With `LLM_BASE_URL` unset the widget does not render at all — no launcher, no
apology. Everything else on the site is unaffected.

### 3. Retention cron

Stored transcripts are purged after 90 days by an endpoint rather than
pg_cron, so retention is visible in this repository:

```
0 4 * * * curl -fsS -X POST -H "x-cron-secret: $CRON_SECRET" \
            https://fileviewerhub.com/api/support/purge
```

### 4. nginx

The chat endpoint streams. nginx buffers proxied responses by default, which
would deliver the whole answer at once and throw away the main advantage. The
route sets `X-Accel-Buffering: no`, which nginx honours — but if streaming
still arrives in one lump, check for a `proxy_buffering on` override.

## Where a conversation lives

| Visitor | Transcript | Retention |
| --- | --- | --- |
| Anonymous | Their own browser (IndexedDB), never uploaded | Until they clear it |
| Signed in | `support_chats` | 90 days, then purged |
| Any, on a ticket | `support_tickets.transcript` snapshot | Ticket lifecycle |

Anonymous chats are deliberately never stored server-side: the only key we
could file them under is an IP address, and keeping chat logs against IPs on a
privacy-first site is worse than losing the thread on refresh.

## When the form appears, and when it must not

This was got wrong first time round. Asked *"is there any way to contact
support"*, the assistant replied that the question was outside what it covers
— the worst available answer to someone asking for the one thing the widget
can actually do. The cause was relying on the model alone to classify intent.

There are now three layers, in order:

**1. `wantsHuman()` — deterministic, before any model call.**
[`components/support/wantsHuman.ts`](../src/components/support/wantsHuman.ts)
matches the visitor's own words. On a hit the form opens immediately, no
tokens are spent, and the model never sees the message. It tolerates the
typos people actually make (`co+n+ta?c+t` matches "coontact", which is what
the reporting visitor typed).

**2. The prompt.** `[[NEED_HUMAN]]` now explicitly covers *any* question
about contacting support, reaching a person, reporting a problem or raising a
ticket, with a line stating that asking how to get help is never off topic.
This is the fuzzy layer that catches phrasings the regex misses.

**3. The footer button.** "Talk to a person" is permanently available, because
detection is a convenience and not the only route.

The counter-cases matter as much as the matches, and are tested:

| Visitor says | What happens | Form? |
| --- | --- | --- |
| "contact support", "talk to a human", "raise a ticket" | `wantsHuman` fires before the model | **Yes, instantly** |
| "does it support psd files?", "what formats are supported?" | Ordinary product question, answered from the registry | No |
| Account-specific, a suspected bug, a file that should open but does not | Model emits `[[NEED_HUMAN]]` | Yes |
| Off topic: maths, news, other software | Model emits `[[OFF_TOPIC]]`, example questions shown | **No** |
| Malware, bypassing encryption, abuse, deliberate nonsense | Refused outright in one sentence, `[[OFF_TOPIC]]` | **No** |

That last row is deliberate: an off-topic or hostile message must not be
routed to a person, because there is nothing for a person to do with it. A bot
that answers every awkward question with a contact form is just a slower
contact form.

`wantsHuman.test.ts` has 39 cases covering both directions. The important
negative is "does FileViewerHub support psd files?" — it contains the word
"support" and reads like a plea for help, but opening a form there would be a
worse failure than the bug this fixes.

## Opening a visitor's file in the right viewer

The paperclip in the composer takes any file and offers to open it in the
correct viewer.

**The file is never uploaded and never shown to the model.** Detection is
`resolveGlobalViewerForFile` — the same extension-plus-magic-bytes resolver
the site's global dropzone uses — running in the visitor's browser. On
confirmation the file goes into `FileContext` and the viewer page picks it up,
which is the identical path the nav's "Open File" button takes.

Three reasons it is built this way rather than sending the file to the model:

1. It would break the product's one promise. Someone who drops a database
   into a chat box has not agreed to upload it.
2. It would not work. A language model cannot parse a PSD, a SQLite page or a
   RAW sensor dump. The viewers already do that properly, in a worker.
3. It is instant and free, where an upload would be neither.

Three outcomes, all handled in
[`FileOpenOffer.tsx`](../src/components/support/FileOpenOffer.tsx): recognised
and within the limit (offers to open it), recognised but over that viewer's
size limit (says so rather than letting it fail on the page), and unsupported
(says the format is not supported yet, and notes the file was checked locally).

That last case is also the best possible source for the "requested file
formats" panel the dashboard still needs: it is exactly a visitor telling you
which viewer to build next.

## The false-claim sweeper

`lib/support/parseReply.ts` is ported from AIVideo, where it was developed
against real transcripts. It exists because an assistant that says *"I have
forwarded this to our team"* is the worst available failure: the visitor stops
chasing and nobody picks it up.

Two layers. The prompt asks for a `[[NEED_HUMAN]]` marker instead of a
promise, and this module strips the marker and opens the contact form. Then a
regex sweep removes any surviving claim of having contacted someone and
substitutes an honest sentence — prompts are followed most of the time, not
all of the time.

It is deliberately narrow: "I have escalated this to support" is removed,
while "our team keeps saved files for 90 days" and "contact support if it
happens again" are left alone. 27 tests in `parseReply.test.ts` cover both
directions, because over-matching would mangle legitimate answers.

`stripMarkersForStreaming` is new here, not ported: a marker can arrive split
across two stream deltas, and without holding back the tail the reader
briefly sees `[[NEED_HUM` appear in the message.

## Admin area

`/admin`, guarded in `proxy.ts` and again in the layout. Two ways to qualify:

1. `profiles.role = 'admin'` — the normal path, changeable without a deploy.
2. `ADMIN_EMAILS` — bootstrap and break-glass, since a fresh database has no
   admin and there would otherwise be no way to create the first one.

Admin routes verify the caller in application code and then read through the
service-role client, because the database cannot see the env allowlist.

Built: **Overview** (users, files, storage, shares, embeds, tickets, top
viewers), **Support tickets** (reply, status, internal notes), **Users**
(signup date, last sign-in, provider, per-account file and storage counts).

## What the requested dashboard still needs

Of the 24 areas requested, roughly 8 are live. The rest cannot be built yet
because **the data is not collected anywhere queryable**:
`utils/analytics.ts` sends to GA4 and `utils/viewerTelemetry.ts` sends to
Sentry, and neither can be joined against our own tables.

They share one foundation — an events table, an ingest API and client hooks —
after which each becomes a query. `components/admin/AdminOverview.tsx` lists
them in the UI as pending, with what each needs, rather than rendering zeros;
a panel reading "0 searches" would be read as "nobody searches", which is
false and worse than an honest gap.

Highest value in that group, for the least work: **requested file formats** —
logging the unsupported extensions visitors actually try to open tells you
which viewer to build next.

One privacy note for when that gets built: log **extension and size bucket,
never filenames** for anonymous visitors. That keeps the guarantee in the
privacy policy intact and costs almost nothing analytically.
