"use client";

import React, { useEffect, useState } from "react";
import { KeyRound, Shield, X } from "lucide-react";
import type { ByokConfig, ByokProvider } from "@/lib/types";

type Props = {
  open: boolean;
  config: ByokConfig;
  onSave: (cfg: ByokConfig) => void;
  onClose: () => void;
};

type ProviderMeta = {
  label: string;
  model: string;
  presets: Array<{ id: string; note: string }>;
  hint: string;
};

const PROVIDER_DEFAULTS: Record<ByokProvider, ProviderMeta> = {
  demo: {
    label: "Guided Demo (No Key Required)",
    model: "local-deterministic",
    presets: [],
    hint: "Instant zero-cost browser execution so judges can test the full federation immediately without pasting an API key.",
  },
  gemini: {
    label: "Google Gemini (BYOK)",
    model: "gemini-3.5-flash-lite",
    presets: [
      { id: "gemini-3.5-flash-lite", note: "Default · Fastest" },
      { id: "gemini-helium", note: "General · Dec 2026" },
      { id: "gemini-3.8-flash", note: "Workhorse" },
    ],
    hint: "Calls generativelanguage.googleapis.com directly from your browser using your own API key. Pick a preset or type any valid model ID.",
  },
  openai: {
    label: "OpenAI (BYOK)",
    model: "gpt-6-luna",
    presets: [{ id: "gpt-6-luna", note: "Default · Replacement for gpt-4o-mini" }],
    hint: "Calls api.openai.com directly from your browser using your own API key. Pick a preset or type any valid model ID.",
  },
  openrouter: {
    label: "OpenRouter (BYOK)",
    model: "google/gemini-3.5-flash-lite",
    presets: [
      { id: "google/gemini-3.5-flash-lite", note: "Fast & low cost" },
      { id: "google/gemini-helium", note: "Balanced" },
      { id: "google/gemini-3.8-flash", note: "Workhorse" },
    ],
    hint: "Calls openrouter.ai directly from your browser with any model slug you choose.",
  },
};

export default function ByokModal({ open, config, onSave, onClose }: Props) {
  const [provider, setProvider] = useState<ByokProvider>(config.provider);
  const [apiKey, setApiKey] = useState(config.apiKey);
  const [model, setModel] = useState(config.model);

  useEffect(() => {
    if (open) {
      setProvider(config.provider);
      setApiKey(config.apiKey);
      setModel(config.model || PROVIDER_DEFAULTS[config.provider].model);
    }
  }, [open, config]);

  if (!open) return null;

  const handleProviderChange = (next: ByokProvider) => {
    setProvider(next);
    setModel(PROVIDER_DEFAULTS[next].model);
  };

  const presets = PROVIDER_DEFAULTS[provider].presets;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-2xl border border-slate-700 bg-slate-900 p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500/15 text-violet-300 ring-1 ring-violet-500/30">
              <KeyRound className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">Bring Your Own LLM Key (BYOK)</h2>
              <p className="text-xs text-slate-400">
                Browser-native inference — keys stay exclusively in your localStorage.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-300">LLM Provider</label>
            <select
              value={provider}
              onChange={(e) => handleProviderChange(e.target.value as ByokProvider)}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white focus:border-teal-500 focus:outline-none"
            >
              {(Object.keys(PROVIDER_DEFAULTS) as ByokProvider[]).map((key) => (
                <option key={key} value={key}>
                  {PROVIDER_DEFAULTS[key].label}
                </option>
              ))}
            </select>
            <p className="mt-1.5 text-[11px] leading-relaxed text-slate-400">
              {PROVIDER_DEFAULTS[provider].hint}
            </p>
          </div>

          {provider !== "demo" && (
            <>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                  Model Identifier (select preset or type custom ID)
                </label>
                {presets.length > 0 && (
                  <div className="mb-2 flex flex-wrap gap-1.5">
                    {presets.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setModel(p.id)}
                        className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition ${
                          model === p.id
                            ? "border-violet-400 bg-violet-500/20 text-violet-200"
                            : "border-slate-700 bg-slate-950 text-slate-300 hover:border-slate-500"
                        }`}
                      >
                        <span className="font-mono">{p.id}</span>
                        <span className="ml-1.5 text-[10px] text-slate-400">· {p.note}</span>
                      </button>
                    ))}
                  </div>
                )}
                <input
                  type="text"
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  placeholder="Enter any model identifier..."
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 font-mono text-sm text-white focus:border-teal-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                  Your API Key
                </label>
                <input
                  type="password"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder={provider === "gemini" ? "AIza..." : "sk-..."}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 font-mono text-sm text-white focus:border-teal-500 focus:outline-none"
                />
              </div>
            </>
          )}

          <div className="flex items-start gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-3 text-[11px] text-emerald-200">
            <Shield className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
            <span>
              <strong>Zero server cost &amp; privacy-first:</strong> IntakeFlow has no backend server.
              Your API key is stored only in this browser&apos;s <code>localStorage</code> and sent
              directly from your browser to the chosen provider.
            </span>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end gap-2">
          <button
            onClick={onClose}
            className="rounded-xl border border-slate-700 px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800"
          >
            Cancel
          </button>
          <button
            onClick={() => {
              onSave({ provider, apiKey, model: model.trim() || PROVIDER_DEFAULTS[provider].model });
              onClose();
            }}
            className="rounded-xl bg-teal-600 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-500"
          >
            Save Settings
          </button>
        </div>
      </div>
    </div>
  );
}
