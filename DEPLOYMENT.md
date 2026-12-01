# Deploying FORGE (self-hosted, single owner)

> Deploying to **Vercel** instead? See [DEPLOY_VERCEL.md](DEPLOY_VERCEL.md).

FORGE runs as one Docker stack on a server you control:

| Service | Purpose |
|---|---|
| `forge` | The app (Next.js standalone server). Photos live in the `forge-data` volume (`/data`). |
| `db` | PostgreSQL 17 (data in the `forge-db` volume). |
| `caddy` | HTTPS reverse proxy with automatic Let's Encrypt certificates and HSTS. The only service with open ports (80/443). |
| `ollama` *(optional, `--profile ai`)* | Local AI for the assistant. Without it the assistant runs in rules mode. |

## 1. Requirements
- A Linux server (VPS or home server) with Docker + Docker Compose v2.
- A domain name with an A/AAAA record pointing to the server (e.g. `forge.example.com`).
- Ports 80 and 443 open to the internet (Caddy needs both for certificates).
- RAM: ~1 GB for FORGE + Caddy. Add ~4 GB if you run the AI profile with `llama3.2:3b`.

## 2. Configure
```bash
git clone <your-repo> forge && cd forge
cp .env.example .env
node scripts/hash-password.mjs        # or: docker run --rm -it -v "$PWD":/w -w /w node:24 node scripts/hash-password.mjs
```
Paste the two printed lines (`FORGE_PASSWORD_HASH`, `FORGE_SESSION_SECRET`), your `FORGE_DOMAIN` and a strong `POSTGRES_PASSWORD` into `.env`.
- Use a password of at least 12 characters. Only its scrypt hash is stored.
- Keep `.env` private (it is git-ignored and excluded from the Docker image).
- If either value is missing the container refuses to start — FORGE never runs without a login.

## 3. Start
```bash
docker compose up -d --build                 # app + HTTPS
# or, with local AI:
docker compose --profile ai up -d --build
docker compose exec ollama ollama pull llama3.2:3b    # ~2 GB, once
```
Open `https://<your domain>` and sign in. Check health: `curl https://<your domain>/api/health` → `{"status":"ok"}`.

## 4. Move your existing data (optional)
Before signing in for the first time, copy your SQLite data into the server's Postgres with the import script (it never modifies the SQLite file and refuses to merge into a non-empty database). Temporarily publish the database port to your PC only, or run the script on the server with Node 22.5+:
```bash
# on the server, from the project folder
docker compose exec db psql -U forge -c "select 1"          # db is up
DATABASE_URL="postgresql://forge:<POSTGRES_PASSWORD>@localhost:5432/forge" DATABASE_URL_UNPOOLED="$DATABASE_URL" node scripts/migrate-sqlite-to-postgres.mjs ./dev.db
```
(For this, add `ports: ["127.0.0.1:5432:5432"]` to the `db` service temporarily and copy `prisma/prisma/dev.db` to the server.)

## 5. Backups
```bash
docker compose exec -T db pg_dump -U forge forge > forge-$(date +%F).sql      # database
docker run --rm -v forge_forge-data:/data -v "$PWD":/out alpine tar czf /out/forge-photos.tgz -C /data .
```
Schedule the first line daily with cron. Restore: `docker compose exec -T db psql -U forge forge < forge-YYYY-MM-DD.sql` (into an empty database).

## 6. Updating
```bash
git pull
docker compose up -d --build
```
Database migrations in `prisma/migrations` are applied automatically at startup (never destructive; data is never reset).

## 7. Security model
- **Login:** single owner password (scrypt), HMAC-signed `httpOnly`, `SameSite=Lax`, `Secure` session cookie, 30-day expiry. Changing the password or `FORGE_SESSION_SECRET` signs out every session.
- **Every page and API requires the session**, including progress photo files. Public: `/login`, `/api/health`, static assets, and the Apple Health ingest endpoint (separate per-profile bearer token).
- **Brute force:** 5 failed logins per client per 15 min, plus a global ceiling of 50 per 15 min.
- **CSRF:** state-changing API requests from another site (foreign `Origin`) are rejected.
- **Headers:** Content-Security-Policy (same-origin only), `X-Frame-Options: SAMEORIGIN`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`; HSTS from Caddy.
- **Errors:** production API errors return a generic message; details go to the server log only (`docker compose logs forge`).
- **Uploads:** JPEG/PNG/WebP only, content-sniffed, 15 MB max, stored outside the web root, served only through an authenticated route.
- The app container has no published ports; only Caddy is reachable.

## 8. Apple Health (iPhone Shortcut)
With FORGE on a public HTTPS domain, the Shortcut can reach it from anywhere. Create the token in **Settings → Integrations** and use `https://<your domain>/api/integrations/apple-health` as the URL.

## 9. Troubleshooting
| Symptom | Fix |
|---|---|
| Container exits: "FORGE_PASSWORD_HASH and FORGE_SESSION_SECRET must be set" | Fill both in `.env`, then `docker compose up -d`. |
| Caddy can't get a certificate | DNS must point to the server and ports 80/443 must be open. `docker compose logs caddy`. |
| Assistant says "Rules mode — local AI offline" | Start with `--profile ai` and pull a model (step 3). |
| Login loops back to the login page on plain HTTP | Cookies are `Secure` by default; only for a trusted LAN without HTTPS set `FORGE_COOKIE_SECURE=false`. |

## 10. Local development (unchanged)
Set `DATABASE_URL` and `DATABASE_URL_UNPOOLED` in `.env` to a Postgres database (e.g. a free Neon branch), then `npm install && npx prisma migrate deploy && npm run dev`. With no `FORGE_PASSWORD_HASH`/`FORGE_SESSION_SECRET` set, login is off in development only. Don't run `next build` while `next dev` is running (it puts the dev server into a reload loop) — stop it first or restart it afterwards.
