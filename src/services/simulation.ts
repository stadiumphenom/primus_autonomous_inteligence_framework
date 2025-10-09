import { supabase } from '../supabase';

const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/rose-simulate`;

export async function runSimulation(caseId: string, runCount: number = 10000) {
  const { data: { session } } = await supabase.auth.getSession();

  if (!session) {
    throw new Error('Not authenticated');
  }

  const headers = {
    'Authorization': `Bearer ${session.access_token}`,
    'Content-Type': 'application/json',
    'apikey': import.meta.env.VITE_SUPABASE_ANON_KEY,
  };

  const response = await fetch(apiUrl, {
    method: 'POST',
    headers,
    body: JSON.stringify({ case_id: caseId, run_count: runCount }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Simulation failed');
  }

  return response.json();
}
