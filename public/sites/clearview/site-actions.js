/**
 * ClearView Clinic — Site Actions Module (ES Module)
 * Effect classification:
 *   - website_list_slots / website_list_bookings: read
 *   - website_book_appointment: irreversible (requires explicit user consent!)
 */
const SLOTS_KEY = "intakeflow_oaw_slots";
const BOOKINGS_KEY = "intakeflow_oaw_bookings";

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export const siteActions = {
  website_list_slots: {
    effect: "read",
    async handler({ specialty, period, day_hint }) {
      const all = readJson(SLOTS_KEY, []);
      let filtered = all.filter((s) => !s.is_booked);
      if (specialty) {
        filtered = filtered.filter((s) => s.specialty.toLowerCase().includes(String(specialty).toLowerCase()));
      }
      if (period) {
        filtered = filtered.filter((s) => s.period.toLowerCase() === String(period).toLowerCase());
      }
      if (day_hint) {
        const matchedDay = filtered.filter((s) =>
          s.day_label.toLowerCase().includes(String(day_hint).toLowerCase())
        );
        if (matchedDay.length > 0) filtered = matchedDay;
      }
      return { ok: true, count: filtered.length, slots: filtered.slice(0, 12) };
    },
  },
  website_book_appointment: {
    effect: "irreversible",
    async handler({ slot_id, patient_name, policy_id, coverage_note, phone }) {
      const slots = readJson(SLOTS_KEY, []);
      const idx = slots.findIndex((s) => s.slot_id === slot_id);
      if (idx === -1) return { ok: false, error: `Slot '${slot_id}' not found.` };
      if (slots[idx].is_booked) return { ok: false, error: "This slot has already been booked." };

      slots[idx] = { ...slots[idx], is_booked: true };
      localStorage.setItem(SLOTS_KEY, JSON.stringify(slots));

      const code = "IF-" + Math.random().toString(16).slice(2, 8).toUpperCase();
      const booking = {
        confirmation_code: code,
        slot_id: slots[idx].slot_id,
        patient_name: patient_name || "Guest Patient",
        phone: phone || "Not provided",
        policy_id: policy_id || "",
        coverage_note: coverage_note || "",
        specialty: slots[idx].specialty,
        doctor_name: slots[idx].doctor_name,
        room: slots[idx].room,
        fee_usd: slots[idx].fee_usd,
        day_label: slots[idx].day_label,
        period: slots[idx].period,
        start_time: slots[idx].start_time,
        created_at: new Date().toISOString(),
      };

      const bookings = readJson(BOOKINGS_KEY, []);
      bookings.unshift(booking);
      localStorage.setItem(BOOKINGS_KEY, JSON.stringify(bookings));
      return { ok: true, booking };
    },
  },
  website_list_bookings: {
    effect: "read",
    async handler() {
      return { ok: true, bookings: readJson(BOOKINGS_KEY, []) };
    },
  },
};

export default siteActions;
