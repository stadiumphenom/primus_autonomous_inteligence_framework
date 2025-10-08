# PRIMUS Intelligence Framework
*Autonomous research and simulation platform with reflective AI reasoning.*

**Version:** 2.2
**Status:** Operational
**Build Date:** 2025-10-08

---

## 🧠 Overview

**PRIMUS** is an ethical, modular intelligence system designed for open-data analysis, recursive simulation, and pattern recognition. It operates entirely within legal and educational boundaries, focusing on structured data, statistical modeling, and reflective reasoning via its **ROSE Engine**.

Built on:
- **Bolt.new** for rapid app prototyping
- **Supabase** for database, authentication, and 7 edge functions
- **Vite + React + TypeScript** for modern front-end development

---

## ⚙️ Core Modules

| Module | Function | Status |
|---------|-----------|--------|
| **PRIMUS (Core)** | Coordinates logic and manages workflow | ✓ Active |
| **ROSE (Simulation)** | Monte Carlo + Sanity Check reflection layer | ✓ Active |
| **Analysis Engine** | Pattern correlation across notes + resources | ✓ Active |
| **Data Ingestion** | RSS, API, CSV/JSON scanning and import | ✓ Active |
| **Reporting** | Markdown and JSON export generation | ✓ Active |
| **Command Bar** | 8-button UI toolbar for all operations | ✓ Active |
| **Auto-Verifier** | System health checks on login | ✓ Active |

---

## 🧩 Key Features

### Intelligence Core
- **Case Management:** Create and manage research or analysis cases
- **Multi-source Data:** Safely ingest public datasets (RSS, APIs, CSVs, JSON)
- **Pattern Correlation:** Automated detection of anomalies and trends
- **Temporal Analysis:** Activity tracking and timeline clustering

### ROSE Simulation Engine
- **10,000 iteration Monte Carlo analysis**
- **Top 5 outcome predictions with confidence scores**
- **NEW: Reflective Sanity Check layer**
  - Internal validation (logical consistency)
  - Causal-anomaly detection (contradiction analysis)
  - Human-behavior plausibility proxy (abstract heuristics)
  - Re-scored confidence: `original × logic × plausibility`
  - Reflection metadata visible in UI with badges

### User Interface
- **Command Bar:** 8-button toolbar for quick access
  - New Case, Scan Data, Fetch API, Import File
  - Analyze, Simulate, Report, Export
  - Modals for data input with validation
  - Toast notifications for status updates
- **Command Palette:** ⌘K keyboard shortcuts for power users
- **4 Analysis Tabs:** Notes, Resources, Analysis, Simulations
- **Action Buttons:** In-context controls in case detail view
- **Responsive Design:** Mobile-friendly layout

### Automation
- **Auto-Verification:** Confirms system integrity on login
- **System Logging:** Creates "Primus System Log" case automatically
- **Version Tracking:** Logs every stable deployment
- **Real-time Updates:** Live refresh after operations

---

## 🔐 Ethics and Safety

PRIMUS is designed exclusively for:
- **Educational, scientific, and journalistic research**
- **Public, open-source data analysis**
- **Transparent simulation and pattern detection**

It will never:
- Target, profile, or track real individuals
- Access private or restricted data
- Operate outside legal or ethical standards
- Use personal information for modeling

**Reflection Layer Compliance:**
- Uses only case-specific data (notes, resources)
- No real-person tracking or profiling
- Abstract behavioral heuristics only
- No external personal data integration

> *"Clarity through lawful data. Insight through simulation. Truth through transparency."*
> — **PRIMUS Doctrine**

---

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ and npm
- Supabase account with project created
- Environment variables configured

### Installation

```bash
# Clone repository
git clone <your-repo-url>
cd primus-intelligence

# Install dependencies
npm install

# Configure environment
cp .env.example .env
# Edit .env with your Supabase credentials

# Start development server
npm run dev

# Build for production
npm run build
```

### Environment Variables

```env
VITE_SUPABASE_URL=your-supabase-project-url
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
```

---

## 📊 Architecture

### Database Schema (Supabase)

| Table | Purpose | RLS |
|-------|---------|-----|
| `cases` | Investigation tracking | ✓ |
| `resources` | External data sources | ✓ |
| `notes` | Insights and observations | ✓ |
| `simulations` | ROSE output storage | ✓ |
| `persons` | Anonymized entity tracking | ✓ |

### Edge Functions (7 Active)

| Function | Purpose | JWT |
|----------|---------|-----|
| `rose-simulate` | Monte Carlo + reflection | ✓ |
| `scan-data` | Open data scanning | ✓ |
| `fetch-api` | Generic API calls | ✓ |
| `ingest-file` | CSV/JSON ingestion | ✓ |
| `analyze-case` | Pattern analysis | ✓ |
| `generate-report` | Report generation | ✓ |
| `export-data` | Data export | ✓ |

---

## 🎯 Usage

### Command Bar

