export type EffectLevel = "read" | "write" | "irreversible";

export type ByokProvider = "demo" | "gemini" | "openai" | "openrouter";

export interface ByokConfig {
  provider: ByokProvider;
  apiKey: string;
  model: string;
}

export interface PeerPolicyEntry {
  id: string;
  name: string;
  manifest_url: string;
  network_url?: string;
  origin_policy?: string;
  purpose: string;
}

export interface AgentToolSpec {
  name: string;
  description: string;
  effect: EffectLevel;
  parameters: Record<string, unknown>;
}

export interface AgentManifest {
  manifest_version: string;
  spec: string;
  site: {
    id: string;
    name: string;
    description: string;
    category?: string;
    tags?: string[];
    license?: string;
    homepage?: string;
    cors_enabled?: boolean;
  };
  llm_router?: {
    mode: string;
    supported_providers: ByokProvider[];
    default_provider: ByokProvider;
    default_models: Record<string, string>;
    key_storage: string;
  };
  peer_policy: {
    mode: "allowlist" | "open";
    require_user_consent: boolean;
    allowed_peers: PeerPolicyEntry[];
  };
  networks: Record<
    string,
    {
      title: string;
      front_man: string;
      hocon: string;
      source_hocon?: string;
      sample_queries?: string[];
    }
  >;
  actions: {
    module: string;
    agentTools: AgentToolSpec[];
  };
}

export interface InsurancePolicy {
  policy_id: string;
  holder_name: string;
  dob: string;
  status: "ACTIVE" | "EXPIRED" | "NOT_FOUND";
  coverage_pct: number;
  plan_name: string;
  facility: string;
  valid_until: string;
  notes: string;
  active?: boolean;
  found?: boolean;
}

export interface ClinicSlot {
  slot_id: string;
  specialty: string;
  doctor_name: string;
  room: string;
  fee_usd: number;
  day_label: string;
  slot_date: string;
  period: "Morning" | "Afternoon";
  start_time: string;
  is_booked: boolean;
}

export interface ClinicBooking {
  confirmation_code: string;
  slot_id: string;
  patient_name: string;
  phone: string;
  policy_id: string;
  coverage_note: string;
  specialty: string;
  doctor_name: string;
  room: string;
  fee_usd: number;
  day_label: string;
  period: "Morning" | "Afternoon";
  start_time: string;
  created_at: string;
}

export interface ParsedIntent {
  intent: "verify_and_book" | "verify_only" | "book_only" | "chat";
  patient_name: string;
  policy_id: string;
  specialty: string;
  day_hint: string;
  period: "Morning" | "Afternoon";
  phone: string;
  quick_reply: string;
  engine_used: string;
}

export interface ConsentRequest {
  id: string;
  fromSite: string;
  toSite: string;
  toManifestUrl: string;
  toolName: string;
  effect: EffectLevel;
  purpose: string;
  payload: Record<string, unknown>;
}

export interface TraceEvent {
  id: string;
  timestamp: string;
  source: "hub" | "shieldcare" | "clearview" | "consent" | "policy" | "llm";
  kind: "info" | "discovery" | "consent" | "tool" | "success" | "warn" | "error";
  title: string;
  detail: string;
  payload?: unknown;
}

export interface IntakeReceipt {
  id: string;
  timestamp: string;
  query: string;
  engine: string;
  insurance?: InsurancePolicy | null;
  booking?: ClinicBooking | null;
  consentDecisions: Array<{ toolName: string; toSite: string; decision: "approved" | "denied" }>;
  summary: string;
}

export type ActiveEdge = "none" | "hub-shieldcare" | "hub-clearview" | "done";
