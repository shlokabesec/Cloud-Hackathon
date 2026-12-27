# CloudWise — Service-Model & Cloud Cost Advisor

## 1. Project Overview

- **Project Name:** CloudWise (ABES Cloud Economics & Service-Model Advisor)
- **Student Name & Roll Number:** `[TO BE FILLED BY STUDENT — e.g., Full Name · 230032010XXXX]`
- **Section:** CSE 3
- **Problem Chosen:** Problem 2 — CloudWise (Service-Model and Cost Advisor)
- **Summary (≤ 15 words):** Advises startups on cloud models, ABES rate-card costs, elastic scaling, and break-even TCO. *(13 words)*

---

## 2. System Parameters

Every simulation parameter and fictional **ABES Cloud** rate card value lives in one single file for easy auditing and live viva edits:

- **Config file:** [`src/config/cloudwise.config.ts`](src/config/cloudwise.config.ts)

| Parameter | Value | Config Key |
| --- | --- | --- |
| Target utilisation | 70% per instance | `targetUtilisation: 0.7` |
| Minimum instances | 1, at every hour | `minimumInstances: 1` |
| Scale-up delay | 1 hour (new instance serves next hour) | `scaleUpDelayHours: 1` |
| Billing month | 30 days (720 hours) | `daysInMonth: 30`, `hoursInMonth: 720` |
| IaaS VM Small | ₹4/hr · 100 req/s (2 vCPU, 4 GB) | `rateCard.iaasTiers["iaas-small"]` |
| IaaS VM Medium | ₹8/hr · 200 req/s (4 vCPU, 8 GB) | `rateCard.iaasTiers["iaas-medium"]` |
| IaaS VM Large | ₹16/hr · 400 req/s (8 vCPU, 16 GB) | `rateCard.iaasTiers["iaas-large"]` |
| Reserved IaaS | 40% off, charged all 720 hours | `rateCard.reservedDiscountRate: 0.4` |
| PaaS app instance | ₹6/hr · 150 req/s | `rateCard.paas` |
| SaaS subscription | ₹150/user/month · Unlimited | `rateCard.saas` |
| On-premise server (= VM Large) | ₹2,40,000 / 36 mo + ₹3,000/mo upkeep · 400 req/s | `rateCard.onPremise` |
| Storage | ₹2 per GB-month | `rateCard.storagePerGbMonthInr: 2` |
| Data transfer out | ₹5 per GB | `rateCard.dataTransferOutPerGbInr: 5` |

**Scaling formula:**

```text
needed[h]  = max(1, ceil(rps[h] / (instanceCapacity * 0.70)))
running[h] = min(needed[h], h < scaleUpDelay ? needed[0] : needed[h - scaleUpDelay])
```

---

## 3. Technical Architecture

![CloudWise Architecture Diagram](docs/CloudWise_Architecture_Diagram.png)

*(Vector PDF version: [`docs/CloudWise_Architecture_Diagram.pdf`](docs/CloudWise_Architecture_Diagram.pdf))*

| Layer | Technology & Hosting | Service Model | Why This Model |
| --- | --- | --- | --- |
| **Frontend (UI)** | Next.js 15 App Router, React 19, Tailwind v4, Recharts · **Vercel Hobby** | **PaaS** | Zero server provisioning, automatic TLS/CDN, Git-triggered deployments, instant rollbacks. |
| **Backend (REST API)** | Next.js Route Handlers (`/api/*`, `/health`) · **Vercel Serverless Functions** | **PaaS / Serverless** | Stateless execution that scales to zero when idle and bursts horizontally on request spikes. |
| **Database** | PostgreSQL · **Neon Free** (or **Supabase Free**) | **PaaS / DBaaS** | Managed serverless Postgres with persistent storage across redeploys; no local disk state. *(Optional embedded PGlite is strictly for offline local dev.)* |
| **Object Storage** | Not required | — | Problem 2 stores structured JSON workload scenarios and estimates only. |
| **Source Control & CI/CD** | **GitHub** (public repository) → Vercel Git integration | **SaaS** | Managed VCS, commit SHA traceability (`VERCEL_GIT_COMMIT_SHA` exposed via `/health`). |
| **PDF Reports** | `jspdf` + `jspdf-autotable` in browser | Client-side | Zero server compute or storage overhead when downloading scenario reports. |
| **Optional AI Parser** | Hugging Face Inference API (free router, card-free) + local NLP fallback | **SaaS / API** | Parses plain-English briefs into structured workloads without any paid API key. |

