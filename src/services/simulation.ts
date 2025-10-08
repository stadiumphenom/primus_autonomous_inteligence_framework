const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/rose-simulate`;

export async function runSimulation(caseId: string, runCount: number = 10000) {
  const headers = {
    'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
    'Content-Type': 'application/json',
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
