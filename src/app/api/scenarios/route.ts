import { NextResponse } from "next/server";
import { workloadSchema } from "@/lib/calculator";
import { createScenario, listScenarios } from "@/lib/db";
import { getCurrentSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const scenarios = await listScenarios();
    return NextResponse.json({ scenarios }, { status: 200 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load scenarios" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = workloadSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid scenario workload",
          details: parsed.error.issues.map((i) => ({
            field: i.path.join("."),
            message: i.message,
          })),
        },
        { status: 400 }
      );
    }

    const session = await getCurrentSession();
    const scenario = await createScenario(
      parsed.data,
      session ? session.email : "guest"
    );
    return NextResponse.json({ scenario }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to save scenario" },
      { status: 500 }
    );
  }
}
