# Zero-Cost Deployment Guide (Vercel + Neon Postgres)

No credit or debit card is required. Use your `@abes.ac.in` email where supported.

## Step 1 — Create Free Neon PostgreSQL Database (~2 min)
1. Sign up at https://neon.tech (Free tier: 1 GB storage, 100 compute-hours/mo, **no card**).
2. Create a project named `cloudwise-abes`.
3. Copy the **Pooled connection string** (`postgresql://...?sslmode=require`).
4. *(Optional)* Tables and 4 showcase ABES scenarios auto-initialize on the first request! You can also run `src/db/schema.sql` manually in the Neon SQL Editor.

## Step 2 — Deploy to Vercel Hobby (~2 min)
1. Sign up / sign in at https://vercel.com with GitHub (Hobby free plan, **no card**).
2. Click **Add New → Project** and import `VedisVigourous/Cloud-Hackathon`.
3. Framework Preset is automatically detected as **Next.js**.
4. Open **Environment Variables** and add:
   - `DATABASE_URL` = *(your Neon pooled connection string)*
   - `ALLOW_LOCAL_DB` = `false`
   - `STUDENT_ROLL_NO` = *(your university roll number, e.g. `230032010XXXX`)*
   - `SESSION_SECRET` = *(any 32+ character random string)*
   - `DEMO_EVALUATOR_EMAIL` = `evaluator@abes.ac.in`
   - `DEMO_EVALUATOR_PASSWORD` = `CloudWise@2026` *(or a fresh marking password)*
   - *(Optional AI Bonus)* `HF_API_TOKEN` = *(free Hugging Face read token, no card)*
5. Click **Deploy**. Vercel automatically sets `VERCEL_GIT_COMMIT_SHA`, so `/health` immediately reports the exact 7-character Git commit SHA.

## Step 3 — Verify Before Submitting
- Open `https://<your-app>.vercel.app/health` and confirm HTTP 200 JSON with your `roll_no`, `"problem": 2`, `"database": "connected"`, and 7-char `commit`.
- Save a test scenario on the homepage, refresh the page, and open `/scenario/<id>` to verify persistence across reloads.
- Open `/compare` and `/how-we-decide`.
- Upload `CloudWise_Walkthrough_Video.mp4` to YouTube (Unlisted) or Google Drive ("Anyone with the link can view").
- Fill the remaining `[FILL]` fields in the Google Form using `CloudWise_Submission_Form_Responses.pdf`, and keep the app open/visited once daily during evaluation so free services stay warm.
- **Do not push or redeploy after the deadline!**
