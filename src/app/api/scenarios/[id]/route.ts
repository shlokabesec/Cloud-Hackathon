import { NextResponse } from "next/server";
import { deleteScenarioById, getScenarioById } from "@/lib/db";
import { getCurrentSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  try {
    const scenario = await getScenarioById(id);
    if (!scenario) {
      return NextResponse.json({ error: "Scenario not found" }, { status: 404 });
    }
    return NextResponse.json({ scenario }, { status: 200 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to fetch scenario" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  try {
    const existing = await getScenarioById(id);
    if (!existing) {
      return NextResponse.json({ error: "Scenario not found" }, { status: 404 });
    }

    const session = await getCurrentSession();
    if (existing.isSeeded && session?.role !== "evaluator") {
      return NextResponse.json(
        { error: "Sign in as evaluator to remove seeded showcase scenarios." },
        { status: 403 }
      );
    }

    const deleted = await deleteScenarioById(id);
    if (!deleted) {
      return NextResponse.json({ error: "Scenario not found" }, { status: 404 });
    }
    return NextResponse.json({ deleted: true, id }, { status: 200 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to delete scenario" },
      { status: 500 }
    );
  }
}
