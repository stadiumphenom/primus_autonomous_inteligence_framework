import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { createClient } from 'npm:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

interface AnalyzeRequest {
  case_id: string;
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

    console.log('[ANALYZE] Starting analysis...');

    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);
    const supabaseUser = createClient(supabaseUrl, supabaseServiceKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const { case_id }: AnalyzeRequest = await req.json();

    console.log('[ANALYZE] Validating user...');
    const { data: { user }, error: authError } = await supabaseUser.auth.getUser();
    if (authError || !user) {
      throw new Error('Unauthorized');
    }

    console.log(`[ANALYZE] Fetching case ${case_id}...`);
    const { data: caseData, error: caseError } = await supabaseAdmin
      .from('cases')
      .select('*, notes(*), resources(*)')
      .eq('id', case_id)
      .maybeSingle();

    if (caseError || !caseData) {
      console.error('[ANALYZE] Case fetch error:', caseError);
      throw new Error(`Case not found: ${case_id}`);
    }

    console.log('[ANALYZE] Performing analysis...');
    const analysis = performAnalysis(caseData);

    console.log('[ANALYZE] Inserting analysis note...');
    const { error: noteError } = await supabaseAdmin.from('notes').insert({
      case_id,
      content: generateAnalysisReport(analysis),
      type: 'insight',
      tags: ['analysis', 'auto-generated'],
      metadata: { analysis },
    });

    if (noteError) {
      console.error('[ANALYZE] Note insert error:', noteError);
      throw noteError;
    }

    console.log('[ANALYZE] Analysis complete');

    return new Response(
      JSON.stringify({ success: true, analysis }),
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

function performAnalysis(caseData: any) {
  const notes = caseData.notes || [];
  const resources = caseData.resources || [];

  const notesByType = notes.reduce((acc: any, note: any) => {
    acc[note.type] = (acc[note.type] || 0) + 1;
    return acc;
  }, {});

  const resourcesByType = resources.reduce((acc: any, resource: any) => {
    acc[resource.type] = (acc[resource.type] || 0) + 1;
    return acc;
  }, {});

  const allTags = notes.flatMap((n: any) => n.tags || []);
  const tagFrequency = allTags.reduce((acc: any, tag: string) => {
    acc[tag] = (acc[tag] || 0) + 1;
    return acc;
  }, {});

  const topTags = Object.entries(tagFrequency)
    .sort(([, a]: any, [, b]: any) => b - a)
    .slice(0, 5)
    .map(([tag, count]) => ({ tag, count }));

  const temporalPattern = analyzeTemporalPattern(notes, resources);
  const dataQuality = assessDataQuality(notes, resources);
  const correlations = findCorrelations(notes, resources);

  return {
    summary: {
      total_notes: notes.length,
      total_resources: resources.length,
      notes_by_type: notesByType,
      resources_by_type: resourcesByType,
    },
    tags: topTags,
    temporal: temporalPattern,
    quality: dataQuality,
    correlations,
    recommendations: generateRecommendations(notes, resources),
  };
}

function analyzeTemporalPattern(notes: any[], resources: any[]) {
  const allItems = [
    ...notes.map(n => ({ date: new Date(n.created_at), type: 'note' })),
    ...resources.map(r => ({ date: new Date(r.created_at), type: 'resource' })),
  ].sort((a, b) => a.date.getTime() - b.date.getTime());

  if (allItems.length === 0) {
    return { activity_trend: 'none', peak_period: null };
  }

  const firstDate = allItems[0].date;
  const lastDate = allItems[allItems.length - 1].date;
  const daysSpan = Math.ceil((lastDate.getTime() - firstDate.getTime()) / (1000 * 60 * 60 * 24));

  return {
    activity_trend: allItems.length > 10 ? 'high' : allItems.length > 5 ? 'moderate' : 'low',
    days_span: daysSpan,
    first_activity: firstDate.toISOString(),
    latest_activity: lastDate.toISOString(),
  };
}

function assessDataQuality(notes: any[], resources: any[]) {
  const totalData = notes.length + resources.length;
  
  let score = 0;
  if (totalData >= 10) score += 30;
  else if (totalData >= 5) score += 15;
  
  if (resources.length >= 3) score += 20;
  if (notes.length >= 5) score += 20;
  
  const hasInsights = notes.some((n: any) => n.type === 'insight');
  if (hasInsights) score += 15;
  
  const hasLeads = notes.some((n: any) => n.type === 'lead');
  if (hasLeads) score += 15;

  return {
    score: Math.min(score, 100),
    level: score >= 70 ? 'high' : score >= 40 ? 'medium' : 'low',
    sufficient_for_simulation: totalData >= 5,
  };
}

function findCorrelations(notes: any[], resources: any[]) {
  const correlations: string[] = [];

  if (notes.length > 0 && resources.length > 0) {
    correlations.push(`${resources.length} resources support ${notes.length} notes`);
  }

  const apiResources = resources.filter((r: any) => r.type === 'api').length;
  if (apiResources > 0) {
    correlations.push(`${apiResources} API sources provide structured data`);
  }

  const insightNotes = notes.filter((n: any) => n.type === 'insight').length;
  if (insightNotes > 2) {
    correlations.push(`${insightNotes} insights suggest converging patterns`);
  }

  return correlations;
}

function generateRecommendations(notes: any[], resources: any[]) {
  const recommendations: string[] = [];

  if (notes.length + resources.length < 5) {
    recommendations.push('Add more data sources to improve analysis quality');
  }

  if (resources.length === 0) {
    recommendations.push('Import external datasets or scan APIs for additional context');
  }

  if (notes.filter((n: any) => n.type === 'insight').length === 0) {
    recommendations.push('Document key insights to support simulation accuracy');
  }

  const totalData = notes.length + resources.length;
  if (totalData >= 5) {
    recommendations.push('Data sufficient for ROSE simulation - consider running analysis');
  }

  return recommendations;
}

function generateAnalysisReport(analysis: any): string {
  const { summary, quality, temporal, recommendations } = analysis;
  
  let report = `Analysis Complete:\n\n`;
  report += `Total Data Points: ${summary.total_notes + summary.total_resources}\n`;
  report += `Notes: ${summary.total_notes} | Resources: ${summary.total_resources}\n\n`;
  report += `Data Quality: ${quality.level.toUpperCase()} (${quality.score}/100)\n`;
  report += `Activity Trend: ${temporal.activity_trend}\n\n`;
  
  if (recommendations.length > 0) {
    report += `Recommendations:\n`;
    recommendations.forEach((rec: string, i: number) => {
      report += `${i + 1}. ${rec}\n`;
    });
  }
  
  return report;
}