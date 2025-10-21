// supabase/functions/scan-case/index.ts

import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const BLOCKED_TERMS = [
  'facebook', 'linkedin', 'email', 'private', 'user', 'profile',
  'password', 'credential', 'auth', 'login', 'account'
];

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      throw new Error('Missing authorization header');
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
      { global: { headers: { Authorization: authHeader } } }
    );

    const { case_id, query, source, type, max_sources = 10 } = await req.json();

    if (!case_id) {
      throw new Error('case_id is required');
    }

    // Pre-check: we'll mark data readiness
    const { data: caseData } = await supabase
      .from('cases')
      .select('title, description, tags, date_of_disappearance, last_known_location')
      .eq('id', case_id)
      .maybeSingle();

    const { data: existingNotes } = await supabase
      .from('notes')
      .select('content, tags')
      .eq('case_id', case_id)
      .limit(50);

    // Calculate readiness metrics
    const authoritativeCount = (await supabase
      .from('resources')
      .select('id')
      .eq('case_id', case_id)
      .contains('tags', ['authoritative']))?.data?.length || 0;

    const readiness = {
      notesCount: existingNotes?.length || 0,
      authoritativeSources: authoritativeCount,
    };

    // If asking search mode
    if (type === 'search') {
      if (!query) {
        throw new Error('Query is required for search type');
      }

      const keywords = extractKeywords(caseData, existingNotes || []);

      const searchResults = await performLiveSearch(query, keywords, max_sources);

      let correlations: string[] = [];
      let anomalies: string[] = [];
      let newLeads: string[] = [];

      for (const result of searchResults) {
        const tags = ['auto-ingested', result.source.replace(/https?:\/\/(www\.)?/, '').split('/')[0]];

        const quality = assessSourceQuality(result);
        if (quality >= 70) {
          tags.push('high-quality');
        }
        // authoritative boost
        if (result.source.includes('namus.nij.ojp.gov') ||
            result.source.includes('charleyproject.org') ||
            result.source.endsWith('.gov') ||
            result.source.endsWith('.edu')) {
          tags.push('authoritative');
        }

        const correlation = correlateWithNotes(result, existingNotes || []);
        if (correlation.matches > 0) {
          tags.push('correlated');
          correlations.push(`${result.source}: ${correlation.matches} matches with existing notes`);
        }

        await supabase.from('resources').insert({
          case_id,
          type: 'api',
          source: result.source,
          title: result.snippet,
          content: result.data,
          tags,
          metadata: {
            scanned_at: new Date().toISOString(),
            status: 'success',
            query: query,
            quality_score: quality,
            correlation: correlation,
          },
        });
      }

      anomalies = detectAnomalies(searchResults, existingNotes || []);
      newLeads = suggestLeads(searchResults, keywords);

      let analysisContent = `Autonomous data retrieval complete:\n\n`;
      analysisContent += `Sources: ${searchResults.length}\n`;
      analysisContent += `Total records: ${searchResults.reduce((sum, r) => sum + (r.count || 0), 0).toLocaleString()}\n\n`;

      if (correlations.length > 0) {
        analysisContent += `Correlations found:\n${correlations.slice(0, 5).map(c => `- ${c}`).join('\n')}\n\n`;
      }

      if (anomalies.length > 0) {
        analysisContent += `Anomalies detected:\n${anomalies.slice(0, 3).map(a => `- ${a}`).join('\n')}\n\n`;
      }

      if (newLeads.length > 0) {
        analysisContent += `New leads suggested:\n${newLeads.slice(0, 5).map(l => `- ${l}`).join('\n')}`;
      }

      await supabase.from('notes').insert({
        case_id,
        content: analysisContent,
        type: 'insight',
        tags: ['auto-analysis', 'get-data'],
      });

      return new Response(
        JSON.stringify({
          success: true,
          results: searchResults,
          total: searchResults.length,
          correlations,
          anomalies,
          new_leads: newLeads,
          readiness,
        }),
        {
          headers: {
            ...corsHeaders,
            'Content-Type': 'application/json',
          },
        }
      );
    }

    // Manual scan mode
    if (!source) {
      throw new Error('Source URL is required');
    }

    for (const term of BLOCKED_TERMS) {
      if (source.toLowerCase().includes(term)) {
        throw new Error(`Blocked term in URL: ${term}. Only public data sources allowed.`);
      }
    }

    let content: any = {};
    let title = 'Scanned Data';

    if (type === 'rss') {
      const rssData = await fetchRSS(source);
      content = rssData;
      title = rssData.title || 'RSS Feed';
    } else if (type === 'api') {
      const apiData = await fetchAPI(source);
      content = apiData;
      title = `API: ${new URL(source).hostname}`;
    } else if (type === 'url') {
      const urlData = await fetchURL(source);
      content = urlData;
      title = urlData.title || new URL(source).hostname;
    }

    const quality = assessSourceQuality({ source, data: content });
    const tags = [type, 'manual-scan'];
    if (quality >= 70) tags.push('high-quality');
    if (source.includes('namus.nij.ojp.gov') || source.includes('charleyproject.org')) tags.push('authoritative');

    const { data: resource, error: insertError } = await supabase
      .from('resources')
      .insert({
        case_id,
        type,
        source,
        title,
        content,
        tags,
        metadata: {
          scanned_at: new Date().toISOString(),
          status: 'success',
          quality_score: quality,
        },
      })
      .select()
      .single();

    if (insertError) {
      throw insertError;
    }

    const { error: noteError } = await supabase.from('notes').insert({
      case_id,
      content: `Retrieved ${type} source: ${source}`,
      type: 'observation',
      tags: ['scan', type],
    });

    if (noteError) {
      console.error('Note insertion failed:', noteError);
    }

    return new Response(
      JSON.stringify({ success: true, resource, readiness }),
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
    keywords.push(...caseData.tags.map((t:string) => t.toLowerCase()));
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

  return [...new Set(keywords)].slice(0, 15);
}