**8 quick-access buttons:**

1. **New Case** - Create investigation
2. **Scan Data** - Scan RSS/API/URL
3. **Fetch API** - Call public endpoint
4. **Import File** - Upload CSV/JSON
5. **Analyze** - Run pattern analysis
6. **Simulate** - ROSE 10K iterations
7. **Report** - Generate markdown
8. **Export** - Download JSON/CSV

### Command Palette

Press `⌘K` (Cmd+K or Ctrl+K) to open:

```
/new_case      - Create new investigation
/scan_data     - Scan open data sources
/fetch_api     - Call public API endpoint
/ingest_file   - Upload dataset
/analyze       - Run pattern correlation
/simulate      - Run ROSE simulation
/report        - Generate markdown report
/export        - Export data
```

### Example Workflow

```bash
# 1. Create a case
Click "New Case" → Enter title and description

# 2. Add data sources
Click "Scan Data" → Add RSS feed URL
Click "Fetch API" → Add API endpoint
Click "Import File" → Upload CSV dataset

# 3. Analyze
Click "Analyze" → View patterns in Analysis tab

# 4. Simulate
Click "Simulate" → ROSE generates 5 outcomes with reflection

# 5. Export
Click "Report" → Downloads markdown summary
Click "Export" → Downloads JSON data
```

---

## 🛠️ Development

### Project Structure

```
primus-intelligence/
├── src/
│   ├── components/     # React components
│   │   ├── Auth.tsx
│   │   ├── CaseDetail.tsx
│   │   ├── CaseList.tsx
│   │   ├── CommandBar.tsx
│   │   └── CommandPalette.tsx
│   ├── services/       # Business logic
│   │   ├── api.ts
│   │   ├── simulation.ts
│   │   └── verifier.ts
│   ├── styles/         # CSS modules
│   └── supabase.ts     # Supabase client
├── supabase/
│   ├── functions/      # Edge functions (7)
│   └── migrations/     # Database migrations
├── dist/               # Build output
└── docs/               # Documentation
```

### Adding a New Command

1. Create edge function in `supabase/functions/`
2. Add API method in `src/services/api.ts`
3. Add button to `CommandBar.tsx`
4. Add command to `CommandPalette.tsx`
5. Deploy edge function with Supabase CLI
6. Test with auto-verifier

### Running Tests

```bash
# Build project
npm run build

# Auto-verifier runs on login
# Check "Primus System Log" case for results

# Manual verification
# Login → Console shows verification results
```

---

## 📦 Deployment

### Hostinger + Supabase

**1. Build application:**
```bash
npm run build
# Creates dist/ folder
```

**2. Upload to Hostinger:**
- Upload `dist/` contents to `public_html`
- Configure environment variables in control panel

**3. Verify Supabase:**
- Confirm all 7 edge functions deployed
- Check database migrations applied
- Test RLS policies active

**4. Run auto-verifier:**
- Login to application
- Check "Primus System Log" case
- Verify all systems pass

### Vercel (Alternative)

```bash
npm install -g vercel
vercel
# Follow prompts, add environment variables
```

### Environment Configuration

All platforms require:
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

---

## 📚 Documentation

- **DEPLOYMENT.md** - Full deployment instructions
- **SYSTEM_STATUS.md** - Current system state and specs
- **COMMANDBAR_GUIDE.md** - Command bar usage guide

---

## 🔄 Recent Updates

### v2.2 (2025-10-08)
- Added Command Bar with 8 quick-access buttons
- Created modals for Scan Data, Fetch API, Import File
- Added toast notifications for operation status
- Responsive design for mobile devices

### v2.1 (2025-10-08)
- Upgraded ROSE with Sanity Check reflection layer
- Added logical consistency validation
- Added causal-anomaly detection
- Added human-behavior plausibility proxy
- Added reflection metadata to UI

### v2.0 (2025-10-08)
- Complete system build with 7 edge functions
- Added Analysis engine for pattern correlation
- Added Report generation (markdown)
- Added Export functionality (CSV/JSON)
- Added Auto-verifier module
- Created System Log case

---

## 📈 Performance

- **Build size:** ~316 KB (gzipped: 91 KB)
- **Edge function cold start:** <500ms
- **ROSE simulation:** ~2s for 10,000 iterations with reflection
- **Database queries:** RLS-optimized indexes
- **Command bar:** <50ms load time

---

## 🤝 Contributing

PRIMUS is built for ethical research and education. Contributions should:
- Maintain ethical standards
- Include proper documentation
- Follow existing code style
- Add tests where applicable

---

## 📄 License

This project is for educational and research purposes. Use responsibly and ethically.

---

## 🔗 Links

- **Supabase Docs:** https://supabase.com/docs
- **React Docs:** https://react.dev
- **Vite Docs:** https://vitejs.dev

---

**Built with clarity. Powered by simulation. Guided by ethics.**

*PRIMUS ready. Build complete. Iteration stable.*
