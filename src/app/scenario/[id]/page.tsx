import { notFound } from "next/navigation";
import { getScenarioById } from "@/lib/db";
import { ScenarioDetailClient } from "@/components/ScenarioDetailClient";

export const dynamic = "force-dynamic";

export default async function ScenarioPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const scenario = await getScenarioById(id);

  if (!scenario) {
    notFound();
  }

  return <ScenarioDetailClient scenario={scenario} />;
}
