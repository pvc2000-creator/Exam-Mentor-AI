# Free pilot deployment (Vercel Hobby + Neon Free)

For a private trial with one or two students on their phones, at ₹0 a month. About 30 minutes.
You need: a GitHub account (already have), and to sign up at vercel.com and neon.com with it. No card.

## 1. Database (Neon)

1. Sign in at https://neon.com with GitHub. Create a project named `exammentor-pilot`.
   **Region: AWS Asia Pacific (Singapore)**. Postgres version: the default (16 or newer).
2. Open **Connect**. Copy two connection strings and keep them private (never paste them into chat or GitHub):
   - **Pooled** (host contains `-pooler`) → used by the app.
   - **Direct** (pooling switched off) → used once from your computer for setup.
3. On your computer, in the repository folder (Node 22 installed):

   ```sh
   npm ci
   read -rs -p 'Direct Neon URL: ' DATABASE_URL; export DATABASE_URL; echo   # PowerShell: $env:DATABASE_URL = Read-Host 'Direct Neon URL'
   npx prisma migrate deploy      # creates the tables
   npm run db:seed                # exam configuration + question bank (creates no users)
   # or: SEED_AI_AUTHORED=false npm run db:seed, then add GK only via reviewed sheets (docs/question-review.md)
   npm run admin:create           # your admin login (12+ characters)
   npm run student:create         # the student's login; or use invite mode below
   unset DATABASE_URL
   ```

   Never run `db:reset`, `prisma migrate reset`, `loadtest` or `simulate:learners` against this database.

## 2. App (Vercel)

1. Sign in at https://vercel.com with GitHub (Hobby plan). **Add New → Project →** import `exam-mentor-ai`.
2. Framework: Next.js (auto). Leave build settings as detected: `npm install` runs `prisma generate`
   automatically and `vercel.json` pins the functions to Singapore (`sin1`), next to the database.
3. Environment variables (Production):

   | Name | Value |
   |---|---|
   | `DATABASE_URL` | the **pooled** Neon URL |
   | `SECURE_COOKIES` | `true` |
   | `AI_PROVIDER` | `none` |
   | `ALLOW_PROVISIONAL_QUESTIONS` | `true` for now (GK has no human-reviewed items yet; they are labelled) |
   | `REGISTRATION_MODE` | `closed` (you create accounts) or `invite` |
   | `INVITE_CODE` | only for `invite`: a long random code you send to the student privately |
   | `CRON_SECRET` | any long random string (no scheduler is needed; overdue tests submit when the student returns) |

4. **Deploy.** Open the `https://<project>.vercel.app` address in a private window on your phone, using mobile data.
   If you see a Vercel sign-in page, turn off **Settings → Deployment Protection → Vercel Authentication**
   for Production (the app has its own login).
5. Sign in as admin → **Admin → News** to post exam updates, **Admin → Students** to follow the student's error log.

## 3. Hand over to the student

Send the address and their login (or the invite code) in a private message. Tell them the first page load
after a quiet period can take a few seconds while the free database wakes up.

## Limits and what happens if they are hit

- Vercel Hobby: personal, non-commercial use; 4 CPU-hours and 1M function calls a month. Over the limit the
  project pauses (no bill). One or two students use a small fraction of this.
- Neon Free: 1 GB storage, 100 compute-hours a month per project, sleeps after 5 minutes idle.
- Backups: `pg_dump --format=custom --no-owner --file=pilot.dump "<direct URL>"` from your computer, weekly.

Updating later: push to `main` (or merge a pull request) and Vercel redeploys. If a pull request adds a
migration, run `npx prisma migrate deploy` with the direct URL **before** merging.