**Statelessness:** Zero application state lives in server memory or ephemeral disk. Every saved scenario persists in PostgreSQL (`scenarios` table), and optional evaluator sessions use HMAC-SHA256 signed HTTP-only cookies.

---

## 4. Proof of Zero Cost

| Platform | Plan Used | Free-Tier Limits | Card Required? |
| --- | --- | --- | --- |
| **Vercel** | Hobby (Free) | ~100 GB bandwidth, 100 GB-hrs serverless functions, 100k invocations/mo | **No** |
| **Neon Postgres** | Free Tier | 1 GB storage, 100 compute-hours/mo, scales to zero after 5 min idle | **No** |
| **GitHub** | Free Public Repo | Unlimited public repositories & Git-push CI triggers | **No** |
| **Hugging Face** *(optional)* | Free Inference | Card-free rate-limited router; automatic deterministic fallback if unset | **No** |

> **Zero-cost confirmation:** No credit or debit card was entered on any platform, and no paid or pay-as-you-go plan was started.

---

## 5. Scaling to 800 Concurrent Users

If all **800 students** open CloudWise simultaneously during evaluation or a live class test:

1. **Static pages & estimator UI (Frontend):** Served from Vercel's global Edge CDN cache — handles 800+ concurrent browsers effortlessly with sub-100 ms delivery.
2. **Client-side recalculations:** Slider moves, curve edits, Recharts rendering, and PDF exports execute entirely in each student's browser (zero backend load).
3. **`POST /api/estimate`:** Stateless pure CPU math (~1 ms per call). Vercel auto-scales concurrent serverless function instances with zero shared memory contention.
4. **What fails first (bottleneck):** **Database connections on Neon Free** when 800 users hit `GET /`, `GET /api/scenarios`, or `POST /api/scenarios` at the exact same millisecond (plus cold-start latency if Neon scaled to zero after 5 min idle).
5. **How elasticity fixes it:**
   - Enable Neon's **PgBouncer pooled connection string** (`-pooler` hostname) so hundreds of serverless functions share a bounded Postgres connection pool instead of exhausting `max_connections`.
   - Keep `max: 5` pool size per Node instance and set `Cache-Control: s-maxage=30, stale-while-revalidate=60` on read-only scenario list responses for non-admin traffic.
   - Pre-warm the Neon compute endpoint and Vercel routes 2 minutes before live demos; add lightweight rate limiting on `POST /api/scenarios` if abused.
   - At true campus-wide scale beyond free tier, upgrade Neon compute autoscaling (0.25 → 4 CU) and add a read replica or Redis/Upstash cache for hot `/scenario/[id]` permalinks.

---

## 6. Setup and API

### Local Setup

```bash
git clone https://github.com/VedisVigourous/Cloud-Hackathon.git
cd Cloud-Hackathon
npm install
cp .env.example .env.local
# For quick local testing without a remote DB, set ALLOW_LOCAL_DB=true in .env.local
# For real Neon/Supabase testing, paste DATABASE_URL=postgresql://... instead
npm run dev
```

Run tests & checks:

```bash
npm run typecheck
npm test
npm run build
```

### Environment Variable Names (from `.env.example`)

