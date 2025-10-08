import { supabase } from '../supabase';

const baseUrl = import.meta.env.VITE_SUPABASE_URL;

async function getAuthHeaders() {
  const { data: { session } } = await supabase.auth.getSession();
  return {
    'Authorization': `Bearer ${session?.access_token || ''}`,
    'Content-Type': 'application/json',
  };
}

export async function scanData(caseId: string, queryOrSource: string, type: 'rss' | 'api' | 'url' | 'search' = 'search') {
  const body = type === 'search'
    ? { case_id: caseId, query: queryOrSource, type: 'search' }
    : { case_id: caseId, source: queryOrSource, type };

  const headers = await getAuthHeaders();
  const response = await fetch(`${baseUrl}/functions/v1/scan-data`, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Scan failed');
  }

  return response.json();
}

export async function fetchAPI(caseId: string, endpoint: string, method = 'GET') {
  const headers = await getAuthHeaders();
  const response = await fetch(`${baseUrl}/functions/v1/fetch-api`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ case_id: caseId, endpoint, method }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'API fetch failed');
  }

  return response.json();
}

export async function ingestFile(caseId: string, filename: string, content: string, fileType: 'csv' | 'json') {
  const headers = await getAuthHeaders();
  const response = await fetch(`${baseUrl}/functions/v1/ingest-file`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ case_id: caseId, filename, content, file_type: fileType }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'File ingest failed');
  }

  return response.json();
}

export async function analyzeCase(caseId: string) {
  const headers = await getAuthHeaders();
  const response = await fetch(`${baseUrl}/functions/v1/analyze-case`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ case_id: caseId }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Analysis failed');
  }

  return response.json();
}

export async function generateReport(caseId: string, format: 'markdown' | 'json' = 'markdown') {
  const headers = await getAuthHeaders();
  const response = await fetch(`${baseUrl}/functions/v1/generate-report`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ case_id: caseId, format }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Report generation failed');
  }

  return response;
}

export async function exportData(caseId: string, format: 'csv' | 'json', dataType: 'notes' | 'resources' | 'simulations' | 'all') {
  const headers = await getAuthHeaders();
  const response = await fetch(`${baseUrl}/functions/v1/export-data`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ case_id: caseId, format, data_type: dataType }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Export failed');
  }

  return response;
}

export async function summarizeResults(caseId: string, limit: number = 10) {
  const headers = await getAuthHeaders();
  const response = await fetch(`${baseUrl}/functions/v1/summarize-results`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ case_id: caseId, limit }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Summarization failed');
  }

  return response.json();
}
