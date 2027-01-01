import type { ByokConfig, ClinicBooking, ClinicSlot, InsurancePolicy, IntakeReceipt } from "./types";

export const STORAGE_KEYS = {
  SLOTS: "intakeflow_oaw_slots",
  BOOKINGS: "intakeflow_oaw_bookings",
  RECEIPTS: "intakeflow_oaw_receipts",
  BYOK: "intakeflow_oaw_byok",
  CONSENT_MODE: "intakeflow_oaw_consent_required",
} as const;

export const SPECIALTIES = [
  { name: "Dermatology", doctor: "Dr. Elena Brooks, MD", room: "Suite 204 · Floor 2", fee_usd: 140 },
  { name: "Internal Medicine", doctor: "Dr. Marcus Reed, MD", room: "Suite 102 · Floor 1", fee_usd: 120 },
  { name: "Pediatrics", doctor: "Dr. Priya Nair, MD", room: "Suite 301 · Floor 3", fee_usd: 130 },
  { name: "ENT", doctor: "Dr. Hannah Kim, MD", room: "Suite 208 · Floor 2", fee_usd: 135 },
  { name: "Cardiology", doctor: "Dr. David Morales, MD", room: "Suite 405 · Floor 4", fee_usd: 210 },
];

export const DEMO_POLICIES: InsurancePolicy[] = [
  {
    policy_id: "INS-123",
    holder_name: "Alex Nguyen",
    dob: "1994-05-18",
    status: "ACTIVE",
    coverage_pct: 80,
    plan_name: "ShieldCare Essential PPO",
    facility: "ClearView Clinic (In-Network)",
    valid_until: "2027-12-31",
    notes: "Covers 80% of specialist consultations (Dermatology, Internal Medicine, ENT, Cardiology) after copay.",
    active: true,
    found: true,
  },
  {
    policy_id: "INS-456",
    holder_name: "Sarah Chen",
    dob: "1988-11-02",
    status: "ACTIVE",
    coverage_pct: 95,
    plan_name: "ShieldCare Premier Gold",
    facility: "ClearView Clinic & Regional Centers (In-Network)",
    valid_until: "2027-06-30",
    notes: "Covers 95% of outpatient specialist visits and standard diagnostic labs.",
    active: true,
    found: true,
  },
  {
    policy_id: "INS-789",
    holder_name: "Jordan Lee",
    dob: "1991-09-25",
    status: "EXPIRED",
    coverage_pct: 0,
    plan_name: "ShieldCare Employer Basic",
    facility: "ClearView Clinic",
    valid_until: "2026-10-01",
    notes: "Policy expired. Patient should renew coverage or proceed with self-pay billing.",
    active: false,
    found: true,
  },
  {
    policy_id: "INS-999",
    holder_name: "Maya Patel",
    dob: "2018-03-12",
    status: "ACTIVE",
    coverage_pct: 100,
    plan_name: "ShieldCare Family Pediatric Plus",
    facility: "ClearView Pediatrics (In-Network)",
    valid_until: "2028-12-31",
    notes: "Covers 100% of preventive and specialist pediatric visits in-network.",
    active: true,
    found: true,
  },
];

export const DEFAULT_BYOK: ByokConfig = {
  provider: "demo",
  apiKey: "",
  model: "gemini-3.5-flash-lite",
};

export function generateSeedSlots(): ClinicSlot[] {
  const weekdays = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const today = new Date();
  const morningTimes = ["08:30", "09:30", "10:30"];
  const afternoonTimes = ["14:00", "15:00", "16:00"];
  const slots: ClinicSlot[] = [];

  for (let offset = 0; offset < 7; offset++) {
    const d = new Date(today);
    d.setDate(today.getDate() + offset);
    const iso = d.toISOString().slice(0, 10);
    const mmdd = `${String(d.getMonth() + 1).padStart(2, "0")}/${String(d.getDate()).padStart(2, "0")}`;
    const weekday = weekdays[d.getDay()];
    const dayLabel =
      offset === 0
        ? `Today (${weekday}, ${mmdd})`
        : offset === 1
        ? `Tomorrow (${weekday}, ${mmdd})`
        : `${weekday}, ${mmdd}`;

    for (const spec of SPECIALTIES) {
      const slug = spec.name.toLowerCase().replace(/\s+/g, "-");
      for (const t of morningTimes) {
        slots.push({
          slot_id: `${slug}-${iso}-${t.replace(":", "")}`,
          specialty: spec.name,
          doctor_name: spec.doctor,
          room: spec.room,
          fee_usd: spec.fee_usd,
          day_label: dayLabel,
          slot_date: iso,
          period: "Morning",
          start_time: t,
          is_booked: false,
        });
      }
      for (const t of afternoonTimes) {
        slots.push({
          slot_id: `${slug}-${iso}-${t.replace(":", "")}`,
          specialty: spec.name,
          doctor_name: spec.doctor,
          room: spec.room,
          fee_usd: spec.fee_usd,
          day_label: dayLabel,
          slot_date: iso,
          period: "Afternoon",
          start_time: t,
          is_booked: false,
        });
      }
    }
  }
  return slots;
}

