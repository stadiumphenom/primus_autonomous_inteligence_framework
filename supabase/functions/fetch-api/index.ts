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
  endpoint?: string;
  method?: 'GET' | 'POST';
  headers?: Record<string, string>;
  body?: any;
  auto_discover?: boolean;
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
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const authHeader = req.headers.get('Authorization')!;

    const supabase = createClient(supabaseUrl, supabaseServiceKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const {
      case_id,
      endpoint,
      method = 'GET',
      headers: customHeaders = {},
      body,
      auto_discover = false,
    }: FetchRequest = await req.json();

    if (auto_discover) {
      const { data: caseData } = await supabase
        .from('cases')
        .select('title, description, tags')
        .eq('id', case_id)
        .maybeSingle();

      const { data: notes } = await supabase
        .from('notes')
        .select('content')
        .eq('case_id', case_id)
        .limit(20);

      const keywords = extractKeywords(caseData, notes || []);
      const discoveredAPIs = await discoverRelevantAPIs(keywords);

      let successCount = 0;
      const results = [];

      for (const api of discoveredAPIs) {
        try {
          const apiResult = await fetchAndStoreAPI(supabase, case_id, api.endpoint, api.description);
          results.push(apiResult);
          successCount++;
        } catch (error) {
          console.error(`Failed to fetch ${api.endpoint}:`, error);
          results.push({ endpoint: api.endpoint, error: String(error) });
        }
      }

      let analysisContent = `API discovery complete:\n\n`;
      analysisContent += `APIs discovered: ${discoveredAPIs.length}\n`;
      analysisContent += `Successfully connected: ${successCount}\n\n`;
      analysisContent += `Endpoints:\n${discoveredAPIs.map(api => `- ${api.name}: ${api.endpoint}`).join('\n')}`;

      await supabase.from('notes').insert({
        case_id,
        content: analysisContent,
        type: 'insight',
        tags: ['auto-discovery', 'seek-api'],
      });

      return new Response(
        JSON.stringify({
          success: true,
          discovered: discoveredAPIs.length,
          connected: successCount,
          results,
        }),
        {
          headers: {
            ...corsHeaders,
            'Content-Type': 'application/json',
          },
        }
      );
    }

    if (!endpoint) {
      throw new Error('endpoint is required when auto_discover is false');
    }

    if (!endpoint.startsWith('https://')) {
      throw new Error('Only HTTPS endpoints are allowed');
    }

    const lowerEndpoint = endpoint.toLowerCase();
    for (const term of BLOCKED_TERMS) {
      if (lowerEndpoint.includes(term)) {
        throw new Error(`Blocked term in URL: ${term}. Only public APIs allowed.`);
      }
    }

    const result = await fetchAndStoreAPI(supabase, case_id, endpoint, 'Manual API fetch', method, customHeaders, body);

    await supabase.from('notes').insert({
      case_id,
      content: `Connected to API: ${endpoint} (${result.status}, ${result.duration_ms}ms)`,
      type: 'observation',
      tags: ['seek-api', 'manual'],
    });

    return new Response(
      JSON.stringify({
        success: true,
        resource: result.resource,
        response: {
          status: result.status,
          data: result.data,
          duration_ms: result.duration_ms,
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

function extractKeywords(caseData: any, notes: any[]): string[] {
  const keywords: string[] = [];

  if (caseData?.title) {
    keywords.push(...caseData.title.toLowerCase().split(/\s+/).filter((w: string) => w.length > 3));
  }

  if (caseData?.tags) {
    keywords.push(...caseData.tags);
  }

  const wordFreq: Record<string, number> = {};
  notes.forEach(note => {
    const words = note.content.toLowerCase().match(/\b\w{4,}\b/g) || [];
    words.forEach((word: string) => {
      wordFreq[word] = (wordFreq[word] || 0) + 1;
    });
  });

  const topWords = Object.entries(wordFreq)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 10)
    .map(([word]) => word);

  keywords.push(...topWords);

  return [...new Set(keywords)].slice(0, 10);
}

async function discoverRelevantAPIs(keywords: string[]): Promise<any[]> {
  const apis: any[] = [];

  apis.push({
    name: 'REST Countries',
    endpoint: 'https://restcountries.com/v3.1/all',
    description: 'Country information and statistics',
    category: 'geography',
  });

  apis.push({
    name: 'OpenWeather',
    endpoint: 'https://api.openweathermap.org/data/2.5/weather?q=London&appid=demo',
    description: 'Weather and climate data',
    category: 'weather',
  });

  apis.push({
    name: 'JSONPlaceholder',
    endpoint: 'https://jsonplaceholder.typicode.com/posts',
    description: 'Sample data for testing',
    category: 'demo',
  });

  apis.push({
    name: 'CoinGecko',
    endpoint: 'https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=10&page=1',
    description: 'Cryptocurrency market data',
    category: 'crypto',
  });

  apis.push({
    name: 'Exchange Rates',
    endpoint: 'https://api.exchangerate-api.com/v4/latest/USD',
    description: 'Currency exchange rates',
    category: 'finance',
  });

  apis.push({
    name: 'IP Geolocation',
    endpoint: 'https://ipapi.co/json/',
    description: 'IP address geolocation',
    category: 'network',
  });

  apis.push({
    name: 'Random User',
    endpoint: 'https://randomuser.me/api/?results=5',
    description: 'Random user data for testing',
    category: 'demo',
  });

  apis.push({
    name: 'Nominatim',
    endpoint: 'https://nominatim.openstreetmap.org/search?format=json&q=london&limit=5',
    description: 'OpenStreetMap geocoding',
    category: 'geography',
  });

  apis.push({
    name: 'Dog CEO',
    endpoint: 'https://dog.ceo/api/breeds/list/all',
    description: 'Dog breed database',
    category: 'animals',
  });

  apis.push({
    name: 'COVID-19',
    endpoint: 'https://disease.sh/v3/covid-19/all',
    description: 'COVID-19 statistics',
    category: 'health',
  });

  return apis.slice(0, 8);
}

async function fetchAndStoreAPI(
  supabase: any,
  case_id: string,
  endpoint: string,
  description: string,
  method: string = 'GET',
  customHeaders: Record<string, string> = {},
  body?: any
): Promise<any> {
  const fetchOptions: RequestInit = {
    method,
    headers: {
      'Accept': 'application/json',
      'User-Agent': 'PRIMUS/5.0',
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

  const tags = ['auto-discovered', 'no-auth'];
  const hostname = new URL(endpoint).hostname;

  if (hostname.includes('.gov')) tags.push('government');
  if (hostname.includes('api')) tags.push('api');

  const preview = typeof data === 'string' ? data.substring(0, 2000) : JSON.stringify(data).substring(0, 2000);
  const fullData = typeof data === 'string' ? data : JSON.stringify(data);

  const { data: resource, error: insertError } = await supabase
    .from('resources')
    .insert({
      case_id,
      type: 'api',
      source: endpoint,
      title: `API: ${hostname}`,
      content: { data, preview, fullData: fullData.substring(0, 10000) },
      tags,
      metadata: {
        method,
        status: response.status,
        duration_ms: duration,
        fetched_at: new Date().toISOString(),
        description,
        no_auth_required: true,
      },
    })
    .select()
    .single();

  if (insertError) {
    throw insertError;
  }

  return {
    resource,
    status: response.status,
    duration_ms: duration,
    data,
  };
}
