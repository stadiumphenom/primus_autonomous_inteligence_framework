/**
 * ROSE v5.1 Edge Function — Figma Enhanced
 * ----------------------------------------
 * Adaptive + Visual + Reflective Simulation Core
 * 1. Fetch case + relational data from Supabase
 * 2. Run adaptive simulation (rose_v5_simulate.ts)
 * 3. Run reflection (rose_reflection.ts)
 * 4. Persist results
 * 5. Push summary to Figma (authorized)
 */

import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { createClient } from 'npm:@supabase/supabase-js@2';
import { runROSEv5Simulation } from './rose/rose_v5_simulate.ts';
import { runROSEReflection } from './rose/rose_reflection.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Input, Apikey',
};

// Authorized Figma API key (user provided)
const FIGMA_API_KEY = 'figd_nj28KsKCS2jXTi876uOGfUuOx72fVpnGrBwzg9-C';

// Optional: place your Figma file key here
const FIGMA_FILE_KEY = 'YOUR_FIGMA_FILE_KEY_HERE'; // e.g. 'AbCdEfGh12345XYZ'

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  const trace: string[] = [];
  const log = (msg: string) => { console.log(msg); trace.push(msg); };

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    if (!supabaseUrl || !supabaseServiceKey) throw new Error('Missing Supabase configuration');

    const supabase = createClient(supabaseUrl, supabaseServiceKey);
    const body = await req.json();
    const { case_id } = body;
    if (!case_id) throw new Error('case_id is required');

    log(`[ROSE] Loading case ${case_id}`);
    const { data: caseData, error } = await supabase
      .from('cases')
      .select('*, notes(*), resources(*), people(*), locations(*), evidence(*), relationships(*), timeline_events(*), communications(*), financial_records(*)')
      .eq('id', case_id)
      .maybeSingle();

    if (error || !caseData) throw new Error(`Case not found: ${case_id}`);

    // STEP 1: Adaptive Simulation
    log(`[ROSE] Running adaptive visual simulation...`);
    const simResult = await runROSEv5Simulation(caseData);
    log(`[ROSE] Simulation complete. Confidence ${simResult.confidence.toFixed(1)}%`);

    // STEP 2: Reflection Layer
    log(`[ROSE] Running reflection + contradiction scan...`);
    const reflection = await runROSEReflection(simResult);
    log(`[ROSE] Reflection pass complete (${reflection.flags.length} issues detected)`);

    // STEP 3: Persist to Supabase
    const { data: insert, error: insertErr } = await supabase
      .from('simulations')
      .insert({
        case_id,
        rose_version: '5.1',
        mode: 'adaptive_visual_reflective',
        confidence: simResult.confidence,
        data_quality: simResult.data_quality,
        reflection_flags: reflection.flags,
        outcome_summary: reflection.summary,
        narrative: simResult.narrative,
        created_at: new Date().toISOString(),
      })
      .select('*')
      .maybeSingle();

    if (insertErr) throw new Error(`Insert failed: ${insertErr.message}`);
    log(`[ROSE] Results saved to database`);

    // STEP 4: Push reflection summary to Figma (optional)
    if (FIGMA_API_KEY && FIGMA_FILE_KEY) {
      await pushReflectionToFigma(FIGMA_FILE_KEY, reflection.summary, FIGMA_API_KEY);
      log(`[ROSE] Reflection summary synced to Figma file: ${FIGMA_FILE_KEY}`);
    } else {
      log(`[ROSE] Figma integration skipped (missing key or file ID)`);
    }

    return new Response(JSON.stringify({
      success: true,
      result: { ...simResult, reflection },
      trace,
    }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

  } catch (err: any) {
    console.error('[ROSE_ERROR]', err.message);
    return new Response(JSON.stringify({ success: false, error: err.message, trace }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});

// -----------------------------------------------------------------------------
// Helper: Push Reflection to Figma as a comment
// -----------------------------------------------------------------------------
async function pushReflectionToFigma(fileKey: string, summary: string, token: string) {
  try {
    const res = await fetch(`https://api.figma.com/v1/files/${fileKey}/comments`, {
      method: 'POST',
      headers: {
        'X-Figma-Token': token,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        message: `🧠 ROSE Reflection Report\n\n${summary}`,
      }),
    });

    if (!res.ok) {
      const text = await res.text();
      console.error('[FIGMA_SYNC_ERROR]', text);
    } else {
      console.log('[FIGMA_SYNC] Reflection posted to Figma');
    }
  } catch (err) {
    console.error('[FIGMA_SYNC_EXCEPTION]', err.message);
  }
}
