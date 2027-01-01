"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  Bot,
  CalendarCheck2,
  CheckCircle2,
  ExternalLink,
  FileJson,
  Loader2,
  Lock,
  Network,
  Send,
  ShieldCheck,
  Sparkles,
  Terminal,
  User,
} from "lucide-react";
import ByokModal from "@/components/ByokModal";
import ConsentModal from "@/components/ConsentModal";
import SpecInspectorModal from "@/components/SpecInspectorModal";
import TopNav from "@/components/TopNav";
import {
  discoverPeerManifest,
  executeCrossSiteBooking,
  executeCrossSiteInsuranceCheck,
  parseIntentWithByok,
} from "@/lib/agentic-runtime";
import {
  DEFAULT_BYOK,
  ensureClinicSlots,
  getBookings,
  getReceipts,
  loadByokConfig,
  resetAllDemoState,
  saveByokConfig,
  saveReceipt,
} from "@/lib/demo-data";
import type {
  ActiveEdge,
  AgentManifest,
  ByokConfig,
  ClinicBooking,
  ConsentRequest,
  IntakeReceipt,
  TraceEvent,
} from "@/lib/types";

type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  text: string;
  engine?: string;
};

const QUICK_PROMPTS = [
  {
    label: "Verify INS-123 + Book Dermatology",
    text: "Book a dermatology appointment for Alex Nguyen on Thursday afternoon and verify insurance INS-123.",
  },
  {
    label: "Expired INS-789 + Internal Medicine",
    text: "Check expired policy INS-789 for Jordan Lee and schedule internal medicine tomorrow morning.",
  },
  {
    label: "Verify INS-456 Only",
    text: "Verify coverage benefits for policy INS-456 belonging to Sarah Chen.",
  },
  {
    label: "Pediatrics + INS-999 (100%)",
    text: "Schedule pediatrics for Maya Patel tomorrow afternoon with insurance INS-999.",
  },
];

