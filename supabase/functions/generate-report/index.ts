import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { createClient } from 'npm:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

interface ReportRequest {
  case_id: string;
  format?: 'markdown' | 'json';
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

    const { case_id, format = 'markdown' }: ReportRequest = await req.json();

    const { data: caseData, error: caseError } = await supabase
      .from('cases')
      .select('*, notes(*), resources(*), simulations(*), persons(*)')
      .eq('id', case_id)
      .single();

    if (caseError || !caseData) {
      throw new Error('Case not found');
    }

    const report = format === 'markdown' 
      ? generateMarkdownReport(caseData)
      : generateJSONReport(caseData);

    const contentType = format === 'markdown' ? 'text/markdown' : 'application/json';
    const content = format === 'markdown' ? report : JSON.stringify(report, null, 2);

    return new Response(content, {
      headers: {
        ...corsHeaders,
        'Content-Type': contentType,
        'Content-Disposition': `attachment; filename="case-${case_id}-report.${format === 'markdown' ? 'md' : 'json'}"`,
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

function generateMarkdownReport(caseData: any): string {
  const { title, description, status, created_at, notes, resources, simulations, persons } = caseData;

  let md = `# PRIMUS Intelligence Report\n\n`;
  md += `## Case: ${title}\n\n`;
  md += `**Status:** ${status.toUpperCase()}  \n`;
  md += `**Created:** ${new Date(created_at).toLocaleString()}  \n`;
  md += `**Case ID:** ${caseData.id}\n\n`;

  if (description) {
    md += `### Description\n\n${description}\n\n`;
  }

  md += `---\n\n`;

  md += `## Executive Summary\n\n`;
  md += `- **Total Notes:** ${notes?.length || 0}\n`;
  md += `- **Total Resources:** ${resources?.length || 0}\n`;
  md += `- **Simulations Run:** ${simulations?.length || 0}\n`;
  md += `- **Entities Tracked:** ${persons?.length || 0}\n\n`;

  if (resources && resources.length > 0) {
    md += `## Resources (${resources.length})\n\n`;
    resources.forEach((resource: any, i: number) => {
      md += `### ${i + 1}. ${resource.title}\n\n`;
      md += `- **Type:** ${resource.type}\n`;
      md += `- **Source:** ${resource.source}\n`;
      md += `- **Added:** ${new Date(resource.created_at).toLocaleString()}\n\n`;
    });
  }

  if (notes && notes.length > 0) {
    md += `## Notes & Insights (${notes.length})\n\n`;
    
    const byType = notes.reduce((acc: any, note: any) => {
      if (!acc[note.type]) acc[note.type] = [];
      acc[note.type].push(note);
      return acc;
    }, {});

    Object.entries(byType).forEach(([type, typeNotes]: [string, any]) => {
      md += `### ${type.charAt(0).toUpperCase() + type.slice(1)}s (${typeNotes.length})\n\n`;
      typeNotes.forEach((note: any, i: number) => {
        md += `**${i + 1}.** ${note.content}  \n`;
        if (note.tags && note.tags.length > 0) {
          md += `*Tags: ${note.tags.join(', ')}*  \n`;
        }
        md += `*${new Date(note.created_at).toLocaleString()}*\n\n`;
      });
    });
  }

  if (simulations && simulations.length > 0) {
    md += `## ROSE Simulation Results\n\n`;
    simulations.forEach((sim: any, i: number) => {
      md += `### Simulation ${i + 1}\n\n`;
      md += `- **Iterations:** ${sim.run_count.toLocaleString()}\n`;
      md += `- **Duration:** ${sim.duration_ms}ms\n`;
      md += `- **Date:** ${new Date(sim.created_at).toLocaleString()}\n\n`;

      md += `#### Top Outcomes\n\n`;
      sim.outcomes.forEach((outcome: any) => {
        md += `**#${outcome.rank} - ${outcome.confidence}% Confidence**\n\n`;
        md += `${outcome.scenario}\n\n`;
        md += `*${outcome.reasoning}*\n\n`;
      });
    });
  }

  if (persons && persons.length > 0) {
    md += `## Entities\n\n`;
    persons.forEach((person: any, i: number) => {
      md += `### ${i + 1}. ${person.role}\n\n`;
      if (person.attributes && Object.keys(person.attributes).length > 0) {
        md += `\`\`\`json\n${JSON.stringify(person.attributes, null, 2)}\n\`\`\`\n\n`;
      }
    });
  }

  md += `---\n\n`;
  md += `*Report generated by PRIMUS Intelligence Framework*  \n`;
  md += `*${new Date().toLocaleString()}*\n`;

  return md;
}

function generateJSONReport(caseData: any) {
  return {
    report_metadata: {
      generated_at: new Date().toISOString(),
      generator: 'PRIMUS Intelligence Framework',
      version: '1.0',
    },
    case: {
      id: caseData.id,
      title: caseData.title,
      description: caseData.description,
      status: caseData.status,
      created_at: caseData.created_at,
      updated_at: caseData.updated_at,
    },
    summary: {
      total_notes: caseData.notes?.length || 0,
      total_resources: caseData.resources?.length || 0,
      total_simulations: caseData.simulations?.length || 0,
      total_persons: caseData.persons?.length || 0,
    },
    resources: caseData.resources || [],
    notes: caseData.notes || [],
    simulations: caseData.simulations || [],
    persons: caseData.persons || [],
  };
}
