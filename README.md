<div align="center">

# IntakeFlow

**A browser-native, zero-backend Open Agentic Web federation for healthcare intake, insurance eligibility verification, and clinic scheduling.**

[![License: MIT](https://img.shields.io/badge/License-MIT-emerald.svg)](LICENSE)
[![Open Agentic Web](https://img.shields.io/badge/Spec-Worldwide_Agentic_Web_MVP-0d9488.svg)](https://github.com/cognizant-ai-labs/agentic-web)
[![Next.js](https://img.shields.io/badge/Next.js-15-000000.svg?logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178c6.svg?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Hosting Cost](https://img.shields.io/badge/Hosting-$0_Static_Export-success.svg)](#deployment-0-static-hosting)

Built for the **[Cognizant Open Agentic Web Challenge](https://cognizant-agenticweb.devpost.com/)**

[Features](#key-features) • [Architecture](#architecture) • [Quick Start](#getting-started) • [Manifests](#federated-sites--exposed-tools) • [Security & BYOK](#security-trust--byok-model) • [Deployment](#deployment-0-static-hosting)

</div>

---

## Why IntakeFlow?

Coordinating a single patient visit typically forces people and staff to jump across disconnected insurance portals and clinic calendars. Traditional browser-automation agents try to solve this by guessing CSS selectors and scraping DOMs—which breaks whenever a page changes and centralizes sensitive credentials on a backend server.

**IntakeFlow demonstrates the Open Agentic Web alternative:**

| Dimension | Legacy DOM Automation | **IntakeFlow (Open Agentic Web)** |
| :--- | :--- | :--- |
| **Discovery** | Hardcoded URLs & fragile CSS selectors | Public `agent-manifest.json` & `.network.json` graphs |
| **Execution Runtime** | Heavy server-side Python / headless browser | **100% browser-native** static web app (zero backend) |
| **LLM Credentials** | Host-funded server API keys (`.env`) | **BYOK** (visitor-supplied key in `localStorage`) + zero-key Demo Mode |
| **Safety & Privacy** | Blind clicking & implicit data sharing | `peer_policy.allowed_peers` allowlist + **explicit human consent modals** |
| **Hosting Cost** | VPS / Docker RAM costs | **$0** on Vercel, Cloudflare Pages, or GitHub Pages |

---

## Key Features

- **3-Site Cross-Domain Federation** — Separate, independently browsable healthcare websites (`IntakeFlow Hub`, `ShieldCare Insurance`, and `ClearView Clinic`) collaborate through machine-readable manifests and structured tool contracts.
- **Zero Backend, $0 Hosting** — Exports cleanly to static HTML/CSS/JS/JSON via Next.js `output: "export"` with CORS headers preconfigured for `vercel.json` and `public/_headers`.
- **Bring Your Own LLM Key (BYOK)** — Supports **Google Gemini**, **OpenAI**, and **OpenRouter** directly from the visitor's browser, plus a deterministic **Guided Demo Mode** so evaluators can test immediately with zero setup.
- **Explicit Human-in-the-Loop Consent** — Every cross-site `read` call displays a **Cross-Site Data Consent** modal showing exact fields leaving the site; `irreversible` booking mutations require a mandatory confirmation gate.
- **Live Protocol Trace & Spec Inspector** — Watch manifest discovery, allowlist checks, consent decisions, and tool payloads in real time, and inspect every live `agent-manifest.json` and `.network.json` directly inside the UI.
- **Reusable Conformance Validator & CI** — Includes `scripts/validate_spec.mjs` and a GitHub Actions workflow (`.github/workflows/ci.yml`) that validates manifests, `front_man` references, `site-actions.js` modules, TypeScript types, and static builds on every push.

---

## Architecture

IntakeFlow operates entirely inside the visitor's browser. When a patient enters a natural-language request on **IntakeFlow Hub**, the in-browser runtime resolves intent via the visitor's chosen LLM (or local parser), fetches peer manifests via standard `fetch()`, verifies `allowed_peers` trust policy, pauses for human consent, executes `website_*` actions, and records a verifiable audit receipt.

```mermaid
flowchart LR
    User["Patient / Judge<br/>(Web Browser)"]
    BYOK["BYOK LLM Provider<br/>(Gemini / OpenAI / OpenRouter / Demo)"]
    Hub["Site 1: IntakeFlow Hub<br/>/.well-known/agent-manifest.json<br/>front_man: intake_coordinator"]
    Consent["Allowlist & Human<br/>Consent Gate"]
    Shield["Site 2: ShieldCare Insurance<br/>/sites/shieldcare/agent-manifest.json<br/>effect: read"]
    Clinic["Site 3: ClearView Clinic<br/>/sites/clearview/agent-manifest.json<br/>effect: read + irreversible"]
    Store["Browser localStorage<br/>(Slots, Bookings, Receipts, Key)"]

    User --> Hub
    Hub <-->|"Direct browser call"| BYOK
    Hub --> Consent
    Consent -->|"1. Verify coverage"| Shield
    Consent -->|"2. List slots & confirm booking"| Clinic
    Shield -.->|"Coverage context"| Hub
    Clinic <--> Store
    Hub <--> Store
```

---

## Federated Sites & Exposed Tools

Each site publishes its own `agent-manifest.json`, human-readable `.hocon` source, compiled data-only `.network.json` graph, and ES module `site-actions.js`:

| Site | UI Route | Manifest Endpoint | Front-Man Agent | Exposed Tools (`effect`) |
| :--- | :--- | :--- | :--- | :--- |
| **IntakeFlow Hub** *(Orchestrator)* | `/` | `/.well-known/agent-manifest.json` | `intake_coordinator` | `website_list_peers` (`read`)<br/>`website_fetch_peer_manifest` (`read`)<br/>`website_get_receipts` (`read`) |
| **ShieldCare Insurance** *(Peer)* | `/shieldcare` | `/sites/shieldcare/agent-manifest.json` | `eligibility_verifier` | `website_verify_coverage` (`read`)<br/>`website_list_demo_policies` (`read`) |
| **ClearView Clinic** *(Peer)* | `/clearview` | `/sites/clearview/agent-manifest.json` | `scheduling_agent` | `website_list_slots` (`read`)<br/>`website_list_bookings` (`read`)<br/>`website_book_appointment` (`irreversible`) |

> All `agent-manifest.json`, `agent-network.json`, `.network.json`, and `site-actions.js` files are served with `Access-Control-Allow-Origin: *` via [vercel.json](vercel.json) and [public/_headers](public/_headers).

---

## Security, Trust & BYOK Model

1. **Peer Allowlist Enforcement (`peer_policy.allowed_peers`)** — Before loading any external peer manifest, the runtime verifies the target peer ID against the Hub's allowlist. Unlisted peers are blocked and logged in the trace timeline.
2. **Effect-Based Action Classification** — Every exposed tool declares one of `read`, `write`, or `irreversible` in both `agent-manifest.json` and `site-actions.js`.
3. **Human-in-the-Loop Consent** — Cross-site data sharing displays the exact JSON payload, sender, recipient, tool name, and purpose before execution. Irreversible actions (`website_book_appointment`) require explicit user approval.
4. **Client-Only Key Storage** — BYOK API keys are stored solely in browser `localStorage` and transmitted directly from the browser to the user-selected LLM endpoint. No backend server ever receives or logs keys.
5. **Auditability** — Every approved or denied decision is preserved in the **Audit History** tab.

---

## Getting Started

### Prerequisites

- **Node.js** `>= 20.0.0` (Node 22 LTS recommended)
- **npm** `>= 10.0.0`

### Installation

```bash
git clone https://github.com/td-hackathon/intake-flow.git
cd intake-flow
npm install
```

### Run Locally

```bash
npm run dev
```

Open **`http://localhost:3000`** in your browser:

- **IntakeFlow Hub:** `http://localhost:3000/`
- **ShieldCare Insurance:** `http://localhost:3000/shieldcare`
- **ClearView Clinic:** `http://localhost:3000/clearview`
- **Hub Raw Manifest:** `http://localhost:3000/.well-known/agent-manifest.json`
- **Agent Network Directory:** `http://localhost:3000/.well-known/agent-network.json`

### Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start the local Next.js development server on port `3000` |
| `npm run validate:spec` | Run the Open Agentic Web conformance validator across all 3 sites |
| `npm run typecheck` | Run strict TypeScript type checking (`tsc --noEmit`) |
| `npm run build` | Export the static production bundle to `out/` |
| `npm run check` | Run `validate:spec`, `typecheck`, and `build` in sequence |

### Optional: Using a Real LLM Key (BYOK)

No `.env` file is required. To test with live LLM inference:

1. Click **`BYOK / Demo Mode`** in the top navigation bar.
2. Select **Google Gemini**, **OpenAI**, or **OpenRouter**.
3. Enter your model identifier and API key, then click **Save Settings**.

*(If no key is provided, IntakeFlow runs in **Guided Demo Mode** with deterministic browser parsing so every flow works out of the box.)*

---

## Demo Sandbox Data

Use these pre-seeded insurance policies to test both happy paths and expired-coverage edge cases:

| Policy ID | Member Name | Status | Coverage | Valid Until |
| :--- | :--- | :--- | :--- | :--- |
| `INS-123` | Alex Nguyen | `ACTIVE` | 80% | `2027-12-31` |
| `INS-456` | Sarah Chen | `ACTIVE` | 95% | `2027-06-30` |
| `INS-789` | Jordan Lee | `EXPIRED` | 0% | `2026-10-01` |
| `INS-999` | Maya Patel | `ACTIVE` | 100% | `2028-12-31` |

Click **Reset** in the top navigation bar at any time to restore all clinic slots, clear test bookings, and reset audit history.

---

## Deployment ($0 Static Hosting)

### Vercel (Recommended)

1. Push this repository to a **public GitHub repository**.
2. Import the repository into [Vercel](https://vercel.com) (leave **Root Directory** blank—this is a root-level project).
3. Vercel runs `npm run build`, publishes the static output, and automatically applies [vercel.json](vercel.json) CORS headers.

### Cloudflare Pages / Netlify

- **Build command:** `npm run build`
- **Output directory:** `out`
- CORS headers in [public/_headers](public/_headers) are picked up automatically.

### Post-Deploy Verification Checklist

Open these URLs in an incognito browser window after deploying:

- `https://<your-domain>/`
- `https://<your-domain>/.well-known/agent-manifest.json`
- `https://<your-domain>/.well-known/agent-network.json`
- `https://<your-domain>/sites/shieldcare/agent-manifest.json`
- `https://<your-domain>/sites/clearview/agent-manifest.json`

---

## Project Structure

```text
IntakeFlow/
├── .github/
│   └── workflows/
│       └── ci.yml                       # Automated CI (validate:spec, typecheck, build)
├── docs/
│   └── DEMO_SCRIPT.md                   # Under-2-minute Devpost demo video script
├── public/
│   ├── _headers                         # CORS headers for Cloudflare Pages / Netlify
│   ├── .well-known/
│   │   ├── agent-manifest.json          # Site 1 manifest (IntakeFlow Hub)
│   │   └── agent-network.json           # Federation peer directory
│   ├── networks/
│   │   ├── intakeflow_hub.hocon         # Human-readable network graph source
│   │   └── intakeflow_hub.network.json  # Compiled data-only network JSON
│   ├── runtime/
│   │   └── site-actions.js              # ES module exposing Hub website_* actions
│   └── sites/
│       ├── shieldcare/                  # Site 2: ShieldCare Insurance Portal
│       │   ├── agent-manifest.json
│       │   ├── shieldcare.hocon
│       │   ├── shieldcare.network.json
│       │   └── site-actions.js
│       └── clearview/                   # Site 3: ClearView Clinic Booking Portal
│           ├── agent-manifest.json
│           ├── clearview.hocon
│           ├── clearview.network.json
│           └── site-actions.js
├── scripts/
│   └── validate_spec.mjs                # Reusable Open Agentic Web conformance validator
├── src/
│   ├── app/
│   │   ├── layout.tsx                   # Root layout & metadata
│   │   ├── globals.css                  # Tailwind CSS styles
│   │   ├── page.tsx                     # Site 1: IntakeFlow Hub UI
│   │   ├── shieldcare/page.tsx          # Site 2: ShieldCare standalone UI
│   │   └── clearview/page.tsx           # Site 3: ClearView standalone UI
│   ├── components/
│   │   ├── TopNav.tsx                   # Cross-site nav, consent toggle, BYOK & inspector triggers
│   │   ├── ByokModal.tsx                # BYOK LLM provider & API key dialog
│   │   ├── ConsentModal.tsx             # Explicit cross-site & irreversible consent card
│   │   └── SpecInspectorModal.tsx       # Live JSON inspector for manifests & networks
│   └── lib/
│       ├── types.ts                     # Shared TypeScript interfaces
│       ├── demo-data.ts                 # Seeded healthcare data & localStorage helpers
│       └── agentic-runtime.ts           # Browser-native runtime, BYOK router & federation engine
├── .gitignore
├── LICENSE                              # MIT License
├── next.config.ts                       # Static export configuration
├── package.json
├── postcss.config.js
├── README.md
├── tailwind.config.js
├── tsconfig.json
└── vercel.json                          # Vercel CORS headers for manifests & networks
```

---

## Roadmap

- [x] 3 independent agentified sites conforming to the Open Agentic Web MVP manifest layout
- [x] Browser-native runtime with BYOK (Gemini, OpenAI, OpenRouter) and Guided Demo Mode
- [x] Peer allowlist enforcement, explicit cross-site consent cards, and audit trail
- [x] Live Spec Inspector & reusable conformance validator + CI workflow
- [ ] Cross-origin iframe / WebMCP transport for physically separate domains
- [ ] Real FHIR / OpenEMR sandbox adapter for clinical interoperability
- [ ] Optional voice-first intake ingress layer

---

## Contributing

Contributions, issues, and feature requests are welcome! Before opening a pull request, please ensure all checks pass:

```bash
npm run check
```

---

## License

This project is open source under the **[MIT License](LICENSE)**.

## Acknowledgments

- [Cognizant AI Lab — Open Agentic Web](https://github.com/cognizant-ai-labs/agentic-web) for the Worldwide Agentic Web MVP specification and reference architecture.
- The **Open Agentic Web Challenge** partners (Cognizant, MIT Media Lab NANDA, Mozilla Otari, and AWS).
