# Deploying FORGE to Vercel

FORGE on Vercel uses:

| Need | Vercel service | Set up in step |
|---|---|---|
| Database | **Neon Postgres** (Vercel Marketplace, free tier) | 3 |
| Progress photos | **Vercel Blob**, *private* store (free tier) | 4 |
| Login | Your own password hash in environment variables | 5 |

What's different from running it on your PC:
- **Local AI (Ollama) can't run on Vercel.** The assistant works in rules mode: logging, questions about your data and built-in coaching answers all work, but open-ended questions get no AI answers.
- Photos are shrunk in the browser before upload (longest side 2560 px, JPEG), because Vercel limits uploads to 4.5 MB per request.

---

## 1. Prepare your PC (one time)

The project now uses Postgres everywhere, so your local copy needs a Postgres database too. The simplest route is a free **Neon development branch** (set up in step 3), or any local Postgres.

1. Commit your work. Your personal database files are no longer tracked by git.
2. Push the project to a **private** GitHub repository.
   ```powershell
   git remote add origin https://github.com/<you>/forge.git
   ```
   ```powershell
   git push -u origin master
   ```

## 2. Create the Vercel project

1. Sign in at **vercel.com** → **Add New… → Project** → import your `forge` repository.
2. Framework preset: **Next.js**, detected automatically. Leave build settings as they are: Vercel runs the project's `vercel-build` script (`prisma generate && prisma migrate deploy && next build`).
3. Click **Deploy**. **This first build fails** with a database error, which is expected because there is no database yet. Continue with step 3.

## 3. Add the database (Neon)

1. Open your project on vercel.com → **Storage** tab → **Create Database** → choose **Neon** (Serverless Postgres) → **Continue**.
2. If asked, choose **Create New Neon Account** → **Continue** → pick your team → **Continue**.
3. **Configuration and Plan:**
   - **Region:** the one closest to you (e.g. Singapore `ap-southeast-1` or Mumbai if offered, for India).
   - **Auth:** turn it **off**. FORGE has its own login and doesn't use Neon's.
   - **Realtime:** leave off.
   - **Plan:** Free. Then **Continue** → **Create**.
4. When "Your Neon database is ready" appears → **Continue** → **Connect a Project**:
   - Project: **forge**.
   - Environments: **Production** and **Preview** (add **Development** too if you'll use the Vercel CLI locally).
   - **Custom Prefix:** leave **empty**. FORGE expects the plain names `DATABASE_URL` and `DATABASE_URL_UNPOOLED`.
   - Leave **Sensitive** on → **Connect**.
5. Check: project **Settings → Environment Variables** now lists `DATABASE_URL` and `DATABASE_URL_UNPOOLED`, among others.
6. **Connection string for your PC** (needed for step 7 and local development): Storage → your database → **Open in Neon** → **Connect** button → toggle **Connection pooling** off for the direct string or on for the pooled one → copy. Because the Vercel variables are Sensitive, you can't read them back in Vercel; the Neon console is where you copy them.
7. Optional, for local development: in the Neon console create a **branch** named `dev` and put its two strings in your PC's `.env`:
   ```
   DATABASE_URL=postgresql://...pooled...?sslmode=require
   DATABASE_URL_UNPOOLED=postgresql://...direct...?sslmode=require
   ```

## 4. Add photo storage (Vercel Blob)

1. **Storage** tab → **Create** → **Blob** → name it `forge-photos` → access **Private** (this can't be changed later) → choose the same region as the database → **Create**.
2. **Connect to Project** → **forge** → Production and Preview → **Connect**. The default connection (OIDC) is fine and the most secure: Vercel adds `BLOB_STORE_ID` and rotates the credentials automatically. You don't need the optional read-write token.
3. Check: **Settings → Environment Variables** lists `BLOB_STORE_ID`.

## 5. Set your login

On your PC, in the project folder:
```powershell
node scripts/hash-password.mjs
```
Enter a password of at least 12 characters. In Vercel → **Settings → Environment Variables**, add the two printed values for **Production** (and Preview, if you use previews), marked **Sensitive**:

| Name | Value |
|---|---|
| `FORGE_PASSWORD_HASH` | the `scrypt:…` line |
| `FORGE_SESSION_SECRET` | the random line |

Don't add `FORGE_COOKIE_SECURE`; Vercel is always HTTPS.

## 6. Deploy

**Deployments → ⋯ on the failed deployment → Redeploy.** The build now creates all tables (`prisma migrate deploy`) and finishes. Open `https://<project>.vercel.app/api/health` and check it returns `{"status":"ok"}`.

> ⚠️ If you want to bring over your existing data, **don't sign in yet**. Signing in creates a fresh empty profile, and the import (step 7) refuses to merge into a database that already has data.

## 7. Bring over your existing data (optional, recommended)

Your current data is in `prisma/prisma/dev.db` on your PC. Copy it into Neon with the included script. It opens the SQLite file **read-only**, refuses to write into a non-empty database, and checks every table's row count at the end.

In PowerShell, from the project folder, using the **direct** (unpooled) connection string of the **production** database (Neon console → Connection details):
```powershell
$env:DATABASE_URL = "postgresql://...direct...?sslmode=require"; $env:DATABASE_URL_UNPOOLED = $env:DATABASE_URL
```
```powershell
node scripts/migrate-sqlite-to-postgres.mjs prisma/prisma/dev.db --dry-run
```
```powershell
node scripts/migrate-sqlite-to-postgres.mjs prisma/prisma/dev.db
```
It should end with `Done — all 32 tables match`. Then sign in at your Vercel URL.

Run the same commands against your Neon `dev` branch to get your data locally too. Close the PowerShell window afterwards so the production URL isn't left in that session.

## 8. Use it

- Sign in at `https://<project>.vercel.app`. Install it on your phone: open the URL in Safari/Chrome → **Add to Home Screen**.
- **Apple Health Shortcut:** create a token in **Settings → Integrations** and use `https://<project>.vercel.app/api/integrations/apple-health`. No firewall setup is needed; Vercel is reachable from anywhere over HTTPS.
- **Custom domain (optional):** Project → **Settings → Domains**.

## 9. Updating

Push to GitHub. Vercel builds and deploys automatically, and new database migrations are applied during the build.

## 10. Backups

- **Neon** keeps point-in-time history (restore window depends on your plan): Neon console → **Branches → Restore**.
- **FORGE export:** Settings → Data → export a JSON backup any time.
- Optional full dump from your PC: `pg_dump "<direct connection string>" > forge.sql` (needs the PostgreSQL client tools).

## Troubleshooting

| Symptom | Fix |
|---|---|
| Build fails: `Environment variable not found: DATABASE_URL` | Step 3 not done, or the database isn't connected to all environments. |
| Site shows "Login isn't configured" | `FORGE_PASSWORD_HASH` / `FORGE_SESSION_SECRET` missing for this environment (step 5), then redeploy. |
| Error mentioning `prepared statement "s0" already exists` | Add `&pgbouncer=true` to the end of `DATABASE_URL` in Vercel, then redeploy. |
| Import says "Target database is not empty" | You signed in before importing. In the Neon console, reset the branch (or create a fresh one and reconnect it), redeploy, then import before signing in. |
| Photo upload fails | Check `BLOB_STORE_ID` (or `BLOB_READ_WRITE_TOKEN`) exists for this environment (step 4) and the store is **Private**; redeploy after connecting. |
| "Too many failed attempts" | Wait 15 minutes. The limit applies to everyone, including you. |
| Assistant shows "Local AI is not available on Vercel" | Expected. See the note at the top. |
