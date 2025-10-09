import { supabase } from '../supabase';

interface VerificationResult {
  module: string;
  status: 'pass' | 'fail';
  message: string;
  timestamp: string;
}

export async function runSystemVerification(): Promise<VerificationResult[]> {
  const results: VerificationResult[] = [];
  const baseUrl = import.meta.env.VITE_SUPABASE_URL;
  const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

  const headers = {
    'Authorization': `Bearer ${anonKey}`,
    'Content-Type': 'application/json',
  };

  const edgeFunctions = [
    { name: 'rose-simulate', endpoint: 'rose-simulate' },
    { name: 'scan-data', endpoint: 'scan-data' },
    { name: 'fetch-api', endpoint: 'fetch-api' },
    { name: 'ingest-file', endpoint: 'ingest-file' },
    { name: 'analyze-case', endpoint: 'analyze-case' },
    { name: 'generate-report', endpoint: 'generate-report' },
    { name: 'export-data', endpoint: 'export-data' },
  ];

  for (const func of edgeFunctions) {
    try {
      const response = await fetch(`${baseUrl}/functions/v1/${func.endpoint}`, {
        method: 'OPTIONS',
        headers,
      });

      if (response.ok) {
        results.push({
          module: func.name,
          status: 'pass',
          message: 'Edge function CORS enabled',
          timestamp: new Date().toISOString(),
        });
      } else {
        results.push({
          module: func.name,
          status: 'fail',
          message: `CORS check failed: HTTP ${response.status}`,
          timestamp: new Date().toISOString(),
        });
      }
    } catch (error: any) {
      results.push({
        module: func.name,
        status: 'fail',
        message: `Connection error: ${error.message}`,
        timestamp: new Date().toISOString(),
      });
    }
  }

  const tables = ['cases', 'notes', 'resources', 'simulations', 'persons'];
  for (const table of tables) {
    try {
      const { error } = await supabase.from(table).select('id').limit(1);

      results.push({
        module: `database:${table}`,
        status: error ? 'fail' : 'pass',
        message: error ? error.message : 'Table accessible with RLS',
        timestamp: new Date().toISOString(),
      });
    } catch (error: any) {
      results.push({
        module: `database:${table}`,
        status: 'fail',
        message: error.message,
        timestamp: new Date().toISOString(),
      });
    }
  }

  return results;
}

export async function createSystemLogCase(): Promise<string | null> {
  const { data: session } = await supabase.auth.getSession();
  if (!session.session?.user) return null;

  const { data: existingCase } = await supabase
    .from('cases')
    .select('id')
    .eq('title', 'Primus System Log')
    .eq('user_id', session.session.user.id)
    .maybeSingle();

  if (existingCase) {
    return existingCase.id;
  }

  const { data: newCase, error } = await supabase
    .from('cases')
    .insert({
      title: 'Primus System Log',
      description: 'Automated system verification and operational logs',
      status: 'active',
      user_id: session.session.user.id,
    })
    .select()
    .single();

  if (error || !newCase) {
    console.error('Failed to create system log case:', error);
    return null;
  }

  return newCase.id;
}

export async function logVerificationResults(results: VerificationResult[]): Promise<void> {
  const caseId = await createSystemLogCase();
  if (!caseId) {
    console.error('Cannot log results: no system case');
    return;
  }

  const passCount = results.filter(r => r.status === 'pass').length;
  const failCount = results.filter(r => r.status === 'fail').length;

  const summary = `
PRIMUS System Verification Report
Generated: ${new Date().toLocaleString()}

Summary:
- Total Checks: ${results.length}
- Passed: ${passCount}
- Failed: ${failCount}
- Success Rate: ${Math.round((passCount / results.length) * 100)}%

Modules:
${results.map(r => `${r.status === 'pass' ? '✓' : '✗'} ${r.module}: ${r.message}`).join('\\n')}

System Status: ${failCount === 0 ? 'OPERATIONAL' : 'DEGRADED'}
`.trim();

  await supabase.from('notes').insert({
    case_id: caseId,
    content: summary,
    type: 'observation',
    tags: ['system', 'verification', 'auto-generated'],
    metadata: { results, timestamp: new Date().toISOString() },
  });
}
