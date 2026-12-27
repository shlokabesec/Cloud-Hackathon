import { NextResponse } from "next/server";
import { runCloudWiseEstimate, workloadSchema } from "@/lib/calculator";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = workloadSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid workload payload",
          details: parsed.error.issues.map((i) => ({
            field: i.path.join("."),
            message: i.message,
          })),
        },
        { status: 400 }
      );
    }

    const estimate = runCloudWiseEstimate(parsed.data);
    return NextResponse.json(estimate, { status: 200 });
  } catch (err) {
    return NextResponse.json(
      {
        error: "Malformed JSON request body",
        message: err instanceof Error ? err.message : "Unknown error",
      },
      { status: 400 }
    );
  }
}
