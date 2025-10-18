/**
 * ROSE v5.1 Edge Function
 * Adaptive + Visual + Reflective Simulation Core
 * ------------------------------------------------
 * This edge function orchestrates the complete PRIMUS→ROSE pipeline:
 *  1. Fetch case + relational data from Supabase
 *  2. Run adaptive visual simulation (rose_v5_simulate.ts)
 *  3. Perform logical reflection (rose_reflection.ts)
 *  4. Persist results & return JSON report
 */

import 'jsr:@supabase/functions-js/edge-runtime.d.ts'
import { createClient } from 'npm:@supabase/supabase-js@2'
import { runROSEv5Simulation } from './rose/rose_v5_simulate.ts'
import { runROSEReflection } from './rose/rose_reflection.ts'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Input, Apikey',
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders })
  }

  const trace: string[] = []
  const log = (msg: string) => { console.log(msg); trace.push(msg) }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
    if (!supabaseUrl || !supabaseServiceKey) throw new Error('Missing Supabase configuration')

    const supabase = createClient(supabaseUrl, supabaseServiceKey)
    const body = await req.json()
    const { case_id } = body
    if (!case_id) throw new Error('case_id is required')

    log(`[ROSE] Loading case ${case_id}`)
    const { data: caseData, error } = await supabase
      .from('cases')
      .select('*, notes(*), resources(*), people(*), locations(*), evidence(*), relationships(*), timeline_events(*), communications(*), financial_records(*)')
      .eq('id', case_id)
      .maybeSingle()

    if (error || !caseData) throw new Error(`Case not found: ${case_id}`)

    // ---- STEP 1: Adaptive Simulation ----
    log(`[ROSE] Running adaptive visual simulation...`)
    const simResult = await runROSEv5Simulation(caseData)
    log(`[ROSE] Simulation complete. Confidence ${simResult.confidence.toFixed(1)}%`)

    // ---- STEP 2: Reflection Layer ----
    log(`[ROSE] Running reflection + contradiction scan...`)
    const reflection = await runROSEReflection(simResult)
    log(`[ROSE] Reflection pass complete (${reflection.flags.length} issues detected)`)

    // ---- STEP 3: Persist ----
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
      .maybeSingle()

    if (insertErr) throw new Error(`Insert failed: ${insertErr.message}`)
    log(`[ROSE] Results saved to database`)

    return new Response(JSON.stringify({
      success: true,
      result: { ...simResult, reflection },
      trace,
    }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } })

  } catch (err: any) {
    console.error('[ROSE_ERROR]', err.message)
    return new Response(JSON.stringify({ success: false, error: err.message, trace }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})
