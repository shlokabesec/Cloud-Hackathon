import { listScenarios } from "@/lib/db";
import { CompareScenariosClient } from "@/components/CompareScenariosClient";

export const dynamic = "force-dynamic";

export default async function ComparePage({
  searchParams,
}: {
  searchParams: Promise<{ a?: string; b?: string }>;
}) {
  const { a, b } = await searchParams;
  let scenarios: Awaited<ReturnType<typeof listScenarios>> = [];
  try {
    scenarios = await listScenarios();
  } catch {
    scenarios = [];
  }

  return <CompareScenariosClient scenarios={scenarios} initialA={a} initialB={b} />;
}
