"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, ExternalLink, FileJson, Search, ShieldCheck } from "lucide-react";
import SpecInspectorModal from "@/components/SpecInspectorModal";
import TopNav from "@/components/TopNav";
import { DEMO_POLICIES, verifyPolicyLocal } from "@/lib/demo-data";
import type { InsurancePolicy } from "@/lib/types";

export default function ShieldCarePage() {
  const [policyId, setPolicyId] = useState("INS-123");
  const [memberName, setMemberName] = useState("Alex Nguyen");
  const [result, setResult] = useState<InsurancePolicy | null>(null);
  const [specOpen, setSpecOpen] = useState(false);

  const handleLookup = (e: React.FormEvent) => {
    e.preventDefault();
    if (!policyId.trim()) return;
    setResult(verifyPolicyLocal(policyId, memberName));
  };

  return (
    <div className="flex min-h-screen flex-col bg-slate-950 text-slate-100">
      <TopNav onOpenSpec={() => setSpecOpen(true)} />

      <main className="mx-auto w-full max-w-5xl flex-1 px-5 py-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-sky-500/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-sky-300 ring-1 ring-sky-500/30">
              <ShieldCheck className="h-3.5 w-3.5" /> Agentified Site #2
            </div>
            <h1 className="mt-2 text-2xl font-bold text-white">ShieldCare Insurance Portal</h1>
            <p className="mt-1 text-sm text-slate-400">
              Standalone eligibility portal publishing <code>/sites/shieldcare/agent-manifest.json</code> for peer AI agents.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <a
              href="/sites/shieldcare/agent-manifest.json"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-semibold text-sky-300 hover:bg-slate-800"
            >
              <FileJson className="h-3.5 w-3.5" /> Raw Manifest <ExternalLink className="h-3 w-3" />
            </a>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-3 py-2 text-xs font-semibold text-white hover:bg-teal-500"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Back to Hub
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <section className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
            <h2 className="text-base font-bold text-white">Check Member Eligibility</h2>
            <p className="mt-1 text-xs text-slate-400">
              Humans can look up policies manually—or trusted peer agents call <code>website_verify_coverage</code> directly.
            </p>

            <form onSubmit={handleLookup} className="mt-5 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                  Policy ID *
                </label>
                <input
                  type="text"
                  value={policyId}
                  onChange={(e) => setPolicyId(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 font-mono text-sm text-white focus:border-sky-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                  Member Name (optional)
                </label>
                <input
                  type="text"
                  value={memberName}
                  onChange={(e) => setMemberName(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-sky-500 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-sky-500"
              >
                <Search className="h-4 w-4" /> Verify Coverage
              </button>
            </form>

            <div className="mt-5 border-t border-slate-800 pt-4">
              <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Sample Policies
              </div>
              <div className="flex flex-wrap gap-2">
                {DEMO_POLICIES.map((p) => (
                  <button
                    key={p.policy_id}
                    type="button"
                    onClick={() => {
                      setPolicyId(p.policy_id);
                      setMemberName(p.holder_name);
                      setResult(verifyPolicyLocal(p.policy_id, p.holder_name));
                    }}
                    className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1 text-[11px] font-semibold text-slate-200 hover:border-sky-500/60"
                  >
                    {p.policy_id} ({p.status === "ACTIVE" ? `${p.coverage_pct}%` : p.status})
                  </button>
                ))}
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
            <h2 className="text-base font-bold text-white">Verification Result</h2>
            {!result ? (
              <div className="py-16 text-center text-sm text-slate-500">
                Enter a policy ID on the left or pick a sample policy to inspect coverage details.
              </div>
            ) : (
              <div className="mt-4 space-y-3 text-sm">
                <div
                  className={`flex items-center justify-between rounded-xl border p-3.5 font-bold ${
                    result.active
                      ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                      : "border-rose-500/40 bg-rose-500/10 text-rose-300"
                  }`}
                >
                  <span>{result.active ? "Coverage Active" : result.status === "EXPIRED" ? "Policy Expired" : "Not Found"}</span>
                  <span className="rounded-full bg-slate-950/60 px-2.5 py-0.5 text-xs">{result.status}</span>
                </div>
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between border-b border-slate-800 pb-2"><span className="text-slate-400">Policy ID</span><span className="font-mono font-bold text-white">{result.policy_id}</span></div>
                  <div className="flex justify-between border-b border-slate-800 pb-2"><span className="text-slate-400">Member</span><span className="font-semibold text-white">{result.holder_name}</span></div>
                  <div className="flex justify-between border-b border-slate-800 pb-2"><span className="text-slate-400">Coverage</span><span className="font-semibold text-white">{result.coverage_pct}%</span></div>
                  <div className="flex justify-between border-b border-slate-800 pb-2"><span className="text-slate-400">Plan</span><span className="font-semibold text-white">{result.plan_name}</span></div>
                  <div className="flex justify-between border-b border-slate-800 pb-2"><span className="text-slate-400">Network Facility</span><span className="font-semibold text-white">{result.facility}</span></div>
                  <div className="flex justify-between border-b border-slate-800 pb-2"><span className="text-slate-400">Valid Until</span><span className="font-semibold text-white">{result.valid_until}</span></div>
                </div>
                <div className="rounded-xl bg-slate-950 p-3 text-xs leading-relaxed text-slate-300">
                  {result.notes}
                </div>
              </div>
            )}
          </section>
        </div>
      </main>

      <SpecInspectorModal open={specOpen} onClose={() => setSpecOpen(false)} />
    </div>
  );
}
