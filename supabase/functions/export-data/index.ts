import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { createClient } from 'npm:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

interface ExportRequest {
  case_id: string;
  format: 'csv' | 'json';
  data_type: 'notes' | 'resources' | 'simulations' | 'all';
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

    const { case_id, format, data_type }: ExportRequest = await req.json();

    let data: any;

    if (data_type === 'all') {
      const { data: caseData } = await supabase
        .from('cases')
        .select('*, notes(*), resources(*), simulations(*)')
        .eq('id', case_id)
        .single();
      data = caseData;
    } else {
      const { data: tableData } = await supabase
        .from(data_type)
        .select('*')
        .eq('case_id', case_id);
      data = tableData;
    }

    if (!data) {
      throw new Error('No data found');
    }

    let content: string;
    let contentType: string;
    let filename: string;

    if (format === 'json') {
      content = JSON.stringify(data, null, 2);
      contentType = 'application/json';
      filename = `${data_type}-${case_id}.json`;
    } else {
      content = convertToCSV(data, data_type);
      contentType = 'text/csv';
      filename = `${data_type}-${case_id}.csv`;
    }

    return new Response(content, {
      headers: {
        ...corsHeaders,
        'Content-Type': contentType,
        'Content-Disposition': `attachment; filename="${filename}"`,
      },
    });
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

function convertToCSV(data: any, dataType: string): string {
  if (dataType === 'all') {
    return 'CSV export not available for combined data. Use JSON format.';
  }

  if (!Array.isArray(data) || data.length === 0) {
    return 'No data to export';
  }

  const headers = Object.keys(data[0]).filter(
    key => typeof data[0][key] !== 'object' || data[0][key] === null
  );

  let csv = headers.join(',') + '\n';

  data.forEach((row: any) => {
    const values = headers.map(header => {
      const value = row[header];
      if (value === null || value === undefined) return '';
      if (typeof value === 'string' && value.includes(',')) {
        return `"${value}"`;
      }
      return value;
    });
    csv += values.join(',') + '\n';
  });

  return csv;
}
