import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { createClient } from 'npm:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

const BLOCKED_TERMS = ['facebook', 'linkedin', 'email', 'private', 'user', 'profile', 'password', 'credential'];

interface ScanRequest {
  case_id: string;
  source?: string;
  type: 'rss' | 'api' | 'url' | 'search';
  query?: string;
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

    const { case_id, source, type, query }: ScanRequest = await req.json();

    if (type === 'search') {
      if (!query) {
        throw new Error('Search query is required');
      }

      const lowerQuery = query.toLowerCase();
      for (const term of BLOCKED_TERMS) {
        if (lowerQuery.includes(term)) {
          throw new Error(`Blocked term detected: ${term}. Only public data sources allowed.`);
        }
      }

      const searchResults = await performLiveSearch(query);

      for (const result of searchResults) {
        await supabase.from('resources').insert({
          case_id,
          type: 'api',
          source: result.source,
          title: `Search: ${query}`,
          content: result,
          metadata: {
            scanned_at: new Date().toISOString(),
            status: 'success',
            query: query,
          },
        });
      }

      const totalRecords = searchResults.reduce((sum, r) => sum + (r.count || 0), 0);
      await supabase.from('notes').insert({
        case_id,
        content: `Search complete — ${searchResults.length} sources scanned, ${totalRecords.toLocaleString()} records found.`,
        type: 'observation',
        tags: ['search', 'auto'],
      });

      return new Response(
        JSON.stringify({ success: true, results: searchResults, total: searchResults.length }),
        {
          headers: {
            ...corsHeaders,
            'Content-Type': 'application/json',
          },
        }
      );
    }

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

    const { data: resource, error: insertError } = await supabase
      .from('resources')
      .insert({
        case_id,
        type,
        source,
        title,
        content,
        metadata: {
          scanned_at: new Date().toISOString(),
          status: 'success',
        },
      })
      .select()
      .single();

    if (insertError) {
      throw insertError;
    }

    const { error: noteError } = await supabase.from('notes').insert({
      case_id,
      content: `Scanned ${type} source: ${source}`,
      type: 'observation',
      tags: ['scan', type],
    });

    if (noteError) {
      console.error('Note insertion failed:', noteError);
    }

