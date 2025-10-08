# PRIMUS Deployment Guide

## System Architecture

**PRIMUS** is a modular intelligence framework with:
- React + TypeScript frontend
- Supabase backend (database + auth + edge functions)
- ROSE simulation engine (serverless)

## Database

Schema deployed to Supabase:
- `cases` - Research cases/investigations
- `resources` - APIs, datasets, URLs tracked
- `notes` - Insights and observations
- `simulations` - ROSE recursion outputs
- `persons` - Anonymized entity tracking

All tables have RLS enabled. Users can only access their own data.

## Edge Functions

**rose-simulate** - Runs 10,000+ iteration Monte Carlo simulations
- Input: `case_id`, `run_count` (optional)
- Output: Top 5 probable outcomes with confidence scores
- Auto-generates reasoning based on available data

## Frontend Deployment

### Option 1: Hostinger (Shared Hosting)

1. Upload `dist/` folder contents to `public_html/`
2. No backend required (uses Supabase directly)
3. Set environment variables in build process or use `.env.production`

### Option 2: Vercel/Netlify (Recommended)

1. Connect GitHub repo
2. Set build command: `npm run build`
3. Set output directory: `dist`
4. Add environment variables:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`

### Option 3: Hostinger VPS/Cloud

1. Install Node.js
2. Clone repo
3. Run `npm install && npm run build`
4. Serve `dist/` with nginx or Apache
5. Configure SSL with Let's Encrypt

## Environment Variables

Required in `.env` or hosting platform:

```
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

## Usage

1. Sign up / Sign in
2. Create case with **⌘K** (Command Palette)
3. Add notes or resources manually (future: auto-scanning)
4. Click **Run Simulation** to trigger ROSE
5. View probabilistic outcomes in Simulations tab

## Commands

| Command | Function |
|---------|----------|
| `/new_case` | Create new investigation |
| `/scan_data` | Scan open sources (future) |
| `/simulate` | Run ROSE recursion |
| `/report` | Generate report (future) |

## Security

- Authentication required for all operations
- RLS policies enforce user data isolation
- Edge functions verify JWT tokens
- No personal/private data collection

## Future Modules

- RICHARD (auto-builder) - Code generation for scrapers
- ECHO (memory) - Pattern learning across cases
- META (router) - Agent coordination layer
- Real-time data scanning APIs

## Support

All systems operational. Database, auth, and edge functions deployed and ready.