export function ensureClinicSlots(): ClinicSlot[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SLOTS);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {}
  const seeded = generateSeedSlots();
  localStorage.setItem(STORAGE_KEYS.SLOTS, JSON.stringify(seeded));
  return seeded;
}

export function getBookings(): ClinicBooking[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.BOOKINGS);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function getReceipts(): IntakeReceipt[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.RECEIPTS);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveReceipt(receipt: IntakeReceipt): void {
  if (typeof window === "undefined") return;
  const current = getReceipts();
  current.unshift(receipt);
  localStorage.setItem(STORAGE_KEYS.RECEIPTS, JSON.stringify(current.slice(0, 20)));
}

export function resetAllDemoState(): { restoredSlots: number } {
  const seeded = generateSeedSlots();
  if (typeof window !== "undefined") {
    localStorage.setItem(STORAGE_KEYS.SLOTS, JSON.stringify(seeded));
    localStorage.setItem(STORAGE_KEYS.BOOKINGS, JSON.stringify([]));
    localStorage.setItem(STORAGE_KEYS.RECEIPTS, JSON.stringify([]));
  }
  return { restoredSlots: seeded.length };
}

export function loadByokConfig(): ByokConfig {
  if (typeof window === "undefined") return DEFAULT_BYOK;
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.BYOK);
    if (!raw) return DEFAULT_BYOK;
    const merged: ByokConfig = { ...DEFAULT_BYOK, ...JSON.parse(raw) };
    // Auto-migrate deprecated model defaults
    if (merged.model === "gemini-2.5-flash") merged.model = "gemini-3.5-flash-lite";
    if (merged.model === "google/gemini-2.5-flash") merged.model = "google/gemini-3.5-flash-lite";
    if (merged.model === "gpt-4o-mini") merged.model = "gpt-6-luna";
    return merged;
  } catch {
    return DEFAULT_BYOK;
  }
}

export function saveByokConfig(cfg: ByokConfig): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEYS.BYOK, JSON.stringify(cfg));
}

export function verifyPolicyLocal(policyId: string, memberName?: string): InsurancePolicy {
  const normalized = policyId.trim().toUpperCase();
  const found = DEMO_POLICIES.find((p) => p.policy_id === normalized);
  if (!found) {
    return {
      policy_id: normalized,
      holder_name: memberName || "Unknown",
      dob: "-",
      status: "NOT_FOUND",
      coverage_pct: 0,
      plan_name: "Not found",
      facility: "-",
      valid_until: "-",
      notes: `No coverage record matched policy ID '${normalized}'.`,
      active: false,
      found: false,
    };
  }
  return { ...found, active: found.status === "ACTIVE", found: true };
}

export function bookSlotLocal(params: {
  slot_id: string;
  patient_name: string;
  phone?: string;
  policy_id?: string;
  coverage_note?: string;
}): { ok: boolean; booking?: ClinicBooking; error?: string } {
  const slots = ensureClinicSlots();
  const idx = slots.findIndex((s) => s.slot_id === params.slot_id);
  if (idx === -1) return { ok: false, error: `Slot '${params.slot_id}' not found.` };
  if (slots[idx].is_booked) return { ok: false, error: "This time slot is already booked." };

  slots[idx] = { ...slots[idx], is_booked: true };
  localStorage.setItem(STORAGE_KEYS.SLOTS, JSON.stringify(slots));

  const code = `IF-${Math.random().toString(16).slice(2, 8).toUpperCase()}`;
  const booking: ClinicBooking = {
    confirmation_code: code,
    slot_id: slots[idx].slot_id,
    patient_name: params.patient_name.trim() || "Guest Patient",
    phone: params.phone?.trim() || "Not provided",
    policy_id: (params.policy_id || "").trim().toUpperCase(),
    coverage_note: params.coverage_note || "",
    specialty: slots[idx].specialty,
    doctor_name: slots[idx].doctor_name,
    room: slots[idx].room,
    fee_usd: slots[idx].fee_usd,
    day_label: slots[idx].day_label,
    period: slots[idx].period,
    start_time: slots[idx].start_time,
    created_at: new Date().toISOString(),
  };

  const bookings = getBookings();
  bookings.unshift(booking);
  localStorage.setItem(STORAGE_KEYS.BOOKINGS, JSON.stringify(bookings));
  return { ok: true, booking };
}
