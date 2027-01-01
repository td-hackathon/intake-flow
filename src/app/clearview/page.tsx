"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, CalendarCheck2, CheckCircle2, ExternalLink, FileJson } from "lucide-react";
import SpecInspectorModal from "@/components/SpecInspectorModal";
import TopNav from "@/components/TopNav";
import { bookSlotLocal, ensureClinicSlots, getBookings, SPECIALTIES } from "@/lib/demo-data";
import type { ClinicBooking, ClinicSlot } from "@/lib/types";

export default function ClearViewPage() {
  const [slots, setSlots] = useState<ClinicSlot[]>([]);
  const [bookings, setBookings] = useState<ClinicBooking[]>([]);
  const [specialty, setSpecialty] = useState(SPECIALTIES[0].name);
  const [period, setPeriod] = useState<"" | "Morning" | "Afternoon">("");
  const [selectedSlot, setSelectedSlot] = useState<ClinicSlot | null>(null);
  const [patientName, setPatientName] = useState("Alex Nguyen");
  const [policyId, setPolicyId] = useState("INS-123");
  const [notes, setNotes] = useState("");
  const [confirmed, setConfirmed] = useState<ClinicBooking | null>(null);
  const [specOpen, setSpecOpen] = useState(false);

  const refresh = () => {
    setSlots(ensureClinicSlots());
    setBookings(getBookings());
  };

  useEffect(() => {
    refresh();
  }, []);

  const filtered = slots.filter(
    (s) => s.specialty === specialty && (period === "" || s.period === period)
  );
  const grouped = filtered.reduce<Record<string, ClinicSlot[]>>((acc, s) => {
    (acc[s.day_label] ||= []).push(s);
    return acc;
  }, {});

  const handleBook = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSlot) return;
    const res = bookSlotLocal({
      slot_id: selectedSlot.slot_id,
      patient_name: patientName,
      policy_id: policyId,
      coverage_note: notes,
    });
    if (res.ok && res.booking) {
      setConfirmed(res.booking);
      setSelectedSlot(null);
      refresh();
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-slate-950 text-slate-100">
      <TopNav onOpenSpec={() => setSpecOpen(true)} />

      <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-300 ring-1 ring-emerald-500/30">
              <CalendarCheck2 className="h-3.5 w-3.5" /> Agentified Site #3
            </div>
            <h1 className="mt-2 text-2xl font-bold text-white">ClearView Clinic Booking</h1>
            <p className="mt-1 text-sm text-slate-400">
              Standalone scheduling portal publishing <code>/sites/clearview/agent-manifest.json</code> (read slots + irreversible confirmed booking).
            </p>
          </div>
          <div className="flex items-center gap-2">
            <a
              href="/sites/clearview/agent-manifest.json"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-semibold text-emerald-300 hover:bg-slate-800"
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

        {confirmed && (
          <div className="mb-6 flex items-center justify-between gap-3 rounded-2xl border border-emerald-500/40 bg-emerald-950/30 p-4 text-sm">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="h-6 w-6 text-emerald-400" />
              <div>
                <div className="font-bold text-white">
                  Booked! Confirmation code: <span className="font-mono text-emerald-300">{confirmed.confirmation_code}</span>
                </div>
                <div className="text-xs text-slate-300">
                  {confirmed.specialty} · {confirmed.day_label} at {confirmed.start_time} · {confirmed.doctor_name}
                </div>
              </div>
            </div>
            <button onClick={() => setConfirmed(null)} className="text-xs text-slate-400 hover:text-white">
              Dismiss
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          {/* Filters */}
          <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
            <h2 className="text-sm font-bold text-white">1. Select Specialty</h2>
            <select
              value={specialty}
              onChange={(e) => {
                setSpecialty(e.target.value);
                setSelectedSlot(null);
              }}
              className="mt-3 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white"
            >
              {SPECIALTIES.map((s) => (
                <option key={s.name} value={s.name}>
                  {s.name}
                </option>
              ))}
            </select>

            <div className="mt-4 flex gap-1.5">
              {(["", "Morning", "Afternoon"] as const).map((p) => (
                <button
                  key={p || "all"}
                  onClick={() => setPeriod(p)}
                  className={`flex-1 rounded-lg py-1.5 text-xs font-semibold transition ${
                    period === p
                      ? "bg-emerald-600 text-white"
                      : "border border-slate-700 bg-slate-950 text-slate-300"
                  }`}
                >
                  {p || "All"}
                </button>
              ))}
            </div>

            <div className="mt-5 rounded-xl border border-slate-800 bg-slate-950 p-3.5 text-xs text-slate-300">
              <div className="font-bold text-white">Recent Confirmed Bookings ({bookings.length})</div>
              {bookings.length === 0 ? (
                <p className="mt-1 text-slate-500">No bookings saved in this browser yet.</p>
              ) : (
                <ul className="mt-2 space-y-2">
                  {bookings.slice(0, 4).map((b) => (
                    <li key={b.confirmation_code} className="rounded-lg bg-slate-900 p-2">
                      <div className="font-mono font-bold text-emerald-300">{b.confirmation_code}</div>
                      <div>{b.patient_name} · {b.specialty}</div>
                      <div className="text-[10px] text-slate-400">{b.day_label} {b.start_time}</div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>

          {/* Slots */}
          <section className="max-h-[520px] overflow-y-auto rounded-2xl border border-slate-800 bg-slate-900 p-5">
            <h2 className="mb-3 text-sm font-bold text-white">2. Open Time Slots</h2>
            <div className="space-y-4">
              {Object.entries(grouped).map(([day, daySlots]) => (
                <div key={day}>
                  <div className="mb-2 text-xs font-semibold text-slate-300">{day}</div>
                  <div className="flex flex-wrap gap-2">
                    {daySlots.map((slot) => (
                      <button
                        key={slot.slot_id}
                        disabled={slot.is_booked}
                        onClick={() => setSelectedSlot(slot)}
                        className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                          slot.is_booked
                            ? "cursor-not-allowed border-slate-800 bg-slate-950 text-slate-600 line-through"
                            : selectedSlot?.slot_id === slot.slot_id
                            ? "border-emerald-400 bg-emerald-600 text-white"
                            : "border-slate-700 bg-slate-950 text-slate-200 hover:border-emerald-500/60"
                        }`}
                      >
                        {slot.start_time}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Form */}
          <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
            <h2 className="text-sm font-bold text-white">3. Confirm Appointment</h2>
            <form onSubmit={handleBook} className="mt-3 space-y-3 text-xs">
              <div className="rounded-xl border border-dashed border-slate-700 bg-slate-950 p-3 text-slate-300">
                {selectedSlot ? (
                  <>
                    <strong className="text-white">{selectedSlot.specialty}</strong> — {selectedSlot.day_label} at{" "}
                    <strong className="text-emerald-300">{selectedSlot.start_time}</strong>
                  </>
                ) : (
                  "Select an open time slot in column 2."
                )}
              </div>
              <input
                type="text"
                required
                value={patientName}
                onChange={(e) => setPatientName(e.target.value)}
                placeholder="Patient name"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
              />
              <input
                type="text"
                value={policyId}
                onChange={(e) => setPolicyId(e.target.value)}
                placeholder="Policy ID (optional)"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-sm text-white"
              />
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Coverage verification note or symptoms..."
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
              />
              <button
                type="submit"
                disabled={!selectedSlot}
                className="w-full rounded-xl bg-emerald-600 py-2.5 text-sm font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
              >
                Confirm Booking
              </button>
            </form>
          </section>
        </div>
      </main>

      <SpecInspectorModal open={specOpen} onClose={() => setSpecOpen(false)} />
    </div>
  );
}
