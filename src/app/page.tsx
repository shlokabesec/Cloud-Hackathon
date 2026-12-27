import { CloudWiseWorkbench } from "@/components/CloudWiseWorkbench";
import { listScenarios } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  let initialScenarios: Awaited<ReturnType<typeof listScenarios>> = [];
  try {
    initialScenarios = await listScenarios();
  } catch {
    initialScenarios = [];
  }

  return <CloudWiseWorkbench initialScenarios={initialScenarios} />;
}
