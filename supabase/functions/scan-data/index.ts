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

    if (type === 'search') {
      if (!query) {
        throw new Error('Query is required for search type');
      }

      const { data: caseData } = await supabase
        .from('cases')
        .select('title, description, tags')
        .eq('id', case_id)
        .maybeSingle();

      const { data: existingNotes } = await supabase
        .from('notes')
        .select('content, tags')
        .eq('case_id', case_id)
        .limit(50);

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
          new_leads: newLeads
        }),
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

    const quality = assessSourceQuality({ source, data: content });
    const tags = [type, 'manual-scan'];
    if (quality >= 70) tags.push('high-quality');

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
    keywords: matches.slice(0, 10)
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
      const avg = dates.reduce((a: number, b: number) => a + b, 0) / dates.length;
      const outliers = dates.filter((d: number) => Math.abs(d - avg) > 365 * 24 * 60 * 60 * 1000);
      if (outliers.length > 0) {
        anomalies.push(`Timeline gap detected: ${outliers.length} events significantly out of sequence`);
      }
    }
  }

  const sourceTypes = results.map(r => r.source.split('/')[2]);
  const uniqueSources = new Set(sourceTypes);
  if (results.length > 5 && uniqueSources.size < 3) {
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

async function performLiveSearch(query: string, keywords: string[], maxSources: number): Promise<any[]> {
  const results = [];
  const enrichedQuery = `${query} ${keywords.slice(0, 3).join(' ')}`;

  const sources = [
    async () => {
      const ddgData = await fetch(`https://api.duckduckgo.com/?q=${encodeURIComponent(enrichedQuery)}&format=json`);
      const ddgJson = await ddgData.json();
      const relatedCount = ddgJson.RelatedTopics?.length || 0;
      return {
        source: 'https://api.duckduckgo.com',
        count: relatedCount,
        snippet: ddgJson.AbstractText || 'DuckDuckGo Instant Answer results',
        data: { abstract: ddgJson.AbstractText, topics: ddgJson.RelatedTopics?.slice(0, 5) },
      };
    },
    async () => {
      const wikiData = await fetch(`https://en.wikipedia.org/w/api.php?action=opensearch&search=${encodeURIComponent(query)}&limit=5&format=json&origin=*`);
      const wikiJson = await wikiData.json();
      const wikiCount = wikiJson[1]?.length || 0;
      return {
        source: 'https://en.wikipedia.org',
        count: wikiCount,
        snippet: `Wikipedia: ${wikiCount} articles found`,
        data: { titles: wikiJson[1], descriptions: wikiJson[2], links: wikiJson[3] },
      };
    },
    async () => {
      const dataGovData = await fetch('https://catalog.data.gov/api/3/action/package_search?q=' + encodeURIComponent(query) + '&rows=5');
      const dataGovJson = await dataGovData.json();
      const datasetCount = dataGovJson.result?.count || 0;
      return {
        source: 'https://catalog.data.gov',
        count: datasetCount,
        snippet: `Found ${datasetCount} datasets on Data.gov`,
        data: { results: dataGovJson.result?.results },
      };
    },
    async () => {
      const arxivData = await fetch(`https://export.arxiv.org/api/query?search_query=all:${encodeURIComponent(query)}&start=0&max_results=5`);
      const arxivText = await arxivData.text();
      const entryMatches = arxivText.match(/<entry>/g);
      const entryCount = entryMatches?.length || 0;
      const titleMatch = arxivText.match(/<title>(.+?)<\/title>/);
      return {
        source: 'https://arxiv.org',
        count: entryCount,
        snippet: `arXiv: ${entryCount} research papers found`,
        data: { title: titleMatch?.[1], entries: entryCount },
      };
    },
    async () => {
      const githubData = await fetch(`https://api.github.com/search/repositories?q=${encodeURIComponent(query)}&per_page=5`, {
        headers: { 'User-Agent': 'PRIMUS/5.0', 'Accept': 'application/vnd.github.v3+json' }
      });
      const githubJson = await githubData.json();
      const repoCount = githubJson.total_count || 0;
      return {
        source: 'https://github.com',
        count: repoCount,
        snippet: `GitHub: ${repoCount} repositories found`,
        data: { repos: githubJson.items?.slice(0, 5).map((r: any) => ({ name: r.full_name, stars: r.stargazers_count, url: r.html_url })) },
      };
    },
    async () => {
      const stackData = await fetch(`https://api.stackexchange.com/2.3/search?order=desc&sort=relevance&intitle=${encodeURIComponent(query)}&site=stackoverflow&pagesize=5`, {
        headers: { 'User-Agent': 'PRIMUS/5.0' }
      });
      const stackJson = await stackData.json();
      const stackCount = stackJson.total || 0;
      return {
        source: 'https://stackoverflow.com',
        count: stackCount,
        snippet: `StackOverflow: ${stackCount} questions found`,
        data: { questions: stackJson.items?.slice(0, 5).map((q: any) => ({ title: q.title, score: q.score, answered: q.is_answered, url: q.link })) },
      };
    },
    async () => {
      const openLibData = await fetch(`https://openlibrary.org/search.json?q=${encodeURIComponent(query)}&limit=5`);
      const openLibJson = await openLibData.json();
      const bookCount = openLibJson.numFound || 0;
      return {
        source: 'https://openlibrary.org',
        count: bookCount,
        snippet: `OpenLibrary: ${bookCount} books found`,
        data: { books: openLibJson.docs?.slice(0, 5).map((b: any) => ({ title: b.title, author: b.author_name?.[0], year: b.first_publish_year, isbn: b.isbn?.[0] })) },
      };
    },
    async () => {
      const pubmedData = await fetch(`https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi?db=pubmed&term=${encodeURIComponent(query)}&retmode=json&retmax=5`);
      const pubmedJson = await pubmedData.json();
      const pubmedCount = pubmedJson.esearchresult?.count || 0;
      return {
        source: 'https://pubmed.ncbi.nlm.nih.gov',
        count: parseInt(pubmedCount),
        snippet: `PubMed: ${pubmedCount} medical papers found`,
        data: { idlist: pubmedJson.esearchresult?.idlist },
      };
    },
    async () => {
      const semanticData = await fetch(`https://api.semanticscholar.org/graph/v1/paper/search?query=${encodeURIComponent(query)}&limit=5&fields=title,authors,year,citationCount,url`);
      const semanticJson = await semanticData.json();
      const semanticCount = semanticJson.total || 0;
      return {
        source: 'https://semanticscholar.org',
        count: semanticCount,
        snippet: `Semantic Scholar: ${semanticCount} research papers found`,
        data: { papers: semanticJson.data?.slice(0, 5).map((p: any) => ({ title: p.title, authors: p.authors?.map((a: any) => a.name).join(', '), year: p.year, citations: p.citationCount, url: p.url })) },
      };
    },
    async () => {
      const worldbankData = await fetch(`https://search.worldbank.org/api/v2/wds?format=json&qterm=${encodeURIComponent(query)}&rows=5`);
      const worldbankJson = await worldbankData.json();
      const wbCount = worldbankJson.documents?.total || 0;
      return {
        source: 'https://worldbank.org',
        count: wbCount,
        snippet: `World Bank: ${wbCount} documents found`,
        data: { documents: worldbankJson.documents?.docs?.slice(0, 5) },
      };
    },
  ];

  for (const sourceFn of sources.slice(0, maxSources)) {
    try {
      const result = await sourceFn();
      results.push(result);
    } catch (error) {
      console.error('Source fetch failed:', error);
    }
  }

  return results;
}

async function fetchRSS(url: string): Promise<any> {
  try {
    const response = await fetch(url);
    const text = await response.text();

    const titleMatch = text.match(/<title>(.+?)<\/title>/);
    const linkMatch = text.match(/<link>(.+?)<\/link>/);
    const itemMatches = text.match(/<item>[\s\S]*?<\/item>/g) || text.match(/<entry>[\s\S]*?<\/entry>/g);

    const items = [];
    if (itemMatches) {
      for (const item of itemMatches.slice(0, 10)) {
        const itemTitle = item.match(/<title>(.+?)<\/title>/)?.[1];
        const itemLink = item.match(/<link[^>]*>(.+?)<\/link>/)?.[1] || item.match(/href="([^"]+)"/)?.[1];
        const itemDesc = item.match(/<description>(.+?)<\/description>/)?.[1] || item.match(/<summary>(.+?)<\/summary>/)?.[1];
        const itemDate = item.match(/<pubDate>(.+?)<\/pubDate>/)?.[1] || item.match(/<published>(.+?)<\/published>/)?.[1];

        items.push({
          title: itemTitle?.replace(/<!\[CDATA\[|\]\]>/g, '').substring(0, 200),
          link: itemLink,
          description: itemDesc?.replace(/<!\[CDATA\[|\]\]>|<[^>]*>/g, '').substring(0, 300),
          date: itemDate,
        });
      }
    }

    return {
      title: titleMatch?.[1]?.replace(/<!\[CDATA\[|\]\]>/g, '') || 'RSS Feed',
      link: linkMatch?.[1] || url,
      itemCount: itemMatches?.length || 0,
      items: items,
    };
  } catch (error: any) {
    throw new Error(`RSS fetch failed: ${error.message}`);
  }
}

