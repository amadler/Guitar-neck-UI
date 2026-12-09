# Guitar Neck App — Deployment Problems (for external help)

## Project overview

A web app for learning guitar (scales, chords, intervals) with an AI tutor.  
**Stack:** Angular frontend + Node/Express backend + PostgreSQL, behind Caddy reverse proxy.  
**Hosting:** Single VPS (Virterion, Debian). Everything in Docker.

---

## What's broken (the one we can't fix)

After logging in, the app tries to save/load user progress and chat threads to the database. These requests fail with **503 Service Unavailable**.

**Affected endpoints:**
- `GET /api/chat/threads/:id/state` → 503
- `PUT /api/chat/threads/:id/state` → 503
- `DELETE /api/chat/threads/:id/state` → 503

The 503 is thrown by a try/catch block in Express with message `"Database unavailable"`. This means the database queries are throwing exceptions.

**What we tried:**
1. Ran database migrations (`docker compose run --rm migrate` using Drizzle ORM) — no errors, but 503 persists
2. The health endpoint (`GET /api/health`) works fine and confirms DB connection is OK
3. Other DB queries (login, register, user lookup) work fine — only the `session_state` and `chat_threads` tables seem affected

**Suspected cause:** The migration might not have created the `session_state` table properly, or there's a schema mismatch between the code and the database.

**What we need:** Someone to look at the backend code and figure out why these specific DB queries fail while others work. The backend is in `/guitar-neck-agent` repo, Express + Drizzle ORM + PostgreSQL.

---

## What we already fixed

These problems are solved, just for context:

1. **Login returned 405** — Caddy was catching all requests (including API) and trying to serve them as static files. Fixed by using Caddy's `handle` blocks to separate API routing from SPA routing.

2. **No redirect after login** — Browser cached an old HTML response for the `/api/me` endpoint. Fixed by adding `Cache-Control: no-store` headers.

3. **Wrong upload directory** — The deploy script was uploading frontend files to `/var/www/` but Docker mounts `./www/`, so Caddy was serving old files. Fixed by correcting the path.

4. **Docs outdated** — Documentation had wrong file paths. Updated.

---

## Files

- Backend repo: `c:\code\Guitar-neck-app\guitar-neck-agent`
- Frontend repo: `c:\code\Guitar-neck-app\Guitar neck UI`
- Deploy script: `scripts/deploy.sh`
- Caddy config: `Caddyfile.prod` (in backend repo)
- Docker compose: `docker-compose.prod.yml` (in backend repo)
- Session routes (the 503 culprit): `src/routes/session.ts` (in backend repo)
- DB schema: `src/db/schema/session_state.ts`, `src/db/schema/chat_threads.ts` (in backend repo)