import {
  bookSlotLocal,
  ensureClinicSlots,
  verifyPolicyLocal,
} from "./demo-data";
import type {
  AgentManifest,
  ByokConfig,
  ClinicBooking,
  ConsentRequest,
  InsurancePolicy,
  ParsedIntent,
  TraceEvent,
} from "./types";

const SPECIALTY_MAP: Record<string, string[]> = {
  Dermatology: ["dermatology", "skin", "rash", "acne", "eczema"],
  "Internal Medicine": ["internal medicine", "general", "primary care", "checkup", "fever", "headache"],
  Pediatrics: ["pediatrics", "pediatric", "child", "kid", "baby"],
  ENT: ["ent", "ear", "nose", "throat", "sinus", "sore throat"],
  Cardiology: ["cardiology", "heart", "blood pressure", "chest pain"],
};

const DAY_HINTS = [
  "today",
  "tomorrow",
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
  "sunday",
];

function extractIntentDeterministic(userText: string): ParsedIntent {
  const lower = userText.toLowerCase();
  const wantsInsurance = /insur|policy|eligib|cover|ins-\d+|verify|check/.test(lower);
  const wantsBooking = /book|schedul|appoint|slot|visit|dermat|internal|pediatr|ent|cardio/.test(lower);

  let intent: ParsedIntent["intent"] = "chat";
  if (wantsInsurance && wantsBooking) intent = "verify_and_book";
  else if (wantsInsurance) intent = "verify_only";
  else if (wantsBooking) intent = "book_only";

  const policyMatch = userText.match(/\b(INS-\d{2,6})\b/i);
  const policyId = policyMatch ? policyMatch[1].toUpperCase() : "";

  let patientName = "";
  const namePatterns = [
    /(?:for patient|for member|for|patient|belonging to)\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+){1,2})/,
  ];
  for (const pat of namePatterns) {
    const m = userText.match(pat);
    if (m && m[1]) {
      const cleaned = m[1].replace(/\b(On|Tomorrow|Today|With|And|Policy)\b/gi, "").trim();
      if (cleaned.split(/\s+/).length >= 2) {
        patientName = cleaned;
        break;
      }
    }
  }
  if (!patientName) {
    const policyOwner: Record<string, string> = {
      "INS-123": "Alex Nguyen",
      "INS-456": "Sarah Chen",
      "INS-789": "Jordan Lee",
      "INS-999": "Maya Patel",
    };
    if (policyId && policyOwner[policyId]) patientName = policyOwner[policyId];
  }

  let specialty = "Dermatology";
  for (const [spec, kws] of Object.entries(SPECIALTY_MAP)) {
    if (kws.some((k) => lower.includes(k))) {
      specialty = spec;
      break;
    }
  }

  const dayHint = DAY_HINTS.find((d) => lower.includes(d)) || "";
  const period: "Morning" | "Afternoon" = lower.includes("morning") ? "Morning" : "Afternoon";
  const phoneMatch = userText.match(/(\+?\d[\d\-\s]{7,14}\d)/);
  const phone = phoneMatch ? phoneMatch[1].trim() : "";

  let quickReply =
    "I can coordinate across ShieldCare Insurance and ClearView Clinic directly in your browser. Try asking me to verify INS-123 and book a Dermatology appointment on Thursday afternoon.";
  if (intent === "verify_and_book") {
    quickReply = `Got it. I'll discover ShieldCare Insurance's manifest${
      policyId ? ` to check ${policyId}` : ""
    }, then coordinate with ClearView Clinic for a ${specialty} ${period.toLowerCase()} slot${
      dayHint ? ` (${dayHint})` : ""
    }—requesting your consent before crossing site boundaries.`;
  } else if (intent === "verify_only") {
    quickReply = `Discovering ShieldCare Insurance manifest to verify ${
      policyId || "the requested policy"
    }. I will request your consent before sharing member details.`;
  } else if (intent === "book_only") {
    quickReply = `Discovering ClearView Clinic manifest to locate open ${specialty} ${period.toLowerCase()} slots.`;
  }

  return {
    intent,
    patient_name: patientName || "Alex Nguyen",
    policy_id: policyId,
    specialty,
    day_hint: dayHint,
    period,
    phone,
    quick_reply: quickReply,
    engine_used: "guided-demo (local browser)",
  };
}