- `DATABASE_URL` — Neon or Supabase PostgreSQL connection string (**required in production**)
- `ALLOW_LOCAL_DB` — `false` in production; set `true` locally to use persistent `.local-pgdata/` PGlite
- `STUDENT_ROLL_NO` — Returned by `GET /health`
- `GIT_COMMIT` — Optional 7-char commit override (Vercel auto-populates `VERCEL_GIT_COMMIT_SHA`)
- `SESSION_SECRET` — HMAC secret for optional evaluator session cookie
- `DEMO_EVALUATOR_EMAIL` — Seeded marking account email (`evaluator@abes.ac.in`)
- `DEMO_EVALUATOR_PASSWORD` — Password for optional evaluator demo login
- `HF_API_TOKEN` — Optional card-free Hugging Face Inference API token
- `HF_MODEL` — Optional model ID (default: `Qwen/Qwen2.5-7B-Instruct`)

### REST API Endpoints

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/health` | Mandatory check returning `{ roll_no, problem: 2, commit, status, database, dbEngine }` |
| `POST` | `/api/estimate` | Full recommendation, monthly breakdown, elasticity curve, SLA breaches, mixed plan & break-even JSON |
| `POST` | `/api/parse-workload` | Optional AI bonus: converts plain-English description to structured workload JSON |
| `GET` | `/api/scenarios` | Lists all saved scenarios from PostgreSQL |
| `POST` | `/api/scenarios` | Persists a scenario and returns its shareable `/scenario/{id}` slug |
| `GET` | `/api/scenarios/{id}` | Retrieves a single saved scenario by ID or slug |
| `DELETE` | `/api/scenarios/{id}` | Deletes a scenario (evaluator sign-in required for seeded ABES examples) |
| `POST` | `/api/auth/login` | Optional evaluator sign-in (sets HMAC-signed HTTP-only cookie) |
| `POST` | `/api/auth/logout` | Clears evaluator session cookie |
| `GET` | `/api/auth/me` | Returns current authenticated evaluator session or `null` |

Example `POST /api/estimate` call:

```bash
curl -X POST http://localhost:3000/api/estimate \
  -H "Content-Type: application/json" \
  -d '{
    "name": "ABES Campus ERP",
    "users": 800,
    "hourlyRps": [12,8,6,5,7,14,38,120,310,420,390,360,290,340,375,315,220,140,95,80,68,52,30,18],
    "storageGb": 350,
    "dataOutGb": 480,
    "requiresOsControl": false,
    "mustStayOnCampus": true
  }'
```

---

## 7. Important Links

- **Live Demo (Frontend):** `[PASTE VERCEL URL AFTER DEPLOY — see DEPLOY.md]`
- **Health Endpoint:** `[PASTE https://<your-app>.vercel.app/health]`
- **GitHub Repository:** https://github.com/VedisVigourous/Cloud-Hackathon
- **Demo Video (2–3 min):** `[UPLOAD CloudWise_Walkthrough_Video.mp4 TO UNLISTED YOUTUBE / DRIVE]`
- **Architecture Diagram:** [`docs/CloudWise_Architecture_Diagram.png`](docs/CloudWise_Architecture_Diagram.png) · [`docs/CloudWise_Architecture_Diagram.pdf`](docs/CloudWise_Architecture_Diagram.pdf)
- **Zero-Cost Deployment Guide:** [`DEPLOY.md`](DEPLOY.md)

---

## 8. Declaration

- **Individual work & verification note:** Review and confirm this declaration yourself before submitting. Do not submit until you have deployed the app with your own `@abes.ac.in` accounts, filled in your real roll number & URLs, and studied every file in `src/` so you can explain and live-edit `src/config/cloudwise.config.ts` during the 3-minute viva.
- **AI tools used:** **Google Antigravity (Gemini)** — used to assist with Next.js scaffolding, TypeScript cost/elasticity engine implementation, editorial UI styling, Recharts visualizations, documentation, architecture diagram layout, form-response PDF formatting, and walkthrough video voiceover scripting/narration generation. *(Declared transparently as permitted by hackathon rules.)*
