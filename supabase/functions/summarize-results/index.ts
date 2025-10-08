import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { createClient } from 'npm:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

interface SummarizeRequest {
  case_id: string;
  limit?: number;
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

    const { case_id, limit = 10 }: SummarizeRequest = await req.json();

    const { data: resources, error: fetchError } = await supabase
      .from('resources')
      .select('*')
      .eq('case_id', case_id)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (fetchError) {
      throw fetchError;
    }

    if (!resources || resources.length === 0) {
      throw new Error('No resources found to summarize');
    }

    const summary = generateSummary(resources);

    const { error: insertError } = await supabase.from('notes').insert({
      case_id,
      content: summary,
      type: 'insight',
      tags: ['auto-summary', 'analysis'],
      metadata: {
        generated_at: new Date().toISOString(),
        resource_count: resources.length,
      },
    });

    if (insertError) {
      throw insertError;
    }

    return new Response(
      JSON.stringify({
        success: true,
        summary,
        resource_count: resources.length,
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

function generateSummary(resources: any[]): string {
  const termFrequency: Map<string, number> = new Map();
  const sources: string[] = [];
  const types: Map<string, number> = new Map();

  for (const resource of resources) {
    sources.push(resource.source);

    const type = resource.type;
    types.set(type, (types.get(type) || 0) + 1);

    const content = JSON.stringify(resource.content).toLowerCase();
    const words = content.match(/\b[a-z]{4,}\b/g) || [];

    const stopWords = new Set([
      'this', 'that', 'with', 'from', 'have', 'been', 'will', 'would',
      'could', 'should', 'their', 'there', 'which', 'what', 'when',
      'where', 'about', 'other', 'into', 'over', 'after', 'before',
      'data', 'http', 'https', 'www', 'com', 'org', 'net'
    ]);

    for (const word of words) {
      if (!stopWords.has(word) && word.length > 3) {
        termFrequency.set(word, (termFrequency.get(word) || 0) + 1);
      }
    }
  }

  const topTerms = Array.from(termFrequency.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([term, count]) => `${term} (${count})`)
    .join(', ');

  const typeBreakdown = Array.from(types.entries())
    .map(([type, count]) => `${count} ${type}`)
    .join(', ');

  const uniqueSources = new Set(sources).size;

  let summary = `## Auto-Generated Summary\n\n`;
  summary += `**Resources Analyzed:** ${resources.length} items from ${uniqueSources} sources\n\n`;
  summary += `**Resource Types:** ${typeBreakdown}\n\n`;
  summary += `**Top Terms:** ${topTerms}\n\n`;

  const themes: string[] = [];
  const allText = Array.from(termFrequency.keys()).join(' ');

  if (allText.includes('climate') || allText.includes('weather') || allText.includes('temperature')) {
    themes.push('climate/weather patterns');
  }
  if (allText.includes('emergency') || allText.includes('response') || allText.includes('disaster')) {
    themes.push('emergency response');
  }
  if (allText.includes('health') || allText.includes('medical') || allText.includes('disease')) {
    themes.push('health/medical data');
  }
  if (allText.includes('economic') || allText.includes('finance') || allText.includes('market')) {
    themes.push('economic/financial trends');
  }
  if (allText.includes('education') || allText.includes('school') || allText.includes('student')) {
    themes.push('education systems');
  }

  if (themes.length > 0) {
    summary += `**Common Themes:** ${themes.join(', ')}\n\n`;
  }

  summary += `*Generated on ${new Date().toISOString()}*`;

  return summary;
}