export default function IntakeFlowHubPage() {
  const [hubManifest, setHubManifest] = useState<AgentManifest | null>(null);
  const [byok, setByok] = useState<ByokConfig>(DEFAULT_BYOK);
  const [consentRequired, setConsentRequired] = useState(true);

  const [byokOpen, setByokOpen] = useState(false);
  const [specOpen, setSpecOpen] = useState(false);
  const [consentReq, setConsentReq] = useState<ConsentRequest | null>(null);
  const consentResolverRef = useRef<((approved: boolean) => void) | null>(null);

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      text: "Welcome to IntakeFlow Hub — a browser-native Open Agentic Web orchestrator. Click a scenario below or enter a patient request to watch me discover ShieldCare Insurance and ClearView Clinic manifests, request explicit user consent, verify coverage, and book an appointment with zero backend servers.",
    },
  ]);
  const [input, setInput] = useState("");
  const [isRunning, setIsRunning] = useState(false);
  const [activeEdge, setActiveEdge] = useState<ActiveEdge>("none");
  const [traces, setTraces] = useState<TraceEvent[]>([]);
  const [latestReceipt, setLatestReceipt] = useState<IntakeReceipt | null>(null);
  const [savedReceipts, setSavedReceipts] = useState<IntakeReceipt[]>([]);
  const [bookings, setBookings] = useState<ClinicBooking[]>([]);
  const [rightTab, setRightTab] = useState<"federation" | "bookings" | "receipts">("federation");
  const [notice, setNotice] = useState("");

  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const traceEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    ensureClinicSlots();
    setByok(loadByokConfig());
    setBookings(getBookings());
    setSavedReceipts(getReceipts());

    fetch("/.well-known/agent-manifest.json")
      .then((r) => r.json())
      .then((m: AgentManifest) => setHubManifest(m))
      .catch(() => setHubManifest(null));
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, latestReceipt]);

  useEffect(() => {
    traceEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [traces]);

  const appendTrace = useCallback((ev: Omit<TraceEvent, "id" | "timestamp">) => {
    setTraces((prev) => [
      ...prev,
      {
        ...ev,
        id: `${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
        timestamp: new Date().toISOString().slice(11, 19),
      },
    ]);
  }, []);

  const requestConsent = useCallback((req: ConsentRequest) => {
    return new Promise<boolean>((resolve) => {
      consentResolverRef.current = resolve;
      setConsentReq(req);
    });
  }, []);

  const handleConsentDecision = (approved: boolean) => {
    const resolver = consentResolverRef.current;
    consentResolverRef.current = null;
    setConsentReq(null);
    resolver?.(approved);
  };

  const runIntake = async (overrideText?: string) => {
    const query = (overrideText ?? input).trim();
    if (!query || isRunning || !hubManifest) return;

    setInput("");
    setIsRunning(true);
    setTraces([]);
    setLatestReceipt(null);
    setActiveEdge("none");
    setRightTab("federation");
    setMessages((prev) => [...prev, { id: `u-${Date.now()}`, role: "user", text: query }]);

    const consentDecisions: IntakeReceipt["consentDecisions"] = [];
    const trackedConsent = async (req: ConsentRequest) => {
      const ok = await requestConsent(req);
      consentDecisions.push({
        toolName: req.toolName,
        toSite: req.toSite,
        decision: ok ? "approved" : "denied",
      });
      return ok;
    };

    try {
      appendTrace({
        source: "hub",
        kind: "info",
        title: "IntakeFlow Hub Front-Man Invoked",
        detail: `front_man=intake_coordinator · spec=${hubManifest.spec}`,
      });

      const parsed = await parseIntentWithByok(query, byok, appendTrace);
      setMessages((prev) => [
        ...prev,
        {
          id: `a-ack-${Date.now()}`,
          role: "assistant",
          text: parsed.quick_reply,
          engine: parsed.engine_used,
        },
      ]);

      let insuranceResult = null;
      let bookingResult = null;

      if (parsed.intent === "verify_and_book" || parsed.intent === "verify_only") {
        setActiveEdge("hub-shieldcare");
        const scManifest = await discoverPeerManifest(
          hubManifest,
          "shieldcare_insurance",
          appendTrace
        );
        const policyId = parsed.policy_id || "INS-123";
        const scRes = await executeCrossSiteInsuranceCheck({
          policyId,
          patientName: parsed.patient_name,
          peerManifest: scManifest,
          requireConsent: consentRequired,
          requestConsent: trackedConsent,
          onTrace: appendTrace,
        });
        insuranceResult = scRes.policy;
      }

      if (parsed.intent === "verify_and_book" || parsed.intent === "book_only") {
        setActiveEdge("hub-clearview");
        const cvManifest = await discoverPeerManifest(
          hubManifest,
          "clearview_clinic",
          appendTrace
        );
        const bookRes = await executeCrossSiteBooking({
          patientName: insuranceResult?.holder_name && insuranceResult.holder_name !== "Unknown"
            ? insuranceResult.holder_name
            : parsed.patient_name,
          specialty: parsed.specialty,
          period: parsed.period,
          dayHint: parsed.day_hint,
          phone: parsed.phone,
          policyId: parsed.policy_id,
          insuranceResult,
          peerManifest: cvManifest,
          requireConsent: consentRequired,
          requestConsent: trackedConsent,
          onTrace: appendTrace,
        });
        bookingResult = bookRes.booking;
      }

      setActiveEdge("done");

      const parts: string[] = [];
      if (insuranceResult) {
        parts.push(
          insuranceResult.active
            ? `Insurance ${insuranceResult.policy_id}: ACTIVE (${insuranceResult.coverage_pct}% coverage, valid until ${insuranceResult.valid_until}).`
            : `Insurance ${insuranceResult.policy_id}: ${insuranceResult.status} (renewal or self-pay required).`
        );
      }
      if (bookingResult) {
        parts.push(
          `Appointment confirmed! Code ${bookingResult.confirmation_code} — ${bookingResult.specialty} with ${bookingResult.doctor_name} on ${bookingResult.day_label} at ${bookingResult.start_time} (${bookingResult.room}).`
        );
      }
      const summary =
        parts.length > 0
          ? parts.join("\n")
          : parsed.intent === "chat"
          ? "No cross-site tools were needed for this message. Try a patient intake prompt!"
          : "Completed with user-enforced stops (one or more cross-site requests were denied).";

      const receipt: IntakeReceipt = {
        id: `rc-${Date.now().toString(16).slice(-6).toUpperCase()}`,
        timestamp: new Date().toISOString(),
        query,
        engine: parsed.engine_used,
        insurance: insuranceResult,
        booking: bookingResult,
        consentDecisions,
        summary,
      };
      setLatestReceipt(receipt);
      if (insuranceResult || bookingResult) {
        saveReceipt(receipt);
        setSavedReceipts(getReceipts());
      }
      setBookings(getBookings());
      setMessages((prev) => [
        ...prev,
        { id: `a-end-${Date.now()}`, role: "assistant", text: summary, engine: parsed.engine_used },
      ]);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      appendTrace({ source: "hub", kind: "error", title: "Orchestration Error", detail: msg });
      setMessages((prev) => [
        ...prev,
        { id: `err-${Date.now()}`, role: "assistant", text: `Error: ${msg}` },
      ]);
    } finally {
      setIsRunning(false);
    }
  };

  const handleSaveByok = (cfg: ByokConfig) => {
    setByok(cfg);
    saveByokConfig(cfg);
    setNotice(
      cfg.provider === "demo"
        ? "Switched to Guided Demo mode (no API key required)."
        : `Saved BYOK settings for ${cfg.provider} (${cfg.model}) in localStorage.`
    );
    setTimeout(() => setNotice(""), 3000);
  };

  const handleReset = () => {
    const res = resetAllDemoState();
    setBookings([]);
    setSavedReceipts([]);
    setLatestReceipt(null);
    setTraces([]);
    setActiveEdge("none");
    setNotice(`Demo state reset (${res.restoredSlots} open clinic slots restored).`);
    setTimeout(() => setNotice(""), 3000);
  };

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-slate-950 text-slate-100">
      <TopNav
        byok={byok}
        onOpenByok={() => setByokOpen(true)}
        onOpenSpec={() => setSpecOpen(true)}
        onReset={handleReset}
        consentRequired={consentRequired}
        onToggleConsent={() => setConsentRequired((v) => !v)}
      />

      {notice && (
        <div className="border-b border-teal-500/30 bg-teal-950/60 px-5 py-1.5 text-center text-xs font-medium text-teal-200">
          {notice}
        </div>
      )}

      <main className="grid flex-1 grid-cols-1 overflow-hidden lg:grid-cols-12">
        {/* LEFT PANE: Chat & Intake Controls */}
        <section className="flex flex-col overflow-hidden border-r border-slate-800 bg-slate-950 lg:col-span-5">
          {/* Quick Demo Chips */}
          <div className="shrink-0 border-b border-slate-800/80 bg-slate-900/50 px-4 py-3">
            <div className="mb-2 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              <span>One-Click Demo Scenarios</span>
              {isRunning && (
                <span className="inline-flex items-center gap-1 text-teal-300">
                  <Loader2 className="h-3 w-3 animate-spin" /> Federating...
                </span>
              )}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_PROMPTS.map((p) => (
                <button
                  key={p.label}
                  disabled={isRunning}
                  onClick={() => runIntake(p.text)}
                  className="rounded-lg border border-slate-700/80 bg-slate-800/70 px-2.5 py-1 text-[11px] font-medium text-slate-200 transition hover:border-teal-500/60 hover:bg-teal-950/50 hover:text-teal-200 disabled:opacity-50"
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {/* Chat Messages */}
          <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex gap-2.5 ${m.role === "user" ? "justify-end" : "justify-start"}`}
              >
                {m.role === "assistant" && (
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-teal-500/15 text-teal-300 ring-1 ring-teal-500/30">
                    <Bot className="h-4 w-4" />
                  </div>
                )}
                <div
                  className={`max-w-[85%] whitespace-pre-line rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed ${
                    m.role === "user"
                      ? "bg-teal-600 text-white"
                      : "border border-slate-800 bg-slate-900 text-slate-200"
                  }`}
                >
                  {m.text}
                  {m.engine && m.role === "assistant" && (
                    <div className="mt-1.5 flex items-center gap-1 text-[10px] font-medium text-slate-500">
                      <Sparkles className="h-2.5 w-2.5" /> {m.engine}
                    </div>
                  )}
                </div>
                {m.role === "user" && (
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-800 text-slate-300">
                    <User className="h-4 w-4" />
                  </div>
                )}
              </div>
            ))}

            {/* Receipt Summary Card */}
            {latestReceipt && (latestReceipt.insurance || latestReceipt.booking) && (
              <div className="rounded-2xl border border-emerald-500/40 bg-emerald-950/20 p-4">
                <div className="mb-2.5 flex items-center justify-between">
                  <span className="text-xs font-bold text-emerald-300">
                    Federated Intake Receipt · {latestReceipt.id}
                  </span>
                  <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold uppercase text-emerald-300">
                    verified
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-2.5 text-xs sm:grid-cols-2">
                  {latestReceipt.insurance && (
                    <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-3">
                      <div className="mb-1 flex items-center gap-1 text-[10px] font-bold uppercase text-sky-400">
                        <ShieldCheck className="h-3.5 w-3.5" /> ShieldCare Insurance
                      </div>
                      <div className="font-mono font-bold text-white">
                        {latestReceipt.insurance.policy_id}
                      </div>
                      <div
                        className={`mt-0.5 text-[11px] font-semibold ${
                          latestReceipt.insurance.active ? "text-emerald-400" : "text-rose-400"
                        }`}
                      >
                        {latestReceipt.insurance.status} · {latestReceipt.insurance.coverage_pct}%
                      </div>
                      <div className="mt-0.5 text-[10px] text-slate-400">
                        Valid until {latestReceipt.insurance.valid_until}
                      </div>
                    </div>
                  )}
                  {latestReceipt.booking && (
                    <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-3">
                      <div className="mb-1 flex items-center gap-1 text-[10px] font-bold uppercase text-emerald-400">
                        <CalendarCheck2 className="h-3.5 w-3.5" /> ClearView Clinic
                      </div>
                      <div className="font-mono font-bold text-emerald-300">
                        {latestReceipt.booking.confirmation_code}
                      </div>
                      <div className="mt-0.5 text-[11px] text-white">
                        {latestReceipt.booking.specialty} · {latestReceipt.booking.start_time}
                      </div>
                      <div className="mt-0.5 text-[10px] text-slate-400">
                        {latestReceipt.booking.day_label}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            <div ref={chatEndRef} />
          </div>

          {/* Composer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              runIntake();
            }}
            className="flex shrink-0 items-center gap-2 border-t border-slate-800 bg-slate-900 p-3"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="e.g. Book dermatology for Alex Nguyen Thursday afternoon, check INS-123..."
              className="flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
            />
            <button
              type="submit"
              disabled={isRunning || !input.trim()}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-teal-600 px-4 text-sm font-semibold text-white transition hover:bg-teal-500 disabled:opacity-50"
            >
              {isRunning ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              Run
            </button>
          </form>
        </section>

        {/* RIGHT PANE: Federation Graph + Live Trace + Bookings + Receipts */}
        <section className="flex flex-col overflow-hidden bg-slate-900/35 lg:col-span-7">
          <div className="flex shrink-0 items-center justify-between border-b border-slate-800 bg-slate-900/80 px-4 py-2">
            <div className="flex gap-1">
              <button
                onClick={() => setRightTab("federation")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  rightTab === "federation"
                    ? "bg-slate-800 text-teal-300 ring-1 ring-teal-500/30"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                <Network className="h-3.5 w-3.5" />
                Live Federation
              </button>
              <button
                onClick={() => {
                  setRightTab("bookings");
                  setBookings(getBookings());
                }}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  rightTab === "bookings"
                    ? "bg-slate-800 text-emerald-300 ring-1 ring-emerald-500/30"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                <CalendarCheck2 className="h-3.5 w-3.5" />
                Clinic Bookings ({bookings.length})
              </button>
              <button
                onClick={() => {
                  setRightTab("receipts");
                  setSavedReceipts(getReceipts());
                }}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  rightTab === "receipts"
                    ? "bg-slate-800 text-violet-300 ring-1 ring-violet-500/30"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                <Activity className="h-3.5 w-3.5" />
                Audit History ({savedReceipts.length})
              </button>
            </div>

            <button
              onClick={() => setSpecOpen(true)}
              className="hidden items-center gap-1 text-[11px] font-medium text-teal-400 hover:underline sm:inline-flex"
            >
              <FileJson className="h-3.5 w-3.5" /> View Manifests
            </button>
          </div>

          {rightTab === "federation" && (
            <div className="flex flex-1 flex-col gap-4 overflow-hidden p-4">
              {/* Interactive 3-Site Open Agentic Web Map */}
              <div className="shrink-0 rounded-2xl border border-slate-800 bg-slate-950 p-5 shadow-xl">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-bold text-white">
                      Cross-Site Open Agentic Web Topology
                    </h2>
                    <p className="text-[11px] text-slate-400">
                      Live manifest discovery, peer allowlist enforcement, and explicit human consent.
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-1 text-[10px] font-semibold text-emerald-300 ring-1 ring-emerald-500/30">
                    <Lock className="h-3 w-3" /> peer_policy: allowlist
                  </span>
                </div>

                <div className="grid grid-cols-1 items-center gap-3 md:grid-cols-[1fr_auto_1fr_auto_1fr]">
                  {/* Node 1: Hub */}
                  <div
                    className={`rounded-xl border p-3.5 transition ${
                      isRunning
                        ? "border-teal-400 bg-teal-950/30 shadow-lg shadow-teal-500/10"
                        : "border-slate-700 bg-slate-900"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-teal-300">
                        Site 1 · Orchestrator
                      </span>
                      <Network className="h-4 w-4 text-teal-400" />
                    </div>
                    <div className="mt-1.5 text-sm font-bold text-white">IntakeFlow Hub</div>
                    <code className="mt-1 block truncate font-mono text-[10px] text-slate-400">
                      /.well-known/agent-manifest.json
                    </code>
                    <div className="mt-2 text-[10px] text-slate-300">
                      front_man: <span className="text-teal-300">intake_coordinator</span>
                    </div>
                  </div>

                  <div className="flex justify-center">
                    <ArrowRight
                      className={`h-5 w-5 transition ${
                        activeEdge === "hub-shieldcare"
                          ? "scale-125 text-sky-400 animate-pulse"
                          : activeEdge === "hub-clearview" || activeEdge === "done"
                          ? "text-emerald-400"
                          : "text-slate-600"
                      }`}
                    />
                  </div>

                  {/* Node 2: ShieldCare */}
                  <div
                    className={`rounded-xl border p-3.5 transition ${
                      activeEdge === "hub-shieldcare"
                        ? "border-sky-400 bg-sky-950/35 shadow-lg shadow-sky-500/15"
                        : "border-slate-700 bg-slate-900"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-sky-300">
                        Site 2 · Peer
                      </span>
                      <ShieldCheck className="h-4 w-4 text-sky-400" />
                    </div>
                    <div className="mt-1.5 text-sm font-bold text-white">ShieldCare</div>
                    <code className="mt-1 block truncate font-mono text-[10px] text-slate-400">
                      /sites/shieldcare/
                    </code>
                    <Link
                      href="/shieldcare"
                      className="mt-2 inline-flex items-center gap-1 text-[10px] font-semibold text-sky-400 hover:underline"
                    >
                      Open site <ExternalLink className="h-2.5 w-2.5" />
                    </Link>
                  </div>

                  <div className="flex justify-center">
                    <ArrowRight
                      className={`h-5 w-5 transition ${
                        activeEdge === "hub-clearview"
                          ? "scale-125 text-emerald-400 animate-pulse"
                          : activeEdge === "done"
                          ? "text-emerald-400"
                          : "text-slate-600"
                      }`}
                    />
                  </div>

                  {/* Node 3: ClearView */}
                  <div
                    className={`rounded-xl border p-3.5 transition ${
                      activeEdge === "hub-clearview"
                        ? "border-emerald-400 bg-emerald-950/35 shadow-lg shadow-emerald-500/15"
                        : "border-slate-700 bg-slate-900"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                        Site 3 · Peer
                      </span>
                      <CalendarCheck2 className="h-4 w-4 text-emerald-400" />
                    </div>
                    <div className="mt-1.5 text-sm font-bold text-white">ClearView Clinic</div>
                    <code className="mt-1 block truncate font-mono text-[10px] text-slate-400">
                      /sites/clearview/
                    </code>
                    <Link
                      href="/clearview"
                      className="mt-2 inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-400 hover:underline"
                    >
                      Open site <ExternalLink className="h-2.5 w-2.5" />
                    </Link>
                  </div>
                </div>
              </div>

              {/* Live Protocol Trace Timeline */}
              <div className="flex flex-1 flex-col overflow-hidden rounded-2xl border border-slate-800 bg-slate-950">
                <div className="flex shrink-0 items-center justify-between border-b border-slate-800 px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  <span className="inline-flex items-center gap-1.5">
                    <Terminal className="h-3.5 w-3.5 text-teal-400" />
                    Live Cross-Site Protocol &amp; Consent Trace
                  </span>
                  <span>{traces.length} events</span>
                </div>
                <div className="flex-1 space-y-2 overflow-y-auto p-4 font-mono text-[11.5px]">
                  {traces.length === 0 ? (
                    <div className="py-12 text-center font-sans text-xs text-slate-500">
                      Run a scenario on the left to inspect manifest discovery, allowlist checks,
                      consent decisions, and structured tool results in real time.
                    </div>
                  ) : (
                    traces.map((t) => (
                      <div
                        key={t.id}
                        className={`rounded-xl border p-2.5 ${
                          t.kind === "success"
                            ? "border-emerald-500/25 bg-emerald-950/15"
                            : t.kind === "warn"
                            ? "border-amber-500/25 bg-amber-950/15"
                            : t.kind === "error"
                            ? "border-rose-500/25 bg-rose-950/15"
                            : "border-slate-800 bg-slate-900/70"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[9.5px] font-bold uppercase text-teal-300">
                              {t.source}
                            </span>
                            <span className="font-sans text-xs font-bold text-white">
                              {t.title}
                            </span>
                          </div>
                          <span className="text-[10px] text-slate-500">{t.timestamp}</span>
                        </div>
                        <div className="mt-1 font-sans text-[11.5px] text-slate-300">{t.detail}</div>
                        {t.payload !== undefined && (
                          <pre className="mt-2 max-h-28 overflow-auto rounded-lg bg-slate-950 p-2 text-[10.5px] text-emerald-300">
                            {JSON.stringify(t.payload, null, 2)}
                          </pre>
                        )}
                      </div>
                    ))
                  )}
                  <div ref={traceEndRef} />
                </div>
              </div>
            </div>
          )}

          {rightTab === "bookings" && (
            <div className="flex-1 overflow-y-auto p-4">
              {bookings.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-700 p-10 text-center text-sm text-slate-400">
                  No appointments booked yet. Run a booking scenario or visit{" "}
                  <Link href="/clearview" className="font-semibold text-emerald-400 underline">
                    ClearView Clinic
                  </Link>
                  .
                </div>
              ) : (
                <div className="space-y-3">
                  {bookings.map((b) => (
                    <div
                      key={b.confirmation_code}
                      className="rounded-xl border border-slate-800 bg-slate-900/90 p-4 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 font-mono font-bold text-emerald-300 ring-1 ring-emerald-500/30">
                            {b.confirmation_code}
                          </span>
                          <span className="font-bold text-white">{b.patient_name}</span>
                        </div>
                        <span className="text-slate-400">
                          {b.day_label} · {b.start_time}
                        </span>
                      </div>
                      <div className="mt-2 grid grid-cols-2 gap-1 text-slate-300 sm:grid-cols-3">
                        <div>Specialty: <strong className="text-white">{b.specialty}</strong></div>
                        <div>Physician: <strong className="text-white">{b.doctor_name}</strong></div>
                        <div>Policy: <strong className="text-sky-300">{b.policy_id || "None"}</strong></div>
                      </div>
                      {b.coverage_note && (
                        <div className="mt-2 rounded-lg bg-slate-950/70 px-3 py-1.5 text-[11px] text-slate-400">
                          {b.coverage_note}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {rightTab === "receipts" && (
            <div className="flex-1 overflow-y-auto p-4">
              {savedReceipts.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-700 p-10 text-center text-sm text-slate-400">
                  No completed federation audits yet.
                </div>
              ) : (
                <div className="space-y-3">
                  {savedReceipts.map((r) => (
                    <div
                      key={r.id}
                      className="rounded-xl border border-slate-800 bg-slate-900/90 p-4 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono font-bold text-teal-300">{r.id}</span>
                        <span className="text-[11px] text-slate-400">{r.engine}</span>
                      </div>
                      <div className="mt-1.5 font-medium text-white">{r.query}</div>
                      <div className="mt-1.5 whitespace-pre-line text-slate-300">{r.summary}</div>
                      {r.consentDecisions.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {r.consentDecisions.map((c, i) => (
                            <span
                              key={i}
                              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                c.decision === "approved"
                                  ? "bg-emerald-500/15 text-emerald-300"
                                  : "bg-rose-500/15 text-rose-300"
                              }`}
                            >
                              <CheckCircle2 className="h-3 w-3" />
                              {c.toolName}: {c.decision}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>
      </main>

      <ByokModal open={byokOpen} config={byok} onSave={handleSaveByok} onClose={() => setByokOpen(false)} />
      <ConsentModal request={consentReq} onDecision={handleConsentDecision} />
      <SpecInspectorModal open={specOpen} onClose={() => setSpecOpen(false)} />
    </div>
  );
}