    return new Response(
      JSON.stringify({ success: true, resource }),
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

async function performLiveSearch(query: string): Promise<any[]> {
  const results = [];

  try {
    const ddgData = await fetch(`https://api.duckduckgo.com/?q=${encodeURIComponent(query)}&format=json`);
    const ddgJson = await ddgData.json();
    const relatedCount = ddgJson.RelatedTopics?.length || 0;
    results.push({
      source: 'https://api.duckduckgo.com',
      count: relatedCount,
      snippet: ddgJson.AbstractText || 'DuckDuckGo Instant Answer results',
      data: { abstract: ddgJson.AbstractText, topics: ddgJson.RelatedTopics?.slice(0, 5) },
    });
  } catch (error) {
    console.error('DuckDuckGo search failed:', error);
  }

  try {
    const publicApisData = await fetch(`https://api.publicapis.org/entries?title=${encodeURIComponent(query)}`);
    const publicApisJson = await publicApisData.json();
    const apiCount = publicApisJson.count || 0;
    results.push({
      source: 'https://api.publicapis.org',
      count: apiCount,
      snippet: `Found ${apiCount} public APIs matching query`,
      data: { entries: publicApisJson.entries?.slice(0, 5) },
    });
  } catch (error) {
    console.error('PublicAPIs search failed:', error);
  }

  try {
    const dataGovData = await fetch('https://catalog.data.gov/api/3/action/package_search?q=' + encodeURIComponent(query) + '&rows=5');
    const dataGovJson = await dataGovData.json();
    const datasetCount = dataGovJson.result?.count || 0;
    results.push({
      source: 'https://catalog.data.gov',
      count: datasetCount,
      snippet: `Found ${datasetCount} datasets on Data.gov`,
      data: { results: dataGovJson.result?.results },
    });
  } catch (error) {
    console.error('Data.gov search failed:', error);
  }

  try {
    const wikiData = await fetch(`https://en.wikipedia.org/w/api.php?action=opensearch&search=${encodeURIComponent(query)}&limit=5&format=json&origin=*`);
    const wikiJson = await wikiData.json();
    const wikiCount = wikiJson[1]?.length || 0;
    results.push({
      source: 'https://en.wikipedia.org',
      count: wikiCount,
      snippet: `Wikipedia: ${wikiCount} articles found`,
      data: { titles: wikiJson[1], descriptions: wikiJson[2], links: wikiJson[3] },
    });
  } catch (error) {
    console.error('Wikipedia search failed:', error);
  }

  try {
    const arxivData = await fetch(`https://export.arxiv.org/api/query?search_query=all:${encodeURIComponent(query)}&start=0&max_results=5`);
    const arxivText = await arxivData.text();
    const entryMatches = arxivText.match(/<entry>/g);
    const entryCount = entryMatches?.length || 0;
    const titleMatch = arxivText.match(/<title>(.+?)<\/title>/);
    results.push({
      source: 'https://arxiv.org',
      count: entryCount,
      snippet: `arXiv: ${entryCount} research papers found`,
      data: { title: titleMatch?.[1], entries: entryCount },
    });
  } catch (error) {
    console.error('arXiv search failed:', error);
  }

  try {
    const githubData = await fetch(`https://api.github.com/search/repositories?q=${encodeURIComponent(query)}&per_page=5`, {
      headers: { 'User-Agent': 'PRIMUS/4.2', 'Accept': 'application/vnd.github.v3+json' }
    });
    const githubJson = await githubData.json();
    const repoCount = githubJson.total_count || 0;
    results.push({
      source: 'https://github.com',
      count: repoCount,
      snippet: `GitHub: ${repoCount} repositories found`,
      data: { repos: githubJson.items?.slice(0, 5).map((r: any) => ({ name: r.full_name, stars: r.stargazers_count, url: r.html_url })) },
    });
  } catch (error) {
    console.error('GitHub search failed:', error);
  }

  return results;
}

async function fetchRSS(url: string): Promise<any> {
  try {
    const response = await fetch(url);
    const text = await response.text();

    const titleMatch = text.match(/<title>(.+?)<\/title>/);
    const itemMatches = text.matchAll(/<item>([\s\S]*?)<\/item>/g);

    const items = [];
    for (const match of itemMatches) {
      const itemText = match[1];
      const itemTitle = itemText.match(/<title>(.+?)<\/title>/)?.[1];
      const itemLink = itemText.match(/<link>(.+?)<\/link>/)?.[1];
      items.push({ title: itemTitle, link: itemLink });
    }

    return {
      title: titleMatch?.[1] || 'RSS Feed',
      items: items.slice(0, 10),
      total: items.length,
    };
  } catch (error) {
    return { error: error.message, items: [] };
  }
}

async function fetchAPI(url: string): Promise<any> {
  try {
    const response = await fetch(url, {
      headers: {
        'Accept': 'application/json',
        'User-Agent': 'PRIMUS/4.2',
      },
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const data = await response.json();
    return { data, status: response.status };
  } catch (error) {
    return { error: error.message };
  }
}

async function fetchURL(url: string): Promise<any> {
  try {
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'PRIMUS/4.2',
      },
    });

    const text = await response.text();
    const titleMatch = text.match(/<title>(.+?)<\/title>/);
    const metaDesc = text.match(/<meta name="description" content="(.+?)"/);

    return {
      title: titleMatch?.[1] || 'Webpage',
      description: metaDesc?.[1] || '',
      status: response.status,
      contentLength: text.length,
    };
  } catch (error) {
    return { error: error.message };
  }
}
