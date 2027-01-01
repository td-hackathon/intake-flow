"use client";

import React from "react";
import { AlertTriangle, ArrowRight, CheckCircle2, ShieldCheck, XCircle } from "lucide-react";
import type { ConsentRequest } from "@/lib/types";

type Props = {
  request: ConsentRequest | null;
  onDecision: (approved: boolean) => void;
};

export default function ConsentModal({ request, onDecision }: Props) {
  if (!request) return null;
  const isIrreversible = request.effect === "irreversible";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
      <div
        className={`w-full max-w-lg rounded-2xl border bg-slate-900 p-6 shadow-2xl ${
          isIrreversible ? "border-amber-500/60" : "border-teal-500/60"
        }`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div
              className={`flex h-10 w-10 items-center justify-center rounded-xl ring-1 ${
                isIrreversible
                  ? "bg-amber-500/15 text-amber-300 ring-amber-500/40"
                  : "bg-teal-500/15 text-teal-300 ring-teal-500/40"
              }`}
            >
              {isIrreversible ? (
                <AlertTriangle className="h-5 w-5" />
              ) : (
                <ShieldCheck className="h-5 w-5" />
              )}
            </div>
            <div>
              <h2 className="text-base font-bold text-white">
                {isIrreversible ? "Confirm Irreversible Action" : "Cross-Site Data Consent"}
              </h2>
              <p className="text-xs text-slate-400">
                Open Agentic Web Human-in-the-Loop Gate
              </p>
            </div>
          </div>
          <span
            className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
              isIrreversible
                ? "bg-amber-500/20 text-amber-300 ring-1 ring-amber-500/40"
                : "bg-sky-500/20 text-sky-300 ring-1 ring-sky-500/40"
            }`}
          >
            effect: {request.effect}
          </span>
        </div>

        {/* Visual route */}
        <div className="mt-4 flex items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950 px-3.5 py-2.5 text-xs">
          <span className="font-semibold text-teal-300">{request.fromSite}</span>
          <ArrowRight className="h-4 w-4 text-slate-500" />
          <span className="font-semibold text-white">{request.toSite}</span>
        </div>

        <div className="mt-3 space-y-2 text-xs">
          <div className="flex justify-between gap-2">
            <span className="text-slate-400">Tool Invocation</span>
            <code className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-teal-300">
              {request.toolName}
            </code>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-slate-400">Peer Manifest</span>
            <code className="font-mono text-[11px] text-slate-300">{request.toManifestUrl}</code>
          </div>
          <p className="pt-1 text-slate-300">{request.purpose}</p>
        </div>

        <div className="mt-3 rounded-xl border border-slate-800 bg-slate-950 p-3">
          <div className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Exact Payload Crossing Site Boundary
          </div>
          <pre className="max-h-40 overflow-auto font-mono text-[11px] leading-relaxed text-emerald-300">
            {JSON.stringify(request.payload, null, 2)}
          </pre>
        </div>

        <div className="mt-5 flex items-center justify-end gap-2">
          <button
            onClick={() => onDecision(false)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2 text-xs font-semibold text-rose-200 transition hover:bg-rose-500/20"
          >
            <XCircle className="h-4 w-4" />
            Deny
          </button>
          <button
            onClick={() => onDecision(true)}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white transition ${
              isIrreversible
                ? "bg-amber-600 hover:bg-amber-500"
                : "bg-teal-600 hover:bg-teal-500"
            }`}
          >
            <CheckCircle2 className="h-4 w-4" />
            {isIrreversible ? "Approve & Confirm Booking" : "Allow Cross-Site Call"}
          </button>
        </div>
      </div>
    </div>
  );
}
