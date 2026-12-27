import { NextResponse } from "next/server";
import buildInfo from "@/config/build-info.json";
import { CLOUDWISE_CONFIG } from "@/config/cloudwise.config";
import { checkDbHealth } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const dbHealth = await checkDbHealth();
  const commit = (
    process.env.VERCEL_GIT_COMMIT_SHA ||
    process.env.GIT_COMMIT ||
    buildInfo.commit ||
    "unknown"
  ).slice(0, 7);

  return NextResponse.json(
    {
      roll_no: process.env.STUDENT_ROLL_NO || "PENDING_ROLL_NO",
      problem: CLOUDWISE_CONFIG.problemNumber,
      commit,
      status: dbHealth.ok ? "ok" : "degraded",
      service: "cloudwise-api",
      database: dbHealth.ok ? "connected" : "error",
      dbEngine: dbHealth.engine,
      scenariosStored: dbHealth.scenarioCount,
      timestamp: new Date().toISOString(),
    },
    { status: dbHealth.ok ? 200 : 503 }
  );
}
