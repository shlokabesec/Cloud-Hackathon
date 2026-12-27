import { WORKLOAD_TEMPLATES } from "./templates";
import type { WorkloadInput } from "./types";

export interface ParsedWorkloadResult {
  workload: WorkloadInput;
  engine: "huggingface" | "deterministic-nlp";
  confidence: "high" | "medium";
  summaryNotes: string[];
}

function scaleCurve(base: number[], targetPeak: number): number[] {
  const max = Math.max(...base, 1);
  return base.map((v) => Math.max(2, Math.round((v / max) * targetPeak)));
}

/**
 * Deterministic natural-language parser used when HF_API_TOKEN is absent
 * or the free Hugging Face Inference API is unavailable/rate-limited.
 */
export function parseWorkloadDeterministic(prompt: string): ParsedWorkloadResult {
  const text = prompt.toLowerCase();
  const notes: string[] = [];

  // Base curve selection
  let baseTemplate = WORKLOAD_TEMPLATES[0];
  if (/(food|delivery|tiffin|canteen|lunch|dinner|restaurant|swiggy|zomato)/.test(text)) {
    baseTemplate = WORKLOAD_TEMPLATES[1];
    notes.push("Detected meal-time traffic curve (lunch + dinner peaks).");
  } else if (/(hackathon|contest|exam|result|ticket|sale|flash|registration|event|spike|surge)/.test(text)) {
    baseTemplate = WORKLOAD_TEMPLATES[2];
    notes.push("Detected high-surge event/deadline traffic curve.");
  } else if (/(archive|backup|research|steady|constant|24x7|24\/7|flat|warehouse|iot|monitor)/.test(text)) {
    baseTemplate = WORKLOAD_TEMPLATES[3];
    notes.push("Detected steady 24×7 flat throughput profile.");
  } else if (/(consortium|multiple colleges|partner|aktu|shared university|inter-college)/.test(text)) {
    baseTemplate = WORKLOAD_TEMPLATES[4];
    notes.push("Detected multi-institution shared consortium curve.");
  } else {
    notes.push("Matched campus daytime ERP traffic curve.");
  }

  // Extract users
  let users = baseTemplate.workload.users;
  const userMatch = text.match(/(\d[\d,]*)\s*(?:k)?\s*(?:users?|students?|seats?|employees?|customers?|people|faculty)/);
  if (userMatch) {
    const rawNum = parseInt(userMatch[1].replace(/,/g, ""), 10);
    const hasK = /\d\s*k\s*(?:users?|students?|seats?|employees?|customers?|people)/.test(text);
    users = Math.min(1_000_000, Math.max(1, hasK ? rawNum * 1000 : rawNum));
    notes.push(`Parsed ${users.toLocaleString("en-IN")} users.`);
  }

  // Extract storage GB/TB
  let storageGb = baseTemplate.workload.storageGb;
  const storageMatch = text.match(/(\d+(?:\.\d+)?)\s*(tb|gb)\s*(?:of\s*)?(?:storage|disk|db|database|files?|media|images?)?/);
  if (storageMatch) {
    const val = parseFloat(storageMatch[1]);
    storageGb = storageMatch[2] === "tb" ? Math.round(val * 1024) : Math.round(val);
    notes.push(`Parsed ${storageGb} GB storage.`);
  }

  // Extract egress / data transfer
  let dataOutGb = baseTemplate.workload.dataOutGb;
  const egressMatch = text.match(/(\d+(?:\.\d+)?)\s*(tb|gb)\s*(?:of\s*)?(?:egress|transfer|bandwidth|data[\s-]*out|traffic)/);
  if (egressMatch) {
    const val = parseFloat(egressMatch[1]);
    dataOutGb = egressMatch[2] === "tb" ? Math.round(val * 1024) : Math.round(val);
    notes.push(`Parsed ${dataOutGb} GB monthly egress.`);
  }

  // Extract optional peak req/s
  let hourlyRps = [...baseTemplate.workload.hourlyRps];
  const rpsMatch = text.match(/(\d[\d,]*)\s*(?:req\/s|rps|requests?\s*(?:per|\/)\s*sec)/);
  if (rpsMatch) {
    const peak = Math.min(50_000, Math.max(5, parseInt(rpsMatch[1].replace(/,/g, ""), 10)));
    hourlyRps = scaleCurve(hourlyRps, peak);
    notes.push(`Scaled 24-hour curve to ${peak} req/s peak.`);
  }

  // Booleans
  const noOs = /(no os|managed|serverless|without os|zero ops|don'?t need os|no root)/.test(text);
  const needsOs =
    !noOs && /(os[\s-]*level|root|kernel|custom linux|docker daemon|vm control|full control|gpu driver|windows server|custom os)/.test(text);
  const requiresOsControl = noOs ? false : needsOs ? true : baseTemplate.workload.requiresOsControl;
  if (needsOs) notes.push("Enabled OS-level control requirement (IaaS signal).");
  if (noOs) notes.push("Marked OS-level control as not required (PaaS/SaaS signal).");

  const notOnCampus = /(public cloud|no residency|anywhere|no on[\s-]*campus|cloud ok)/.test(text);
  const onCampus =
    !notOnCampus && /(on[\s-]*campus|on[\s-]*prem|private|local server|stay in college|sensitive|compliance|pii|records must stay|data residency|gdpr)/.test(text);
  const mustStayOnCampus = notOnCampus ? false : onCampus ? true : baseTemplate.workload.mustStayOnCampus;
  if (onCampus) notes.push("Enabled on-campus data residency (Private/Hybrid signal).");

  const sharedConsortium = /(consortium|inter[\s-]*college|multiple colleges|partner colleges|aktu|community cloud)/.test(text);
  if (sharedConsortium) notes.push("Enabled shared consortium flag (Community Cloud signal).");

  // Concise title from prompt
  const cleanedTitle = prompt
    .replace(/\s+/g, " ")
    .trim()
    .split(/[.,;]/)[0]
    .slice(0, 46);

  return {
    workload: {
      name: cleanedTitle || baseTemplate.workload.name,
      description: prompt.trim().slice(0, 380),
      users,
      hourlyRps,
      storageGb,
      dataOutGb,
      requiresOsControl,
      mustStayOnCampus,
      sharedConsortium,
      preferredIaasTier: "auto",
    },
    engine: "deterministic-nlp",
    confidence: userMatch || storageMatch || rpsMatch || needsOs || onCampus ? "high" : "medium",
    summaryNotes: notes,
  };
}

/**
 * Tries free Hugging Face Inference API when HF_API_TOKEN is set; otherwise falls back cleanly.
 */
export async function parseWorkloadFromEnglish(prompt: string): Promise<ParsedWorkloadResult> {
  const token = process.env.HF_API_TOKEN?.trim();
  const model = process.env.HF_MODEL?.trim() || "Qwen/Qwen2.5-7B-Instruct";

  if (!token) {
    return parseWorkloadDeterministic(prompt);
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(`https://router.huggingface.co/v1/chat/completions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        temperature: 0.1,
        max_tokens: 350,
        messages: [
          {
            role: "system",
            content:
              'Convert the user workload description into STRICT JSON only (no markdown). Keys: name (string <=40 chars), users (int), hourlyRps (array of exactly 24 positive integers), storageGb (int), dataOutGb (int), requiresOsControl (bool), mustStayOnCampus (bool), sharedConsortium (bool).',
          },
          { role: "user", content: prompt },
        ],
      }),
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (!res.ok) {
      return parseWorkloadDeterministic(prompt);
    }

    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const rawContent = data.choices?.[0]?.message?.content ?? "";
    const jsonMatch = rawContent.match(/\{[\s\S]*\}/);
    if (!jsonMatch) return parseWorkloadDeterministic(prompt);

    const parsed = JSON.parse(jsonMatch[0]) as Partial<WorkloadInput>;
    if (
      !Array.isArray(parsed.hourlyRps) ||
      parsed.hourlyRps.length !== 24 ||
      typeof parsed.users !== "number"
    ) {
      return parseWorkloadDeterministic(prompt);
    }

    return {
      workload: {
        name: String(parsed.name || "AI Parsed Workload").slice(0, 80),
        description: prompt.trim().slice(0, 380),
        users: Math.max(1, Math.round(parsed.users)),
        hourlyRps: parsed.hourlyRps.map((v) => Math.max(1, Math.round(Number(v) || 10))),
        storageGb: Math.max(0, Math.round(Number(parsed.storageGb) || 100)),
        dataOutGb: Math.max(0, Math.round(Number(parsed.dataOutGb) || 200)),
        requiresOsControl: Boolean(parsed.requiresOsControl),
        mustStayOnCampus: Boolean(parsed.mustStayOnCampus),
        sharedConsortium: Boolean(parsed.sharedConsortium),
        preferredIaasTier: "auto",
      },
      engine: "huggingface",
      confidence: "high",
      summaryNotes: [`Parsed via Hugging Face (${model}) free inference API.`],
    };
  } catch {
    return parseWorkloadDeterministic(prompt);
  }
}
