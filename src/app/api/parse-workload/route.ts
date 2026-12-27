import { NextResponse } from "next/server";
import { z } from "zod";
import { parseWorkloadFromEnglish } from "@/lib/nlp-parser";

const parseSchema = z.object({
  prompt: z.string().trim().min(5, "Describe your workload in at least 5 characters").max(600),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = parseSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid prompt" },
        { status: 400 }
      );
    }
    const result = await parseWorkloadFromEnglish(parsed.data.prompt);
    return NextResponse.json(result, { status: 200 });
  } catch {
    return NextResponse.json({ error: "Malformed JSON request" }, { status: 400 });
  }
}
