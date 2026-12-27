import crypto from "node:crypto";
import path from "node:path";
import type { EstimateResponse, SavedScenarioRecord, WorkloadInput } from "./types";
import { WORKLOAD_TEMPLATES } from "./templates";
import { runCloudWiseEstimate } from "./calculator";
import { hashPassword } from "./auth";

interface SqlResult<T = Record<string, unknown>> {
  rows: T[];
}

interface SqlClient {
  engine: "postgres" | "pglite-local";
  query<T = Record<string, unknown>>(text: string, params?: unknown[]): Promise<SqlResult<T>>;
}

declare global {
  // eslint-disable-next-line no-var
  var __cloudwiseDbClient: Promise<SqlClient> | undefined;
  // eslint-disable-next-line no-var
  var __cloudwiseDbInitialized: Promise<void> | undefined;
}

const SCHEMA_SQL = [
  `CREATE TABLE IF NOT EXISTS scenarios (
    id TEXT PRIMARY KEY,
    slug TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    workload_json JSONB NOT NULL,
    estimate_json JSONB NOT NULL,
    is_seeded BOOLEAN NOT NULL DEFAULT FALSE,
    created_by TEXT NOT NULL DEFAULT 'guest',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE INDEX IF NOT EXISTS idx_scenarios_created_at ON scenarios (created_at DESC)`,
  `CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'evaluator',
    password_hash TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
];

async function createClient(): Promise<SqlClient> {
  const databaseUrl = process.env.DATABASE_URL?.trim();

  if (databaseUrl) {
    const { Pool } = await import("pg");
    const isLocalHost =
      databaseUrl.includes("localhost") || databaseUrl.includes("127.0.0.1");
    const pool = new Pool({
      connectionString: databaseUrl,
      ssl: isLocalHost ? false : { rejectUnauthorized: false },
      max: 5,
      idleTimeoutMillis: 20_000,
    });
    return {
      engine: "postgres",
      async query<T = Record<string, unknown>>(text: string, params?: unknown[]) {
        const res = await pool.query(text, params);
        return { rows: res.rows as T[] };
      },
    };
  }

  const allowLocal =
    process.env.ALLOW_LOCAL_DB === "true" ||
    process.env.NODE_ENV !== "production";

  if (!allowLocal) {
    throw new Error(
      "DATABASE_URL is required in production. Configure a free Neon or Supabase PostgreSQL connection string in environment variables."
    );
  }

  const { PGlite } = await import("@electric-sql/pglite");
  const dataDir = path.join(process.cwd(), ".local-pgdata");
  const db = new PGlite(dataDir);
  await db.waitReady;

  return {
    engine: "pglite-local",
    async query<T = Record<string, unknown>>(text: string, params?: unknown[]) {
      const res = await db.query(text, params);
      return { rows: res.rows as T[] };
    },
  };
}

export async function getDb(): Promise<SqlClient> {
  if (!global.__cloudwiseDbClient) {
    global.__cloudwiseDbClient = createClient();
  }
  const client = await global.__cloudwiseDbClient;

  if (!global.__cloudwiseDbInitialized) {
    global.__cloudwiseDbInitialized = (async () => {
      for (const stmt of SCHEMA_SQL) {
        await client.query(stmt);
      }

      // Seed evaluator test account if absent
      const evaluatorEmail = (
        process.env.DEMO_EVALUATOR_EMAIL || "evaluator@abes.ac.in"
      ).toLowerCase();
      const evaluatorPass =
        process.env.DEMO_EVALUATOR_PASSWORD || "CloudWise@2026";
      const existingUser = await client.query<{ id: string }>(
        "SELECT id FROM users WHERE email = $1",
        [evaluatorEmail]
      );
      if (existingUser.rows.length === 0) {
        await client.query(
          `INSERT INTO users (id, email, name, role, password_hash)
           VALUES ($1, $2, $3, $4, $5)
           ON CONFLICT (email) DO NOTHING`,
          [
            "usr-evaluator",
            evaluatorEmail,
            "Faculty Evaluator",
            "evaluator",
            hashPassword(evaluatorPass),
          ]
        );
      }

      // Seed 4 showcase ABES scenarios once when table is empty
      const countRes = await client.query<{ count: string }>(
        "SELECT COUNT(*)::text AS count FROM scenarios"
      );
      const count = parseInt(countRes.rows[0]?.count || "0", 10);
      if (count === 0) {
        const seedTemplates = WORKLOAD_TEMPLATES.slice(0, 4);
        for (const tpl of seedTemplates) {
          const estimate = runCloudWiseEstimate(tpl.workload);
          await client.query(
            `INSERT INTO scenarios (id, slug, name, description, workload_json, estimate_json, is_seeded, created_by)
             VALUES ($1, $2, $3, $4, $5::jsonb, $6::jsonb, TRUE, 'abes-seed')
             ON CONFLICT (id) DO NOTHING`,
            [
              tpl.id,
              tpl.id,
              tpl.workload.name || tpl.label,
              tpl.workload.description || tpl.tagline,
              JSON.stringify(tpl.workload),
              JSON.stringify(estimate),
            ]
          );
        }
      }
    })();
  }

  await global.__cloudwiseDbInitialized;
  return client;
}

interface RawScenarioRow {
  id: string;
  slug: string;
  name: string;
  description: string;
  workload_json: WorkloadInput | string;
  estimate_json: EstimateResponse | string;
  is_seeded: boolean;
  created_by: string;
  created_at: string | Date;
}

function mapRow(row: RawScenarioRow): SavedScenarioRecord {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    description: row.description,
    workload:
      typeof row.workload_json === "string"
        ? (JSON.parse(row.workload_json) as WorkloadInput)
        : row.workload_json,
    estimate:
      typeof row.estimate_json === "string"
        ? (JSON.parse(row.estimate_json) as EstimateResponse)
        : row.estimate_json,
    isSeeded: Boolean(row.is_seeded),
    createdBy: row.created_by,
    createdAt:
      row.created_at instanceof Date
        ? row.created_at.toISOString()
        : String(row.created_at),
  };
}

export async function listScenarios(): Promise<SavedScenarioRecord[]> {
  const db = await getDb();
  const res = await db.query<RawScenarioRow>(
    `SELECT id, slug, name, description, workload_json, estimate_json, is_seeded, created_by, created_at
     FROM scenarios
     ORDER BY created_at DESC
     LIMIT 100`
  );
  return res.rows.map(mapRow);
}

export async function getScenarioById(id: string): Promise<SavedScenarioRecord | null> {
  const db = await getDb();
  const res = await db.query<RawScenarioRow>(
    `SELECT id, slug, name, description, workload_json, estimate_json, is_seeded, created_by, created_at
     FROM scenarios
     WHERE id = $1 OR slug = $1
     LIMIT 1`,
    [id]
  );
  if (res.rows.length === 0) return null;
  return mapRow(res.rows[0]);
}

function makeSlug(name: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 32);
  const shortId = crypto.randomBytes(3).toString("hex");
  return `${base || "scenario"}-${shortId}`;
}

export async function createScenario(
  workload: WorkloadInput,
  createdBy = "guest"
): Promise<SavedScenarioRecord> {
  const db = await getDb();
  const estimate = runCloudWiseEstimate(workload);
  const name = (workload.name || "Untitled Workload").trim().slice(0, 80);
  const description = (workload.description || "").trim().slice(0, 400);
  const slug = makeSlug(name);
  const id = slug;

  const res = await db.query<RawScenarioRow>(
    `INSERT INTO scenarios (id, slug, name, description, workload_json, estimate_json, is_seeded, created_by)
     VALUES ($1, $2, $3, $4, $5::jsonb, $6::jsonb, FALSE, $7)
     RETURNING id, slug, name, description, workload_json, estimate_json, is_seeded, created_by, created_at`,
    [
      id,
      slug,
      name,
      description,
      JSON.stringify({ ...workload, name, description }),
      JSON.stringify(estimate),
      createdBy,
    ]
  );
  return mapRow(res.rows[0]);
}

export async function deleteScenarioById(id: string): Promise<boolean> {
  const db = await getDb();
  const res = await db.query<{ id: string }>(
    "DELETE FROM scenarios WHERE id = $1 RETURNING id",
    [id]
  );
  return res.rows.length > 0;
}

export async function findUserByEmail(email: string): Promise<{
  id: string;
  email: string;
  name: string;
  role: string;
  password_hash: string;
} | null> {
  const db = await getDb();
  const res = await db.query<{
    id: string;
    email: string;
    name: string;
    role: string;
    password_hash: string;
  }>(
    "SELECT id, email, name, role, password_hash FROM users WHERE email = $1 LIMIT 1",
    [email.trim().toLowerCase()]
  );
  return res.rows[0] ?? null;
}

export async function checkDbHealth(): Promise<{
  ok: boolean;
  engine: string;
  scenarioCount: number;
  error?: string;
}> {
  try {
    const db = await getDb();
    const res = await db.query<{ count: string }>(
      "SELECT COUNT(*)::text AS count FROM scenarios"
    );
    return {
      ok: true,
      engine: db.engine,
      scenarioCount: parseInt(res.rows[0]?.count || "0", 10),
    };
  } catch (err) {
    return {
      ok: false,
      engine: "unavailable",
      scenarioCount: 0,
      error: err instanceof Error ? err.message : "Database check failed",
    };
  }
}