async function fetchAPI(url: string): Promise<any> {
  try {
    const start = Date.now();
    const response = await fetch(url);
    const duration = Date.now() - start;
    const contentType = response.headers.get('content-type') || '';

    let data: any;
    let dataType = 'json';

    if (contentType.includes('application/json')) {
      data = await response.json();
      dataType = 'json';
    } else if (contentType.includes('text/xml') || contentType.includes('application/xml')) {
      data = await response.text();
      dataType = 'xml';
    } else if (contentType.includes('text/html')) {
      data = await response.text();
      dataType = 'html';
    } else {
      data = await response.text();
      dataType = 'text';
    }

    const preview = typeof data === 'string' ? data.substring(0, 2000) : JSON.stringify(data).substring(0, 2000);

    return {
      status: response.status,
      statusText: response.statusText,
      contentType: contentType,
      dataType: dataType,
      duration_ms: duration,
      size: preview.length,
      preview: preview,
      full_text: typeof data === 'string' ? data : JSON.stringify(data),
      headers: Object.fromEntries(response.headers.entries()),
    };
  } catch (error: any) {
    throw new Error(`API fetch failed: ${error.message}`);
  }
}

async function fetchURL(url: string): Promise<any> {
  try {
    const response = await fetch(url);
    const text = await response.text();

    const titleMatch = text.match(/<title[^>]*>([^<]+)<\/title>/i);
    const metaDescMatch = text.match(/<meta[^>]*name=["']description["'][^>]*content=["']([^"']+)["']/i) ||
                          text.match(/<meta[^>]*content=["']([^"']+)["'][^>]*name=["']description["']/i);
    const metaKeywordsMatch = text.match(/<meta[^>]*name=["']keywords["'][^>]*content=["']([^"']+)["']/i);
    const ogTitleMatch = text.match(/<meta[^>]*property=["']og:title["'][^>]*content=["']([^"']+)["']/i);
    const ogDescMatch = text.match(/<meta[^>]*property=["']og:description["'][^>]*content=["']([^"']+)["']/i);
    const ogImageMatch = text.match(/<meta[^>]*property=["']og:image["'][^>]*content=["']([^"']+)["']/i);

    const h1Matches = text.match(/<h1[^>]*>([^<]+)<\/h1>/gi);
    const h2Matches = text.match(/<h2[^>]*>([^<]+)<\/h2>/gi);
    const linkMatches = text.match(/<a[^>]*href=["']([^"']+)["'][^>]*>([^<]*)<\/a>/gi);
    const imgMatches = text.match(/<img[^>]*src=["']([^"']+)["']/gi);

    const paragraphs = text.match(/<p[^>]*>(.+?)<\/p>/gi);
    let textContent = '';
    let fullText = '';
    if (paragraphs) {
      fullText = paragraphs
        .map(p => p.replace(/<[^>]*>/g, '').trim())
        .filter(p => p.length > 20)
        .join(' ');

      textContent = fullText.substring(0, 1000);
    }

    const links = [];
    if (linkMatches) {
      for (const link of linkMatches.slice(0, 20)) {
        const hrefMatch = link.match(/href=["']([^"']+)["']/);
        const textMatch = link.match(/>([^<]+)</);
        if (hrefMatch) {
          links.push({
            url: hrefMatch[1],
            text: textMatch?.[1]?.trim() || '',
          });
        }
      }
    }

    const images = [];
    if (imgMatches) {
      for (const img of imgMatches.slice(0, 10)) {
        const srcMatch = img.match(/src=["']([^"']+)["']/);
        const altMatch = img.match(/alt=["']([^"']+)["']/);
        if (srcMatch) {
          images.push({
            src: srcMatch[1],
            alt: altMatch?.[1] || '',
          });
        }
      }
    }

    return {
      url: url,
      status: response.status,
      statusText: response.statusText,
      contentType: response.headers.get('content-type'),
      contentLength: text.length,
      title: titleMatch?.[1]?.trim() || ogTitleMatch?.[1] || 'Unknown Title',
      description: metaDescMatch?.[1]?.trim() || ogDescMatch?.[1] || 'No description',
      keywords: metaKeywordsMatch?.[1]?.split(',').map(k => k.trim()) || [],
      ogImage: ogImageMatch?.[1],
      headings: {
        h1: h1Matches?.map(h => h.replace(/<[^>]*>/g, '').trim()).slice(0, 5) || [],
        h2: h2Matches?.map(h => h.replace(/<[^>]*>/g, '').trim()).slice(0, 10) || [],
      },
      textContent: textContent,
      fullText: fullText.substring(0, 10000),
      links: links,
      images: images,
      linkCount: linkMatches?.length || 0,
      imageCount: imgMatches?.length || 0,
    };
  } catch (error: any) {
    throw new Error(`URL fetch failed: ${error.message}`);
  }
}