/**
 * BYOK Browser-Native LLM Router:
 * Calls the visitor's chosen LLM provider directly from the browser using their own API key
 * stored solely in localStorage. Falls back gracefully to deterministic parsing if no key is set.
 */
export async function parseIntentWithByok(
  userText: string,
  byok: ByokConfig,
  onTrace: (ev: Omit<TraceEvent, "id" | "timestamp">) => void
): Promise<ParsedIntent> {
  const fallback = extractIntentDeterministic(userText);

  if (byok.provider === "demo" || !byok.apiKey.trim()) {
    onTrace({
      source: "llm",
      kind: "info",
      title: "LLM Router: Guided Demo Mode",
      detail: "No BYOK API key configured. Using deterministic browser parser (zero cost, instant).",
    });
    return fallback;
  }

  const prompt = `Extract patient intake intent as strict JSON only (no markdown):
{
  "intent": "verify_and_book" | "verify_only" | "book_only" | "chat",
  "patient_name": string,
  "policy_id": string (e.g. "INS-123" or ""),
  "specialty": "Dermatology" | "Internal Medicine" | "Pediatrics" | "ENT" | "Cardiology",
  "day_hint": string (e.g. "thursday", "tomorrow", "today", or ""),
  "period": "Morning" | "Afternoon",
  "phone": string,
  "quick_reply": string (1-2 friendly concise English sentences)
}
User request: "${userText}"`;

  try {
    let rawJson = "";
    const modelLabel = `${byok.provider}:${byok.model || "default"}`;

    if (byok.provider === "gemini") {
      const model = byok.model || "gemini-3.5-flash-lite";
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
          model
        )}:generateContent?key=${encodeURIComponent(byok.apiKey.trim())}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { responseMimeType: "application/json", temperature: 0.1 },
          }),
        }
      );
      if (!res.ok) throw new Error(`Gemini API returned HTTP ${res.status}`);
      const data = await res.json();
      rawJson = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
    } else {
      const endpoint =
        byok.provider === "openai"
          ? "https://api.openai.com/v1/chat/completions"
          : "https://openrouter.ai/api/v1/chat/completions";
      const model =
        byok.model || (byok.provider === "openai" ? "gpt-6-luna" : "google/gemini-3.5-flash-lite");
      const res = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${byok.apiKey.trim()}`,
        },
        body: JSON.stringify({
          model,
          messages: [{ role: "user", content: prompt }],
          temperature: 0.1,
        }),
      });
      if (!res.ok) throw new Error(`${byok.provider} API returned HTTP ${res.status}`);
      const data = await res.json();
      rawJson = data?.choices?.[0]?.message?.content || "";
    }

    const cleaned = rawJson.replace(/^```json\s*/i, "").replace(/```$/i, "").trim();
    const parsed = JSON.parse(cleaned);
    onTrace({
      source: "llm",
      kind: "success",
      title: `BYOK LLM Router (${modelLabel})`,
      detail: "Direct browser-to-provider inference succeeded (key never touches any backend).",
      payload: parsed,
    });
    return {
      ...fallback,
      ...Object.fromEntries(Object.entries(parsed).filter(([, v]) => v !== "" && v !== null && v !== undefined)),
      policy_id: parsed.policy_id || fallback.policy_id,
      engine_used: modelLabel,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    onTrace({
      source: "llm",
      kind: "warn",
      title: "BYOK call failed — falling back to local parser",
      detail: message,
    });
    return fallback;
  }
}

export async function discoverPeerManifest(
  hubManifest: AgentManifest,
  peerId: string,
  onTrace: (ev: Omit<TraceEvent, "id" | "timestamp">) => void
): Promise<AgentManifest> {
  const peer = hubManifest.peer_policy.allowed_peers.find((p) => p.id === peerId);
  if (!peer) {
    onTrace({
      source: "policy",
      kind: "error",
      title: `Policy Denied: ${peerId}`,
      detail: "Peer origin is not listed in IntakeFlow Hub peer_policy.allowed_peers.",
    });
    throw new Error(`Peer '${peerId}' is blocked by allowed_peers policy.`);
  }

  onTrace({
    source: "policy",
    kind: "success",
    title: `Peer Allowlist Verified: ${peer.name}`,
    detail: `Found in allowed_peers (${hubManifest.peer_policy.mode} mode). Fetching manifest...`,
  });

  const res = await fetch(peer.manifest_url);
  if (!res.ok) throw new Error(`Failed to load ${peer.manifest_url} (HTTP ${res.status})`);
  const manifest = (await res.json()) as AgentManifest;

  const netKey = Object.keys(manifest.networks || {})[0];
  const frontMan = netKey ? manifest.networks[netKey].front_man : "unknown";

  onTrace({
    source: peerId.includes("shieldcare") ? "shieldcare" : "clearview",
    kind: "discovery",
    title: `Discovered ${manifest.site.name}`,
    detail: `GET ${peer.manifest_url} → spec=${manifest.spec}, front_man=${frontMan}, tools=${manifest.actions.agentTools.length}`,
    payload: {
      manifest_url: peer.manifest_url,
      front_man: frontMan,
      tools: manifest.actions.agentTools.map((t) => `${t.name} (${t.effect})`),
    },
  });

  return manifest;
}

export async function executeCrossSiteInsuranceCheck(params: {
  policyId: string;
  patientName: string;
  peerManifest: AgentManifest;
  requireConsent: boolean;
  requestConsent: (req: ConsentRequest) => Promise<boolean>;
  onTrace: (ev: Omit<TraceEvent, "id" | "timestamp">) => void;
}): Promise<{ policy: InsurancePolicy | null; denied: boolean }> {
  const payload = { policy_id: params.policyId, member_name: params.patientName };

  if (params.requireConsent) {
    const approved = await params.requestConsent({
      id: `consent-ins-${Date.now()}`,
      fromSite: "IntakeFlow Hub",
      toSite: params.peerManifest.site.name,
      toManifestUrl: "/sites/shieldcare/agent-manifest.json",
      toolName: "website_verify_coverage",
      effect: "read",
      purpose: "Check insurance policy status, coverage percentage, and expiration date.",
      payload,
    });
    if (!approved) {
      params.onTrace({
        source: "consent",
        kind: "warn",
        title: "User Denied Cross-Site Request",
        detail: "Blocked call to ShieldCare website_verify_coverage. No member data left the hub.",
      });
      return { policy: null, denied: true };
    }
    params.onTrace({
      source: "consent",
      kind: "success",
      title: "User Approved Read Request",
      detail: "Consent granted to send policy_id & member_name to ShieldCare Insurance.",
    });
  }

  // Invoke tool (real client-side site action)
  await new Promise((r) => setTimeout(r, 380));
  const result = verifyPolicyLocal(params.policyId, params.patientName);

  params.onTrace({
    source: "shieldcare",
    kind: result.active ? "success" : "warn",
    title: `ShieldCare Tool Result: ${result.status}`,
    detail: `${result.policy_id} · ${result.coverage_pct}% coverage · Valid until ${result.valid_until}`,
    payload: result,
  });

  return { policy: result, denied: false };
}

export async function executeCrossSiteBooking(params: {
  patientName: string;
  specialty: string;
  period: "Morning" | "Afternoon";
  dayHint: string;
  phone: string;
  policyId: string;
  insuranceResult: InsurancePolicy | null;
  peerManifest: AgentManifest;
  requireConsent: boolean;
  requestConsent: (req: ConsentRequest) => Promise<boolean>;
  onTrace: (ev: Omit<TraceEvent, "id" | "timestamp">) => void;
}): Promise<{ booking: ClinicBooking | null; denied: boolean; error?: string }> {
  // Step 1: read-only slot query
  await new Promise((r) => setTimeout(r, 300));
  const allSlots = ensureClinicSlots().filter((s) => !s.is_booked);
  let candidates = allSlots.filter(
    (s) => s.specialty.toLowerCase() === params.specialty.toLowerCase()
  );
  const periodMatches = candidates.filter((s) => s.period === params.period);
  if (periodMatches.length > 0) candidates = periodMatches;
  if (params.dayHint) {
    const dayMatches = candidates.filter((s) =>
      s.day_label.toLowerCase().includes(params.dayHint.toLowerCase())
    );
    if (dayMatches.length > 0) candidates = dayMatches;
  }

  const chosen = candidates[0] || allSlots[0];
  if (!chosen) {
    return { booking: null, denied: false, error: "No open clinic slots available. Reset demo data to restore slots." };
  }

  params.onTrace({
    source: "clearview",
    kind: "tool",
    title: "ClearView Tool: website_list_slots (read)",
    detail: `Matched open slot: ${chosen.specialty} · ${chosen.day_label} at ${chosen.start_time} (${chosen.doctor_name})`,
    payload: { slot_id: chosen.slot_id, doctor: chosen.doctor_name, room: chosen.room },
  });

  const coverageNote = params.insuranceResult
    ? params.insuranceResult.active
      ? `Verified ${params.insuranceResult.policy_id}: ACTIVE (${params.insuranceResult.coverage_pct}% coverage, valid until ${params.insuranceResult.valid_until})`
      : `Verified ${params.insuranceResult.policy_id}: ${params.insuranceResult.status} (self-pay / renewal required)`
    : "No insurance verification attached.";

  const bookingPayload = {
    slot_id: chosen.slot_id,
    time: `${chosen.day_label} · ${chosen.start_time}`,
    doctor: chosen.doctor_name,
    patient_name: params.patientName,
    policy_id: params.policyId || "None",
    coverage_note: coverageNote,
  };

  // Step 2: ALWAYS enforce confirmation for irreversible booking when consent is enabled
  if (params.requireConsent) {
    const approved = await params.requestConsent({
      id: `consent-book-${Date.now()}`,
      fromSite: "IntakeFlow Hub",
      toSite: params.peerManifest.site.name,
      toManifestUrl: "/sites/clearview/agent-manifest.json",
      toolName: "website_book_appointment",
      effect: "irreversible",
      purpose: "Confirm and reserve this clinic appointment slot (modifies ClearView state).",
      payload: bookingPayload,
    });
    if (!approved) {
      params.onTrace({
        source: "consent",
        kind: "warn",
        title: "User Cancelled Irreversible Booking",
        detail: "Respecting human-in-the-loop safety rule: ClearView slot was NOT reserved.",
      });
      return { booking: null, denied: true };
    }
    params.onTrace({
      source: "consent",
      kind: "success",
      title: "User Confirmed Irreversible Action",
      detail: `Approved website_book_appointment for ${chosen.day_label} at ${chosen.start_time}.`,
    });
  }

  await new Promise((r) => setTimeout(r, 320));
  const res = bookSlotLocal({
    slot_id: chosen.slot_id,
    patient_name: params.patientName,
    phone: params.phone,
    policy_id: params.policyId,
    coverage_note: coverageNote,
  });

  if (!res.ok || !res.booking) {
    params.onTrace({
      source: "clearview",
      kind: "error",
      title: "Booking Failed",
      detail: res.error || "Unknown error",
    });
    return { booking: null, denied: false, error: res.error };
  }

  params.onTrace({
    source: "clearview",
    kind: "success",
    title: `ClearView Confirmed: ${res.booking.confirmation_code}`,
    detail: `${res.booking.specialty} · ${res.booking.day_label} at ${res.booking.start_time} · ${res.booking.room}`,
    payload: res.booking,
  });

  return { booking: res.booking, denied: false };
}
