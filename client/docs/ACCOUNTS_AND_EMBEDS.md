# Accounts, saved files and embeds

Written for: whoever deploys and maintains FileViewerHub.

This describes the account system (sign-in, file history, saved files) and the
two kinds of embed. It covers what to configure, what the privacy guarantees
are, and where the code lives.

## The one thing to understand first

**Nothing here is required.** With no Supabase environment variables set, the
site behaves exactly as it did before: every viewer works, files are parsed in
the browser, and the account UI hides itself. `isSupabaseConfigured()` gates
every account code path, and `proxy.ts` short-circuits.

That is deliberate — the site can be deployed, and can keep running, if the
account backend is ever unavailable or removed.

## Setup

### 1. Create the Supabase project

Create a project at [supabase.com](https://supabase.com). From
**Project Settings → API Keys**, copy the project URL, the **publishable**
key (`sb_publishable_...`) and a **secret** key (`sb_secret_...`).

These replaced the old `anon` and `service_role` JWTs. They are drop-in
equivalents, and the legacy keys are deprecated at the end of 2026. The code
accepts either naming, so an existing deployment does not break when you
swap keys.

### 2. Apply the schema

Open the Supabase **SQL Editor** and run [`supabase/schema.sql`](../supabase/schema.sql).
It is re-runnable, and creates:

| Object | Purpose |
| --- | --- |
| `public.profiles` | Display name, avatar, `keep_history` preference. One row per auth user, created by a trigger. |
| `public.file_records` | One row per opened file. Metadata only unless the user opted in to uploading. |
| `saved-files` storage bucket | Private. Holds only opt-in uploads, capped at 25MB per object. |
| `account_storage_used()` | Sums a user's uploaded bytes, for quota checks. |

Row-level security is on for both tables and for the bucket. Every policy keys
off `auth.uid()`, so a user can only ever read or write their own rows and
their own objects.

### 3. Configure environment variables

Copy [`env.example`](../env.example) to `.env.local` for development, and set
the same values on the VPS for production.

```bash
cp env.example .env.local
```

```
NEXT_PUBLIC_SUPABASE_URL=https://<project>.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
SUPABASE_SECRET_KEY=sb_secret_...
```

The values must be in `.env.local`. Next.js never reads `env.example` — that
file is only a committed template, so putting real keys in it both fails to
work and risks committing a secret.

Accepted aliases, for deployments still on legacy keys:
`NEXT_PUBLIC_SUPABASE_ANON_KEY` and `SUPABASE_SERVICE_ROLE_KEY`.

The secret key must **never** get a `NEXT_PUBLIC_` prefix — it bypasses row
level security entirely. It is read only by
[`src/lib/supabase/admin.ts`](../src/lib/supabase/admin.ts), and only to serve
a shared file to a visitor who has no session. Leave it blank and per-file
sharing switches off; everything else still works.

**Restart the dev server after changing `.env.local`** — Next.js reads env
files at startup, so a running server will keep reporting that accounts are
not configured.

On the VPS these need to reach the `next build` and the pm2 process. The
deploy workflow already forwards `SENTRY_AUTH_TOKEN` this way — add the
Supabase variables to the server's environment (or an `.env.local` on the box)
the same way.

### 4. Configure auth providers

In **Authentication → Providers**, enable Email, and Google and Apple if you
want the social buttons to work. The sign-in UI shows those buttons regardless;
they will error until the provider is configured.

In **Authentication → URL Configuration** set:

- **Site URL**: `https://fileviewerhub.com`
- **Redirect URLs**: `https://fileviewerhub.com/auth/callback` and
  `http://localhost:3000/auth/callback`

### 5. Browse dev on `localhost`, not `0.0.0.0`

`npm run dev -- --hostname 0.0.0.0` binds on all interfaces, which is useful
for testing from a phone, but `http://0.0.0.0:3000` is not an address a
browser can navigate to — Firefox refuses it outright. If you browse there,
every auth redirect inherits that origin and dead-ends.

`NEXT_PUBLIC_SITE_URL` is the fix, and [`src/lib/siteUrl.ts`](../src/lib/siteUrl.ts)
rewrites a `0.0.0.0` host to `localhost` as a backstop. Open
`http://localhost:3000` regardless.

### 6. Optional: make email links work across devices

By default `{{ .ConfirmationURL }}` sends the user through Supabase's verify
endpoint, which lands back on `/auth/callback?code=...`. Exchanging that code
requires the PKCE verifier cookie written when the flow began, so the link
only works **in the same browser that signed up**. Opening it on a phone
fails.

To lift that restriction, edit the **Confirm signup** template under
**Authentication → Email Templates** to link at the callback directly with a
token hash:

```html
<a href="{{ .SiteURL }}/auth/callback?token_hash={{ .TokenHash }}&type=signup&next=/account">
  Confirm your email
</a>
```

`/auth/callback` already handles both shapes — it verifies a `token_hash`
with `verifyOtp`, which needs nothing from the originating browser. Nothing
in the code needs changing to switch.

## Where a saved file actually lives

This is the part worth being precise about, because it is the site's core
promise.

| User action | Where the bytes go |
| --- | --- |
| Opens a file, signed out | Browser memory only. Nothing recorded. |
| Opens a file, signed in | Browser memory. A metadata row is written (name, size, type, viewer, time) unless history is off. |
| Presses **Save** | Browser IndexedDB on that device. Still no bytes sent to us. |
| Presses **Save** with **To my account** ticked | Uploaded to the private `saved-files` bucket, in addition to the local copy. |

So the default remains local-only, and an upload requires a deliberate tick.
The account page shows both figures separately, and the file list badges each
row with "On this device" and/or "In your account".

Limits live in [`src/lib/supabase/config.ts`](../src/lib/supabase/config.ts):
25MB per file, 250MB per account. The per-file cap is enforced twice — in the
storage bucket, and in the `upload-url` route before a signed URL is issued.

### The upload handshake

Uploads do not stream through Next.js. Instead:

1. `POST /api/files/upload-url` — the server checks ownership, per-file size
   and remaining quota, then issues a signed upload URL.
2. The browser writes straight to Supabase Storage with that URL.
3. `POST /api/files/confirm` — the server verifies the object exists before
   marking the record as uploaded.

Step 1 is what makes the quota enforceable; letting the browser write directly
to storage would leave nothing to enforce it. Step 3 is what stops an abandoned
upload from showing as "saved to your account".

## Embeds

Two distinct things, both reachable from the **Embed** button in the viewer
dock and from **Embed this viewer on your site** under any viewer's dropzone.

### Blank viewer widget — `/embed/<viewer>-viewer`

A chrome-less viewer that a site owner drops into their page. Their visitors
open their *own* files, parsed in their own browser. No account involved, works
for all 27 live viewers, and is statically prerendered.

```html
<iframe src="https://fileviewerhub.com/embed/csv-viewer"
        width="100%" height="640" loading="lazy"></iframe>
```

### Single shared file — `/embed/f/<token>`

Renders one specific uploaded file. Requires that the file was uploaded to the
account (there has to be something to serve), and that the owner turned
embedding on. `/s/<token>` is the same thing as a normal page rather than an
iframe.

Sharing is off by default. When enabled, the owner gets an unlisted token and
can additionally set a password, set an expiry, or rotate the token to kill
previously shared links. Every one of those gates is enforced server-side in
[`resolveSharedFile()`](../src/lib/account/sharedFiles.ts) — the client is
never trusted with the decision. Signed URLs handed out last 5 minutes.

### Framing headers

`next.config.ts` allows `frame-ancestors *` on `/embed/*` only. Every other
path gets `X-Frame-Options: SAMEORIGIN` plus `frame-ancestors 'self'`, so the
viewers and the account area cannot be framed by a hostile page.

`ThirdPartyScripts` skips analytics and the chat widget on `/embed` and `/s`
routes, so embeds do not drop a chat bubble onto someone else's site.

## Code map

| Path | Role |
| --- | --- |
| `src/lib/supabase/` | Browser, server, and service-role clients; env gate. |
| `src/lib/siteUrl.ts` | Resolves this deployment's public origin for auth redirects. Covered by `siteUrl.test.ts`. |
| `src/app/auth/callback/route.ts` | Handles both `token_hash` (email) and `code` (OAuth/PKCE) flows. |
| `src/proxy.ts` | Canonical host/HTTPS redirects **and** session refresh. Session work is scoped to `/account`, `/login`, `/signup` so viewer pages pay nothing. |
| `src/context/AuthContext.tsx` | Client-side user + profile state. |
| `src/lib/storage/localFileStore.ts` | IndexedDB store for on-device saves. Every call resolves rather than throws. |
| `src/app/api/history/` | List, record, update and delete file records. |
| `src/app/api/files/` | Upload handshake, owner downloads, shared-file resolution. |
| `src/components/account/SaveFileDock.tsx` | The in-viewer overlay that records views and offers save/embed. |
| `src/components/embed/` | Embed dialog, frame, viewer host, shared-file loader. |
| `src/app/account/` | The profile page. |

## Things to watch

- **`SaveFileDock` is an overlay.** It is rendered as a fixed-position sibling
  of the dashboard in `ViewerPageLayout`, precisely so it cannot disturb the
  layout of any of the 27 viewers. Keep it that way.
- **`fileWidget` in `ViewerPageLayout`** is the extracted upload card, shared
  between the marketing page and the embed. Changing one changes both.
- **History is opt-out, not opt-in.** It is on by default for signed-in users
  because that is what makes the feature useful, and it is disclosed in the
  privacy policy and switchable in account settings. If that tradeoff is ever
  revisited, `profiles.keep_history` is the single switch.
