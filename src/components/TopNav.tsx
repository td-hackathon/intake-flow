"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarCheck2,
  FileJson,
  KeyRound,
  Network,
  RotateCcw,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import type { ByokConfig } from "@/lib/types";

type TopNavProps = {
  byok?: ByokConfig;
  onOpenByok?: () => void;
  onOpenSpec?: () => void;
  onReset?: () => void;
  consentRequired?: boolean;
  onToggleConsent?: () => void;
};

export default function TopNav({
  byok,
  onOpenByok,
  onOpenSpec,
  onReset,
  consentRequired,
  onToggleConsent,
}: TopNavProps) {
  const pathname = usePathname();
  const isActive = (target: string) =>
    target === "/" ? pathname === "/" : pathname?.startsWith(target);

  return (
    <header className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-slate-800 bg-slate-900/95 px-5 py-3 backdrop-blur">
      <div className="flex items-center gap-4">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-teal-400 to-emerald-600 text-sm font-black text-slate-950 shadow-lg shadow-emerald-500/20">
            IF
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold tracking-tight text-white">IntakeFlow</span>
              <span className="rounded-full bg-teal-500/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-teal-300 ring-1 ring-teal-500/30">
                Open Agentic Web
              </span>
            </div>
            <p className="text-[11px] text-slate-400">
              3-Site Browser-Native Federation · Manifest + Consent + BYOK
            </p>
          </div>
        </Link>

        {/* Cross-site navigation pills */}
        <nav className="hidden items-center gap-1 rounded-xl border border-slate-800 bg-slate-950 p-1 md:flex">
          <Link
            href="/"
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
              isActive("/") ? "bg-teal-600 text-white" : "text-slate-400 hover:text-white"
            }`}
          >
            <Network className="h-3.5 w-3.5" />
            Hub
          </Link>
          <Link
            href="/shieldcare"
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
              isActive("/shieldcare") ? "bg-sky-600 text-white" : "text-slate-400 hover:text-white"
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            ShieldCare Insurance
          </Link>
          <Link
            href="/clearview"
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
              isActive("/clearview") ? "bg-emerald-600 text-white" : "text-slate-400 hover:text-white"
            }`}
          >
            <CalendarCheck2 className="h-3.5 w-3.5" />
            ClearView Clinic
          </Link>
        </nav>
      </div>

      <div className="flex flex-wrap items-center gap-2 text-xs">
        {typeof consentRequired === "boolean" && onToggleConsent && (
          <button
            onClick={onToggleConsent}
            title="Toggle mandatory human consent dialogs before cross-site calls"
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition ${
              consentRequired
                ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20"
                : "border-amber-500/40 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20"
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            Consent: {consentRequired ? "ON" : "AUTO"}
          </button>
        )}

        {onOpenSpec && (
          <button
            onClick={onOpenSpec}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-[11px] font-semibold text-slate-200 transition hover:border-teal-500/60 hover:text-teal-200"
          >
            <FileJson className="h-3.5 w-3.5 text-teal-400" />
            Spec Inspector
          </button>
        )}

        {onOpenByok && byok && (
          <button
            onClick={onOpenByok}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition ${
              byok.provider !== "demo" && byok.apiKey
                ? "border-violet-500/40 bg-violet-500/15 text-violet-200 hover:bg-violet-500/25"
                : "border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700"
            }`}
          >
            {byok.provider !== "demo" && byok.apiKey ? (
              <Sparkles className="h-3.5 w-3.5 text-violet-300" />
            ) : (
              <KeyRound className="h-3.5 w-3.5 text-amber-300" />
            )}
            {byok.provider !== "demo" && byok.apiKey ? `BYOK: ${byok.provider}` : "BYOK / Demo Mode"}
          </button>
        )}

        {onReset && (
          <button
            onClick={onReset}
            title="Reset demo clinic slots, bookings, and receipts"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-[11px] font-medium text-slate-300 transition hover:bg-slate-700 hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        )}
      </div>
    </header>
  );
}
