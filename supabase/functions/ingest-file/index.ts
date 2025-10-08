import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { createClient } from 'npm:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

interface IngestRequest {
  case_id: string;
  filename: string;
  content: string;
  file_type: 'csv' | 'json';
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_ANON_KEY')!;
    const authHeader = req.headers.get('Authorization')!;

    const supabase = createClient(supabaseUrl, supabaseKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const { case_id, filename, content, file_type }: IngestRequest = await req.json();

    let parsedData: any;
    let rowCount = 0;

    if (file_type === 'json') {
      parsedData = JSON.parse(content);
      rowCount = Array.isArray(parsedData) ? parsedData.length : 1;
    } else if (file_type === 'csv') {
      const result = parseCSV(content);
      parsedData = result.data;
      rowCount = result.rowCount;
    } else {
      throw new Error('Unsupported file type');
    }

    const { data: resource, error: insertError } = await supabase
      .from('resources')
      .insert({
        case_id,
        type: 'dataset',
        source: filename,
        title: filename,
        content: { data: parsedData, rowCount },
        metadata: {
          file_type,
          ingested_at: new Date().toISOString(),
          row_count: rowCount,
        },
      })
      .select()
      .single();

    if (insertError) {
      throw insertError;
    }

    const { error: noteError } = await supabase.from('notes').insert({
      case_id,
      content: `Ingested ${file_type.toUpperCase()} file: ${filename} (${rowCount} rows)`,
      type: 'observation',
      tags: ['ingest', file_type],
    });

    if (noteError) {
      console.error('Note insertion failed:', noteError);
    }

    return new Response(
      JSON.stringify({
        success: true,
        resource,
        stats: { rowCount },
      }),
      {
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json',
        },
      }
    );
  } catch (error: any) {
    return new Response(
      JSON.stringify({ success: false, error: error.message }),
      {
        status: 400,
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json',
        },
      }
    );
  }
});

function parseCSV(csv: string): { data: any[]; rowCount: number } {
  const lines = csv.trim().split('\n');
  if (lines.length === 0) {
    return { data: [], rowCount: 0 };
  }

  const headers = lines[0].split(',').map(h => h.trim());
  const data: any[] = [];

  for (let i = 1; i < lines.length; i++) {
    const values = lines[i].split(',').map(v => v.trim());
    const row: any = {};
    
    headers.forEach((header, index) => {
      row[header] = values[index] || '';
    });
    
    data.push(row);
  }

  return { data, rowCount: data.length };
}
