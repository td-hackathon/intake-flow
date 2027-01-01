# IntakeFlow — Devpost Demo Video Script (< 2 Minutes)

**Target length:** `1:45 – 1:55` (strictly under the 2-minute limit!)
**Recording setup:** 1080p browser window at 100% zoom, clean incognito tab, clear English voiceover (or crisp subtitles).

---

### [0:00 – 0:15] Hook & Problem
- **Visual:** Start on **IntakeFlow Hub (`/`)** showing the 3-site topology map (`Hub → ShieldCare → ClearView`).
- **Voiceover:**
  > "Healthcare intake today forces patients and clinics across disconnected portals—and scraping DOM selectors breaks constantly. Meet **IntakeFlow**, a zero-backend **Open Agentic Web** federation where three independent healthcare websites collaborate safely right inside the browser."

### [0:15 – 0:30] Spec Conformance Proof (Big Judge Points!)
- **Visual:** Click **Spec Inspector** in the top nav, quickly flip between `Hub Manifest`, `ShieldCare Manifest`, and `ClearView Network JSON`. Close modal.
- **Voiceover:**
  > "Every site publishes its own `agent-manifest.json`, data-only `.network.json` graph, and ES module `site-actions.js` with explicit `read` vs. `irreversible` safety tags—verified by our open-source validator script. Visitors bring their own LLM key via BYOK, stored only in `localStorage`, or run instantly in Guided Demo mode."

### [0:30 – 1:10] Live Cross-Site Federation + Human Consent
- **Visual:** Click **"Verify INS-123 + Book Dermatology"**.
  1. Watch the **Peer Allowlist** check turn green and the `ShieldCare` node light up.
  2. Pause **2 seconds** on the **Cross-Site Data Consent** modal (`effect: read`, showing exact payload `policy_id` and `member_name`). Click **Allow Cross-Site Call**.
  3. Watch `INS-123: ACTIVE (80%)` return in the live trace.
  4. Watch `ClearView Clinic` manifest discovery run and match an open Thursday afternoon Dermatology slot.
  5. Pause **2 seconds** on the **Confirm Irreversible Action** modal (`effect: irreversible`). Click **Approve & Confirm Booking**.
- **Voiceover:**
  > "When I ask to verify policy INS-123 and book dermatology on Thursday afternoon, IntakeFlow discovers ShieldCare's manifest, checks the `allowed_peers` policy, and pauses to ask my explicit consent before sharing member data. Once ShieldCare confirms 80% active coverage, the hub passes that verified context to ClearView Clinic, finds an open slot, and enforces a mandatory confirmation gate before making an irreversible booking."

### [1:10 – 1:30] Real Shared State Across Standalone Sites
- **Visual:** Click **Open site** on **ClearView Clinic (`/clearview`)** to prove the standalone booking site shows the exact newly booked slot and confirmation code `IF-XXXXXX`. Briefly flash **ShieldCare (`/shieldcare`)** showing it also works standalone.
- **Voiceover:**
  > "Both ShieldCare and ClearView remain complete standalone websites for human visitors. Opening ClearView immediately shows the exact slot reserved by our federated agent along with the attached insurance verification note."

### [1:30 – 1:50] Edge Case + Close
- **Visual:** Return to Hub, mention/click **Audit History** showing the saved receipt + approved consent log, and end on the `IntakeFlow` title + GitHub/live URL overlay.
- **Voiceover:**
  > "Every decision is logged in the audit trail—whether approved or denied, like when a policy such as INS-789 is expired. IntakeFlow is MIT-licensed, runs at zero server cost, and demonstrates how open agentic websites can make healthcare safer and interoperable. Try it live at the link below!"
