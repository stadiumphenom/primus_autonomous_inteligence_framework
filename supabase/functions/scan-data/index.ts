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
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      { global: { headers: { Authorization: authHeader } } }
    );

    const { case_id, query, source, type } = await req.json();

    if (!case_id) {
      throw new Error('case_id is required');
    }

    if (type === 'search') {
      if (!query) {
        throw new Error('Query is required for search type');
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

  try {
    const newsData = await fetch(`https://newsapi.org/v2/everything?q=${encodeURIComponent(query)}&pageSize=5&sortBy=relevancy&apiKey=demo`, {
      headers: { 'User-Agent': 'PRIMUS/4.2' }
    });
    const newsJson = await newsData.json();
    const newsCount = newsJson.totalResults || 0;
    results.push({
      source: 'https://newsapi.org',
      count: newsCount,
      snippet: `News: ${newsCount} articles found`,
      data: { articles: newsJson.articles?.slice(0, 5).map((a: any) => ({ title: a.title, source: a.source?.name, url: a.url, publishedAt: a.publishedAt })) },
    });
  } catch (error) {
    console.error('NewsAPI search failed:', error);
  }

  try {
    const stackData = await fetch(`https://api.stackexchange.com/2.3/search?order=desc&sort=relevance&intitle=${encodeURIComponent(query)}&site=stackoverflow&pagesize=5`, {
      headers: { 'User-Agent': 'PRIMUS/4.2' }
    });
    const stackJson = await stackData.json();
    const stackCount = stackJson.total || 0;
    results.push({
      source: 'https://stackoverflow.com',
      count: stackCount,
      snippet: `StackOverflow: ${stackCount} questions found`,
      data: { questions: stackJson.items?.slice(0, 5).map((q: any) => ({ title: q.title, score: q.score, answered: q.is_answered, url: q.link })) },
    });
  } catch (error) {
    console.error('StackOverflow search failed:', error);
  }

  try {
    const openLibData = await fetch(`https://openlibrary.org/search.json?q=${encodeURIComponent(query)}&limit=5`);
    const openLibJson = await openLibData.json();
    const bookCount = openLibJson.numFound || 0;
    results.push({
      source: 'https://openlibrary.org',
      count: bookCount,
      snippet: `OpenLibrary: ${bookCount} books found`,
      data: { books: openLibJson.docs?.slice(0, 5).map((b: any) => ({ title: b.title, author: b.author_name?.[0], year: b.first_publish_year, isbn: b.isbn?.[0] })) },
    });
  } catch (error) {
    console.error('OpenLibrary search failed:', error);
  }

  try {
    const youtubeData = await fetch(`https://www.googleapis.com/youtube/v3/search?part=snippet&q=${encodeURIComponent(query)}&maxResults=5&type=video&key=demo`);
    const youtubeJson = await youtubeData.json();
    const videoCount = youtubeJson.pageInfo?.totalResults || 0;
    results.push({
      source: 'https://youtube.com',
      count: videoCount,
      snippet: `YouTube: ${videoCount} videos found`,
      data: { videos: youtubeJson.items?.slice(0, 5).map((v: any) => ({ title: v.snippet?.title, channel: v.snippet?.channelTitle, videoId: v.id?.videoId })) },
    });
  } catch (error) {
    console.error('YouTube search failed:', error);
  }

  try {
    const pubmedData = await fetch(`https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi?db=pubmed&term=${encodeURIComponent(query)}&retmode=json&retmax=5`);
    const pubmedJson = await pubmedData.json();
    const pubmedCount = pubmedJson.esearchresult?.count || 0;
    results.push({
      source: 'https://pubmed.ncbi.nlm.nih.gov',
      count: parseInt(pubmedCount),
      snippet: `PubMed: ${pubmedCount} medical papers found`,
      data: { idlist: pubmedJson.esearchresult?.idlist },
    });
  } catch (error) {
    console.error('PubMed search failed:', error);
  }

  try {
    const redditData = await fetch(`https://www.reddit.com/search.json?q=${encodeURIComponent(query)}&limit=5&sort=relevance`, {
      headers: { 'User-Agent': 'PRIMUS/4.2' }
    });
    const redditJson = await redditData.json();
    const redditCount = redditJson.data?.dist || 0;
    results.push({
      source: 'https://reddit.com',
      count: redditCount,
      snippet: `Reddit: ${redditCount} posts found`,
      data: { posts: redditJson.data?.children?.slice(0, 5).map((p: any) => ({ title: p.data?.title, subreddit: p.data?.subreddit, score: p.data?.score, url: `https://reddit.com${p.data?.permalink}` })) },
    });
  } catch (error) {
    console.error('Reddit search failed:', error);
  }

  try {
    const semanticData = await fetch(`https://api.semanticscholar.org/graph/v1/paper/search?query=${encodeURIComponent(query)}&limit=5&fields=title,authors,year,citationCount,url`);
    const semanticJson = await semanticData.json();
    const semanticCount = semanticJson.total || 0;
    results.push({
      source: 'https://semanticscholar.org',
      count: semanticCount,
      snippet: `Semantic Scholar: ${semanticCount} research papers found`,
      data: { papers: semanticJson.data?.slice(0, 5).map((p: any) => ({ title: p.title, authors: p.authors?.map((a: any) => a.name).join(', '), year: p.year, citations: p.citationCount, url: p.url })) },
    });
  } catch (error) {
    console.error('Semantic Scholar search failed:', error);
  }

  try {
    const worldbankData = await fetch(`https://search.worldbank.org/api/v2/wds?format=json&qterm=${encodeURIComponent(query)}&rows=5`);
    const worldbankJson = await worldbankData.json();
    const wbCount = worldbankJson.documents?.total || 0;
    results.push({
      source: 'https://worldbank.org',
      count: wbCount,
      snippet: `World Bank: ${wbCount} documents found`,
      data: { documents: worldbankJson.documents?.docs?.slice(0, 5) },
    });
  } catch (error) {
    console.error('World Bank search failed:', error);
  }

  try {
    const unsplashData = await fetch(`https://api.unsplash.com/search/photos?query=${encodeURIComponent(query)}&per_page=5&client_id=demo`);
    const unsplashJson = await unsplashData.json();
    const unsplashCount = unsplashJson.total || 0;
    results.push({
      source: 'https://unsplash.com',
      count: unsplashCount,
      snippet: `Unsplash: ${unsplashCount} photos found`,
      data: { photos: unsplashJson.results?.slice(0, 5).map((p: any) => ({ description: p.description, photographer: p.user?.name, url: p.urls?.regular })) },
    });
  } catch (error) {
    console.error('Unsplash search failed:', error);
  }

  return results;
}

async function fetchRSS(url: string): Promise<any> {
  try {
    const response = await fetch(url);
    const text = await response.text();
    
    const titleMatch = text.match(/<title>(.+?)<\/title>/);
    const linkMatch = text.match(/<link>(.+?)<\/link>/);
    const itemMatches = text.match(/<item>[\s\S]*?<\/item>/g);
    
    return {
      title: titleMatch?.[1] || 'RSS Feed',
      link: linkMatch?.[1] || url,
      items: itemMatches?.length || 0,
      raw: text.substring(0, 1000),
    };
  } catch (error) {
    throw new Error(`RSS fetch failed: ${error.message}`);
  }
}

async function fetchAPI(url: string): Promise<any> {
  try {
    const start = Date.now();
    const response = await fetch(url);
    const duration = Date.now() - start;
    
    const data = await response.json();
    
    return {
      status: response.status,
      duration_ms: duration,
      data: JSON.stringify(data).substring(0, 2000),
    };
  } catch (error) {
    throw new Error(`API fetch failed: ${error.message}`);
  }
}

async function fetchURL(url: string): Promise<any> {
  try {
    const response = await fetch(url);
    const text = await response.text();
    
    const titleMatch = text.match(/<title>(.+?)<\/title>/);
    const metaMatch = text.match(/<meta name="description" content="(.+?)"/);
    
    return {
      title: titleMatch?.[1] || 'Unknown Title',
      description: metaMatch?.[1] || 'No description',
      status: response.status,
      content_length: text.length,
    };
  } catch (error) {
    throw new Error(`URL fetch failed: ${error.message}`);
  }
}
