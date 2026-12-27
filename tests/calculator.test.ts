import assert from "node:assert/strict";
import test from "node:test";
import {
  computeInstancesNeeded,
  runCloudWiseEstimate,
  simulateElasticity,
} from "../src/lib/calculator";
import { parseWorkloadDeterministic } from "../src/lib/nlp-parser";
import { WORKLOAD_TEMPLATES } from "../src/lib/templates";

test("computeInstancesNeeded enforces 70% utilisation and minimum 1", () => {
  assert.equal(computeInstancesNeeded(0, 200), 1);
  assert.equal(computeInstancesNeeded(140, 200), 1); // 200 * 0.7 = 140 exactly
  assert.equal(computeInstancesNeeded(141, 200), 2);
  assert.equal(computeInstancesNeeded(280, 400), 1); // VM Large 400 * 0.7 = 280
  assert.equal(computeInstancesNeeded(281, 400), 2);
  assert.equal(computeInstancesNeeded(150, 150), 2); // PaaS eff cap 105 req/s
});

test("simulateElasticity flags exact SLA breach hours from 1-hour scale-up delay", () => {
  const curve = new Array(24).fill(100);
  curve[9] = 260; // needs 2 VM Medium (140 eff each); only 1 running at 09:00 -> breach
  curve[10] = 260; // 2 running at 10:00 -> OK
  curve[11] = 420; // needs 3; only 2 running at 11:00 -> breach

  const sim = simulateElasticity(curve, "IaaS VM Medium", 200, 8);
  assert.equal(sim.peakInstances, 3);
  assert.deepEqual(sim.slaBreachHours, [9, 11]);
  assert.equal(sim.slaBreachCount, 2);
  assert.ok(sim.overProvisioningWastePct > 50);
  assert.ok(sim.monthlySavingsByScalingInr > 0);
});

test("on-campus high traffic triggers Hybrid Cloud recommendation", () => {
  const erp = WORKLOAD_TEMPLATES[0].workload;
  const est = runCloudWiseEstimate(erp);
  assert.equal(est.recommendation.deploymentModel, "Hybrid");
  assert.ok(est.costs.some((c) => c.id === "iaas-ondemand" && c.storageInr === 700));
  assert.ok(est.costs.some((c) => c.id === "iaas-ondemand" && c.transferInr === 2400));
});

test("on-campus small steady workload triggers Private Cloud recommendation", () => {
  const res = WORKLOAD_TEMPLATES[3].workload;
  const est = runCloudWiseEstimate(res);
  assert.equal(est.recommendation.deploymentModel, "Private");
  assert.equal(est.recommendation.serviceModel, "IaaS");
  assert.ok(est.mixedPlan.totalMonthlyInr <= est.costs.find((c) => c.id === "iaas-ondemand")!.totalMonthlyInr);
});

test("consortium workload triggers Community Cloud recommendation", () => {
  const lms = WORKLOAD_TEMPLATES[4].workload;
  const est = runCloudWiseEstimate(lms);
  assert.equal(est.recommendation.deploymentModel, "Community");
});

test("on-premise amortization matches exact rate card (240000/36 + 3000)", () => {
  const steadySmall = {
    users: 100,
    hourlyRps: new Array(24).fill(50),
    storageGb: 10,
    dataOutGb: 10,
    requiresOsControl: false,
    mustStayOnCampus: false,
  };
  const est = runCloudWiseEstimate(steadySmall);
  const onPrem = est.costs.find((c) => c.id === "on-premise")!;
  assert.equal(onPrem.computeInr, 6666.67);
  assert.equal(onPrem.upkeepInr, 3000);
  assert.equal(onPrem.totalMonthlyInr, 9666.67);
});

test("deterministic NLP parser extracts users, storage, egress, OS, residency", () => {
  const parsed = parseWorkloadDeterministic(
    "Food delivery app for 3200 students, 250 GB storage, 400 GB egress, no OS control, public cloud"
  );
  assert.equal(parsed.workload.users, 3200);
  assert.equal(parsed.workload.storageGb, 250);
  assert.equal(parsed.workload.dataOutGb, 400);
  assert.equal(parsed.workload.requiresOsControl, false);
  assert.equal(parsed.workload.mustStayOnCampus, false);
  assert.equal(parsed.workload.hourlyRps.length, 24);
});
