# 🧠 PRIMUS Intelligence Framework

*Autonomous research and simulation platform with reflective AI reasoning.*

**Version:** 2.2  
**Status:** Operational  
**Build Date:** 2025-10-08  

---

## 🧠 Overview

PRIMUS is a modular intelligence system for lawful, open-data analysis and recursive simulation, powered by the ROSE reflection engine.

It is engineered for transparency, not surveillance—focused on systemic insight, pattern detection, and simulation-driven forecasting.

Built with:
- **Bolt.new** for app prototyping
- **Supabase** for edge functions, auth, DB
- **Vite + React + TypeScript** for front-end

---

## ⚙️ Core Modules

| Module             | Function                                 | Status   |
|--------------------|------------------------------------------|----------|
| **PRIMUS (Core)**  | Master controller, manages flow          | ✅ Active |
| **ROSE**           | Monte Carlo + sanity-check sim engine    | ✅ Active |
| **Ingest**         | RSS / API / File importer                | ✅ Active |
| **Analysis**       | Pattern correlation & insights           | ✅ Active |
| **Reports**        | Markdown & JSON reports                  | ✅ Active |
| **Command Bar**    | 8-button UI launcher                     | ✅ Active |
| **Auto-Verifier**  | Health checks on startup                 | ✅ Active |

---

## 🔍 Key Features

### Intelligence Core
- Multi-source ingestion (RSS, API, CSV/JSON)
- Recursive case tracking
- Anomaly + trend detection
- Timeline correlation

### ROSE Engine (Simulation)
- 10,000 iteration Monte Carlo
- Reflective logic validation
- Causal anomaly detection
- Behavior plausibility estimation
- Confidence re-weighting (`original × logic × plausibility`)
- Reflection metadata shown in UI

### User Interface
- Dark Mode UX
- 8-button Command Bar
- ⌘K Command Palette
- 4 Analysis Tabs: Notes, Resources, Patterns, Simulations
- Mobile-friendly layout
- Toasts + modals + validations

### Automation
- Self-checks on login
- Auto-create system log case
- Logs all deploy versions
- Live UI updates after action

---

## 🛡️ Ethics & Safety

PRIMUS is strictly limited to:
- Educational + journalistic use
- Public data only
- No personal data modeling
- No surveillance, scraping, or profiling

Reflection engine uses:
- Case data only
- Heuristic, abstract plausibility—not real person modeling

> "Clarity through lawful data.  
> Insight through simulation.  
> Truth through transparency."  
> — **PRIMUS Doctrine**

---

## 🚀 Quick Start

### Prereqs
- Node 18+
- Supabase project
- `.env` file configured

### Install

```bash
git clone <repo-url>
cd primus-intelligence
npm install
cp .env.example .env  # then edit with your Supabase keys
npm run dev           # start local dev

VITE_SUPABASE_URL=your-project-url
VITE_SUPABASE_ANON_KEY=your-anon-key

/new_case     
/scan_data    
/fetch_api    
/import_file  
/analyze      
/simulate     
/report       
/export        

primus-intelligence/
├── src/
│   ├── components/    → UI & modals
│   ├── services/      → API + sim logic
│   ├── styles/        → Tailwind/CSS
│   └── supabase.ts    → Supabase client
├── supabase/
│   ├── functions/     → 7 edge functions
│   └── migrations/    → SQL schema
├── dist/              → Build output
├── docs/              → Dev docs
└── .env.example       → Starter config

npm run build
# upload /dist contents to /public_html
# configure .env in control panel

npm i -g vercel
vercel
# follow prompts

VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=

npm run build
# Login to app
# See "Primus System Log" case → all tests
