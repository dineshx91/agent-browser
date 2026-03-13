import { searchWeb, SerpResult } from './search';
import { extractPages, summarize } from './extract';

export type ToolInput = {
  query: string;
  top_k?: number;
  lang?: string;
  timeout_ms?: number;
};
export type ToolResult = {
  query: string;
  results: Array<{ rank: number; title: string; url: string; serp_snippet?: string; extracted_summary: string; word_count: number }>;
  meta: { engine: string; fetched_at: string; duration_ms: number; errors: string[] };
};

export async function browser_search_and_extract(input: ToolInput): Promise<ToolResult> {
  const t0 = Date.now();
  const topK = Math.min(Math.max(input.top_k ?? 10, 1), 10);
  const lang = input.lang ?? 'en';

  const { results: serp, browser, engineUsed } = await searchWeb(input.query, topK, lang);
  const urls = serp.map((r: SerpResult) => r.url);
  const extracted = await extractPages(browser, urls, 4, input.timeout_ms ?? 15000);
  await browser.close();

  const out = serp.map(r => {
    const ex = extracted[r.url];
    return {
      rank: r.rank,
      title: r.title,
      url: r.url,
      serp_snippet: r.snippet,
      extracted_summary: summarize(ex?.text || ''),
      word_count: ex?.wordCount || 0,
    };
  });

  return {
    query: input.query,
    results: out,
    meta: { engine: engineUsed, fetched_at: new Date().toISOString(), duration_ms: Date.now() - t0, errors: [] },
  };
}

// Lightweight helpers to integrate with agents/graphs without changing existing API
export async function search_only(query: string, top_k = 10, lang = 'en', browser?: import('playwright').Browser) {
  const { results, browser: b, engineUsed } = await searchWeb(query, top_k, lang, browser);
  return { results, browser: b, engine: engineUsed };
}

export async function extract_only(browser: import('playwright').Browser, urls: string[], opts?: { concurrency?: number; timeout_ms?: number }) {
  const data = await extractPages(browser, urls, opts?.concurrency ?? 4, opts?.timeout_ms ?? 15000);
  return data;
}

