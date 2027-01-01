/**
 * ShieldCare Insurance — Site Actions Module (ES Module)
 * Effect classification: read-only eligibility queries.
 */
const DEMO_POLICIES = [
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
  },
];

export const siteActions = {
  website_list_demo_policies: {
    effect: "read",
    async handler() {
      return { ok: true, policies: DEMO_POLICIES };
    },
  },
  website_verify_coverage: {
    effect: "read",
    async handler({ policy_id, member_name }) {
      const normalized = String(policy_id || "").trim().toUpperCase();
      const found = DEMO_POLICIES.find((p) => p.policy_id === normalized);
      if (!found) {
        return {
          ok: true,
          found: false,
          policy_id: normalized,
          status: "NOT_FOUND",
          active: false,
          coverage_pct: 0,
          holder_name: member_name || "Unknown",
          message: `No record found for policy ${normalized}.`,
        };
      }
      return {
        ok: true,
        found: true,
        ...found,
        active: found.status === "ACTIVE",
        name_match:
          !member_name ||
          found.holder_name.toLowerCase().includes(String(member_name).toLowerCase()) ||
          String(member_name).toLowerCase().includes(found.holder_name.toLowerCase()),
      };
    },
  },
};

export default siteActions;