function assessSourceQuality(result: any): number {
  let score = 50;

  if (result.count > 100) score += 20;
  else if (result.count > 10) score += 10;

  if (result.source.includes('.gov')) score += 15;
  if (result.source.includes('.edu')) score += 10;
  if (result.source.includes('wikipedia')) score += 10;
  if (result.source.includes('arxiv')) score += 15;
  if (result.source.includes('github')) score += 5;

  if (result.source.includes('namus.nij.ojp.gov') || result.source.includes('charleyproject.org')) {
    score += 25;
  }

  if (result.data && typeof result.data === 'object') {
    const dataSize = JSON.stringify(result.data).length;
    if (dataSize > 500) score += 10;
  }

  return Math.min(score, 100);
}

function correlateWithNotes(result: any, notes: any[]): { matches: number; keywords: string[] } {
  const resultText = JSON.stringify(result.data).toLowerCase();
  const matches: string[] = [];

  notes.forEach(note => {
    const noteWords = note.content.toLowerCase().match(/\b\w{4,}\b/g) || [];
    noteWords.forEach((word: string) => {
      if (resultText.includes(word) && !matches.includes(word)) {
        matches.push(word);
      }
    });
  });

  return {
    matches: matches.length,
    keywords: matches.slice(0, 10),
  };
}

function detectAnomalies(results: any[], notes: any[]): string[] {
  const anomalies: string[] = [];

  const timestamps = results
    .flatMap(r => {
      if (r.data?.articles) return r.data.articles.map((a: any) => a.publishedAt);
      if (r.data?.repos) return r.data.repos.map((repo: any) => repo.created_at);
      return [];
    })
    .filter(Boolean);

  if (timestamps.length > 3) {
    const dates = timestamps.map((t: string) => new Date(t).getTime()).filter((n: number) => !isNaN(n));
    if (dates.length > 0) {
      const avg = dates.reduce((a, b) => a + b, 0) / dates.length;
      const outliers = dates.filter((d) => Math.abs(d - avg) > 365 * 24 * 60 * 60 * 1000);
      if (outliers.length > 0) {
        anomalies.push(`Timeline gap detected: ${outliers.length} events significantly out of sequence`);
      }
    }
  }

  const sourceHosts = results.map(r => new URL(r.source).hostname);
  const uniqueHosts = Array.from(new Set(sourceHosts));
  if (results.length > 5 && uniqueHosts.length < 3) {
    anomalies.push('Low source diversity detected - consider expanding search scope');
  }

  return anomalies;
}

function suggestLeads(results: any[], keywords: string[]): string[] {
  const leads: string[] = [];

  const names = results.flatMap(r => {
    if (r.data?.articles) return r.data.articles.map((a: any) => a.source?.name).filter(Boolean);
    if (r.data?.papers) return r.data.papers.flatMap((p: any) => p.authors?.split(',') || []);
    if (r.data?.repos) return r.data.repos.map((repo: any) => repo.name).filter(Boolean);
    return [];
  });

  const nameCounts: Record<string, number> = {};
  names.forEach((name: string) => {
    nameCounts[name] = (nameCounts[name] || 0) + 1;
  });

  Object.entries(nameCounts)
    .filter(([, count]) => count > 1)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 3)
    .forEach(([name]) => {
      leads.push(`Recurring entity: ${name} (appears ${nameCounts[name]} times)`);
    });

  results.forEach(r => {
    if (r.data?.titles && Array.isArray(r.data.titles)) {
      r.data.titles.slice(0, 2).forEach((title: string) => {
        const hasKeyword = keywords.some(k => title.toLowerCase().includes(k));
        if (hasKeyword && leads.length < 5) {
          leads.push(`High relevance: "${title}" from ${r.source}`);
        }
      });
    }
  });

  return leads;
}

// … performLiveSearch(), fetchRSS(), fetchAPI(), fetchURL() remain unchanged
// (keep your existing functions for search & scan).

