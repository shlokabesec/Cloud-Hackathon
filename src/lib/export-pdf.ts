import type { EstimateResponse } from "./types";

function inrAscii(amount: number): string {
  return `INR ${Math.round(amount).toLocaleString("en-IN")}`;
}

/**
 * Generates and downloads a formatted editorial PDF report for any CloudWise scenario.
 * Runs completely client-side with zero server cost or external API dependency.
 */
export async function exportScenarioToPdf(
  estimate: EstimateResponse,
  meta?: { id?: string; shareUrl?: string; createdAt?: string }
): Promise<void> {
  const [{ default: jsPDF }, { default: autoTable }] = await Promise.all([
    import("jspdf"),
    import("jspdf-autotable"),
  ]);

  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 42;

  // Editorial header banner
  doc.setFillColor(19, 38, 47); // Deep Petrol Slate
  doc.rect(0, 0, pageWidth, 88, "F");
  doc.setFillColor(194, 77, 44); // Terracotta rule
  doc.rect(0, 88, pageWidth, 4, "F");

  doc.setTextColor(247, 243, 236);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(22);
  doc.text("CloudWise", margin, 42);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.text(
    "ABES Cloud Economics & Service-Model Advisor  |  25VA302 Cloud Hackathon 2026",
    margin,
    62
  );
  if (meta?.id) {
    doc.text(`Scenario ID: ${meta.id}`, pageWidth - margin, 42, { align: "right" });
  }
  doc.text(
    `Generated: ${new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}`,
    pageWidth - margin,
    62,
    { align: "right" }
  );

  let y = 118;

  // Scenario summary
  doc.setTextColor(19, 38, 47);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.text(estimate.input.name || "Untitled Workload", margin, y);
  y += 16;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(86, 97, 104);
  if (estimate.input.description) {
    const descLines = doc.splitTextToSize(estimate.input.description, pageWidth - margin * 2);
    doc.text(descLines, margin, y);
    y += descLines.length * 12 + 6;
  }

  // Recommendation box
  doc.setFillColor(247, 243, 236);
  doc.setDrawColor(216, 206, 190);
  doc.roundedRect(margin, y, pageWidth - margin * 2, 68, 4, 4, "FD");
  doc.setTextColor(194, 77, 44);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.text("RECOMMENDED ARCHITECTURE", margin + 14, y + 18);
  doc.setTextColor(19, 38, 47);
  doc.setFontSize(14);
  doc.text(estimate.recommendation.headline, margin + 14, y + 38);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(86, 97, 104);
  doc.text(
    `${estimate.recommendation.serviceSubtype}  |  Cheapest: ${estimate.recommendation.cheapestModelLabel} (${inrAscii(estimate.recommendation.cheapestMonthlyInr)}/mo)`,
    margin + 14,
    y + 55
  );
  y += 88;

  // Workload KPI strip
  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [["Users", "Peak Traffic", "Storage", "Data Out", "OS Control", "Campus Residency"]],
    body: [
      [
        estimate.input.users.toLocaleString("en-IN"),
        `${estimate.elasticity.peakRps} req/s (${estimate.elasticity.burstRatio}x burst)`,
        `${estimate.input.storageGb} GB`,
        `${estimate.input.dataOutGb} GB/mo`,
        estimate.input.requiresOsControl ? "Required" : "Not needed",
        estimate.input.mustStayOnCampus ? "On-campus" : "Cloud eligible",
      ],
    ],
    theme: "grid",
    headStyles: { fillColor: [27, 107, 86], fontSize: 8.5, halign: "left" },
    bodyStyles: { fontSize: 9, textColor: [19, 38, 47] },
  });

  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 20;

  // Monthly Cost Comparison Table
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(19, 38, 47);
  doc.text("30-Day Monthly Cost Breakdown (ABES Cloud Rate Card)", margin, y);
  y += 8;

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [["Model", "Sizing", "Compute", "Storage", "Transfer", "Upkeep", "Total / mo"]],
    body: estimate.costs.map((c) => [
      c.label,
      c.unitCountLabel,
      inrAscii(c.computeInr),
      inrAscii(c.storageInr),
      inrAscii(c.transferInr),
      inrAscii(c.upkeepInr),
      inrAscii(c.totalMonthlyInr),
    ]),
    theme: "striped",
    headStyles: { fillColor: [19, 38, 47], fontSize: 8 },
    bodyStyles: { fontSize: 8, textColor: [19, 38, 47] },
    columnStyles: {
      2: { halign: "right" },
      3: { halign: "right" },
      4: { halign: "right" },
      5: { halign: "right" },
      6: { halign: "right", fontStyle: "bold" },
    },
  });

  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 20;

  // Elasticity & Bonus Highlights
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(19, 38, 47);
  doc.text("Elasticity, Mixed-Plan & Break-Even Summary", margin, y);
  y += 8;

  const breachLabel =
    estimate.elasticity.slaBreachHours.length > 0
      ? estimate.elasticity.slaBreachHours.map((h) => `${String(h).padStart(2, "0")}:00`).join(", ")
      : "None";

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [["Metric", "Value"]],
    body: [
      ["Target utilisation / Min instances / Scale-up delay", `${estimate.elasticity.targetUtilisationPct}%  /  ${estimate.elasticity.minimumInstances}  /  ${estimate.elasticity.scaleUpDelayHours} hr`],
      ["Over-provisioning waste (Fixed Peak vs Elastic)", `${estimate.elasticity.overProvisioningWastePct}%`],
      ["Monthly savings by elastic scaling", inrAscii(estimate.elasticity.monthlySavingsByScalingInr)],
      ["SLA breach hours (due to 1-hr scale-up delay)", `${estimate.elasticity.slaBreachCount} (${breachLabel})`],
      ["Optimal Mixed Plan", `${estimate.mixedPlan.reservedCount} reserved + burst (${inrAscii(estimate.mixedPlan.totalMonthlyInr)}/mo)`],
      ["On-Premise break-even vs On-Demand IaaS", estimate.breakEven.crossoverMonths.vsOnDemand ? `Month ${estimate.breakEven.crossoverMonths.vsOnDemand}` : "> 60 months"],
      ["On-Premise break-even vs PaaS", estimate.breakEven.crossoverMonths.vsPaas ? `Month ${estimate.breakEven.crossoverMonths.vsPaas}` : "> 60 months"],
    ],
    theme: "grid",
    headStyles: { fillColor: [30, 78, 121], fontSize: 8.5 },
    bodyStyles: { fontSize: 8.5, textColor: [19, 38, 47] },
  });

  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 18;

  // Rationale
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10.5);
  doc.text("Decision Rationale", margin, y);
  y += 14;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(60, 70, 76);
  for (const line of estimate.recommendation.rationale) {
    const wrapped = doc.splitTextToSize(`• ${line}`, pageWidth - margin * 2);
    doc.text(wrapped, margin, y);
    y += wrapped.length * 12 + 4;
  }

  if (meta?.shareUrl) {
    doc.setFontSize(8);
    doc.setTextColor(120, 120, 120);
    doc.text(`Shareable link: ${meta.shareUrl}`, margin, doc.internal.pageSize.getHeight() - 26);
  }

  const fileSlug = (estimate.input.name || "cloudwise-scenario")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
  doc.save(`${fileSlug || "cloudwise"}-report.pdf`);
}
