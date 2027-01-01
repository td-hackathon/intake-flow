"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, ExternalLink, FileJson, X } from "lucide-react";

type Props = {
  open: boolean;
  onClose: () => void;
};

const FILES = [
  { label: "Hub Manifest", url: "/.well-known/agent-manifest.json" },
  { label: "Agent Network Dir", url: "/.well-known/agent-network.json" },
  { label: "Hub Network JSON", url: "/networks/intakeflow_hub.network.json" },
  { label: "ShieldCare Manifest", url: "/sites/shieldcare/agent-manifest.json" },
  { label: "ShieldCare Network JSON", url: "/sites/shieldcare/shieldcare.network.json" },
  { label: "ClearView Manifest", url: "/sites/clearview/agent-manifest.json" },
  { label: "ClearView Network JSON", url: "/sites/clearview/clearview.network.json" },
];

export default function SpecInspectorModal({ open, onClose }: Props) {
  const [activeUrl, setActiveUrl] = useState(FILES[0].url);
  const [content, setContent] = useState("Loading...");

  useEffect(() => {
    if (!open) return;
    setContent("Loading...");
    fetch(activeUrl)
      .then((r) => r.text())
      .then((text) => {
        try {
          setContent(JSON.stringify(JSON.parse(text), null, 2));
        } catch {
          setContent(text);
        }
      })
      .catch((err) => setContent(`Error loading ${activeUrl}: ${err.message}`));
  }, [open, activeUrl]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
      <div className="flex max-h-[85vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <FileJson className="h-5 w-5 text-teal-400" />
            <div>
              <h2 className="text-sm font-bold text-white">
                Live Open Agentic Web Spec Inspector
              </h2>
              <p className="text-[11px] text-slate-400">
                Inspect every public agent-manifest.json &amp; compiled .network.json live via HTTP.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold text-emerald-300 ring-1 ring-emerald-500/30">
              <CheckCircle2 className="h-3 w-3" /> MVP Spec Compliant
            </span>
            <button
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5 border-b border-slate-800 bg-slate-950/60 px-5 py-2.5">
          {FILES.map((f) => (
            <button
              key={f.url}
              onClick={() => setActiveUrl(f.url)}
              className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                activeUrl === f.url
                  ? "bg-teal-600 text-white"
                  : "bg-slate-800 text-slate-300 hover:bg-slate-700"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="flex items-center justify-between border-b border-slate-800/60 bg-slate-950 px-5 py-1.5 text-[11px]">
          <code className="font-mono text-slate-400">GET {activeUrl}</code>
          <a
            href={activeUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-teal-400 hover:underline"
          >
            Open raw JSON <ExternalLink className="h-3 w-3" />
          </a>
        </div>

        <pre className="flex-1 overflow-auto bg-slate-950 p-5 font-mono text-xs leading-relaxed text-emerald-300">
          {content}
        </pre>
      </div>
    </div>
  );
}
