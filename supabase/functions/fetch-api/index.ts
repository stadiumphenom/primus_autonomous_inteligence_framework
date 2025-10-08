import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { createClient } from 'npm:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

const BLOCKED_TERMS = ['facebook', 'linkedin', 'email', 'private', 'user', 'profile', 'password', 'credential'];

interface FetchRequest {
  case_id: string;
  endpoint: string;
  method?: 'GET' | 'POST';
  headers?: Record<string, string>;
  body?: any;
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

    const {
      case_id,
      endpoint,
      method = 'GET',
      headers: customHeaders = {},
      body,
    }: FetchRequest = await req.json();

    if (!endpoint.startsWith('https://')) {
      throw new Error('Only HTTPS endpoints are allowed');
    }

    const lowerEndpoint = endpoint.toLowerCase();
    for (const term of BLOCKED_TERMS) {
      if (lowerEndpoint.includes(term)) {
        throw new Error(`Blocked term in URL: ${term}. Only public APIs allowed.`);
      }
    }

    const fetchOptions: RequestInit = {
      method,
      headers: {
        'Accept': 'application/json',
        'User-Agent': 'PRIMUS/4.2',
        ...customHeaders,
      },
    };

    if (body && method === 'POST') {
      fetchOptions.body = JSON.stringify(body);
      fetchOptions.headers = {
        ...fetchOptions.headers,
        'Content-Type': 'application/json',
      };
    }

    const startTime = performance.now();
    const response = await fetch(endpoint, fetchOptions);
    const duration = Math.round(performance.now() - startTime);

    let data: any;
    const contentType = response.headers.get('content-type');

    if (contentType?.includes('application/json')) {
      data = await response.json();
    } else {
      data = await response.text();
    }

    const { data: resource, error: insertError } = await supabase
      .from('resources')
      .insert({
        case_id,
        type: 'api',
        source: endpoint,
        title: `API: ${new URL(endpoint).hostname}`,
        content: { data },
        metadata: {
          method,
          status: response.status,
          duration_ms: duration,
          fetched_at: new Date().toISOString(),
        },
      })
      .select()
      .single();

    if (insertError) {
      throw insertError;
    }

    await supabase.from('notes').insert({
      case_id,
      content: `Fetched endpoint successfully: ${endpoint} (${response.status}, ${duration}ms)`,
      type: 'observation',
      tags: ['fetch', 'api'],
    });

    return new Response(
      JSON.stringify({
        success: true,
        resource,
        response: {
          status: response.status,
          data,
          duration_ms: duration,
        },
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
