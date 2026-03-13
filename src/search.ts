import { Browser } from 'playwright';
// @ts-ignore - playwright-extra doesn't have perfect types
import { chromium } from 'playwright-extra';
// @ts-ignore - stealth plugin doesn't have types
import stealth from 'puppeteer-extra-plugin-stealth';

// Enable stealth plugin globally
chromium.use(stealth());

export type SerpResult = { rank: number; title: string; url: string; snippet?: string };

export class ScraperError extends Error {
  constructor(public readonly engine: string, message: string) {
    super(`[${engine}] ${message}`);
    this.name = 'ScraperError';
  }
}

function buildKeywordFilter(query: string) {
  const tokens = query
    .toLowerCase()
    .replace(/[^a-z0-9\s]/gi, ' ')
    .split(/\s+/)
    .filter(t => t.length >= 3);
  return (title?: string, snippet?: string) => {
    if (!title && !snippet) return false;
    const hay = `${title || ''} ${snippet || ''}`.toLowerCase();
    let hits = 0;
    for (const t of tokens) {
      if (hay.includes(t)) hits++;
    }
    return hits >= Math.max(1, Math.ceil(tokens.length * 0.4));
  };
}

function unwrapGoogleUrl(href: string): string {
  try {
    const u = new URL(href);
    if (u.hostname.includes('google.') && u.pathname === '/url') {
      const q = u.searchParams.get('q');
      if (q) return q;
    }
  } catch {}
  return href;
}

async function handleGoogleConsent(page: any) {
  try {
    if (page.url().includes('consent.google.')) {
      const accept = page.locator('button:has-text("I agree"), button:has-text("Accept all")');
      if (await accept.count()) {
        await accept.first().click({ timeout: 3000 }).catch(() => {});
      }
    }
    const consentBtn = page.locator('#L2AGLb, button:has-text("I agree"), button:has-text("Accept all")');
    if (await consentBtn.count()) {
      await consentBtn.first().click({ timeout: 3000 }).catch(() => {});
    }
  } catch {}
}

function isGoogleInternalUrl(href: string): boolean {
  try {
    const u = new URL(href);
    const host = u.hostname.toLowerCase();
    if (host.includes('google.')) return true;
    if (host.includes('webcache.googleusercontent.com')) return true;
    if (host.includes('consent.google.')) return true;
    if (u.pathname.startsWith('/search') || u.pathname.startsWith('/imgres')) return true;
  } catch {}
  return false;
}

async function saveDebugScreenshot(page: any, filename: string): Promise<void> {
  try {
    const os = await import('os');
    const path = await import('path');
    const p = path.join(os.tmpdir(), filename);
    await page.screenshot({ path: p });
    console.log(`[search] screenshot saved to ${p}`);
  } catch (e) {
    console.warn(`[search] failed to save screenshot ${filename}:`, e instanceof Error ? e.message : e);
  }
}

async function searchDuckDuckGo(page: any, query: string, topK: number, lang: string): Promise<Omit<SerpResult, 'rank'>[]> {
  const url = `https://duckduckgo.com/?q=${encodeURIComponent(query)}&kl=${lang}-${lang}`;
  console.log(`[search] searchDuckDuckGo: navigating to ${url}`);

  await page.goto(url, { waitUntil: 'networkidle', timeout: 30000 });

  const currentUrl = page.url();
  console.log(`[search] searchDuckDuckGo: landed on ${currentUrl}`);

  await page.waitForSelector('article[data-testid="result"], ol.react-results--main li', { timeout: 10000 }).catch(() => null);
  await page.waitForTimeout(1000);

  if (process.env.AGENT_DEBUG) {
    await saveDebugScreenshot(page, 'debug_duckduckgo.png');
  }

  const items: Omit<SerpResult, 'rank'>[] = await page.evaluate((maxK: number) => {
    const out: { title: string; url: string; snippet?: string }[] = [];

    // Try modern React-based results
    const articles = Array.from(document.querySelectorAll('article[data-testid="result"]')) as HTMLElement[];
    for (const article of articles) {
      const linkEl = article.querySelector('a[data-testid="result-title-a"]') as HTMLAnchorElement;
      const titleEl = article.querySelector('h2') as HTMLElement;
      const snippetEl = article.querySelector('[data-result="snippet"]') as HTMLElement;

      if (linkEl && titleEl) {
        const url = linkEl.href;
        const title = titleEl.innerText?.trim();
        const snippet = snippetEl?.innerText?.trim() || '';

        if (url && title && url.startsWith('http')) {
          out.push({ title, url, snippet });
          if (out.length >= maxK) break;
        }
      }
    }

    // Fallback: try older selector format
    if (out.length === 0) {
      const results = Array.from(document.querySelectorAll('ol.react-results--main li, .results .result')) as HTMLElement[];
      for (const result of results) {
        const linkEl = result.querySelector('a.result__a, h2 a') as HTMLAnchorElement;
        const snippetEl = result.querySelector('.result__snippet, .result__body') as HTMLElement;

        if (linkEl) {
          const url = linkEl.href;
          const title = linkEl.innerText?.trim() || '';
          const snippet = snippetEl?.innerText?.trim() || '';

          if (url && title && url.startsWith('http')) {
            out.push({ title, url, snippet });
            if (out.length >= maxK) break;
          }
        }
      }
    }

    return out.slice(0, maxK);
  }, topK);

  console.log(`[search] searchDuckDuckGo: found ${items.length} raw results`);

  const filtered = items.filter(r => {
    try {
      const u = new URL(r.url);
      return !u.hostname.includes('duckduckgo.com');
    } catch {
      return false;
    }
  });

  return filtered.slice(0, topK);
}

async function searchGoogle(page: any, query: string, topK: number, lang: string): Promise<Omit<SerpResult, 'rank'>[]> {
  const hl = (lang || 'en').toLowerCase();
  const gl = 'us';

  await page.goto('https://www.google.com/', { waitUntil: 'networkidle', timeout: 20000 }).catch(() => {});
  await page.waitForTimeout(1000 + Math.random() * 1000);

  await page.mouse.move(100 + Math.random() * 200, 100 + Math.random() * 200);
  await page.waitForTimeout(500 + Math.random() * 500);

  const url = `https://www.google.com/search?q=${encodeURIComponent(query)}&hl=${hl}&gl=${gl}&num=${Math.min(10, Math.max(1, topK))}`;
  console.log(`[search] searchGoogle: navigating to ${url}`);
  await page.goto(url, { waitUntil: 'networkidle', timeout: 30000 });

  const currentUrl = page.url();
  console.log(`[search] searchGoogle: landed on ${currentUrl}`);

  if (currentUrl.includes('/sorry/') || currentUrl.includes('CAPTCHA')) {
    console.error('[search] searchGoogle: CAPTCHA detected!');
    try {
      const os = await import('os');
      const path = await import('path');
      const p = path.join(os.tmpdir(), 'debug_captcha.png');
      await page.screenshot({ path: p });
      console.error(`[search] CAPTCHA screenshot saved to ${p}`);
    } catch {}
    throw new Error('Google CAPTCHA detected');
  }

  await handleGoogleConsent(page);
  await page.waitForTimeout(500 + Math.random() * 500);

  await page.waitForTimeout(500);
  await page.waitForSelector('#search, div#rcnt', { timeout: 8000 }).catch(() => null);
  try {
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  } catch {}
  await page.waitForTimeout(300);

  if (process.env.AGENT_DEBUG) {
    await saveDebugScreenshot(page, 'debug_google_search.png');
  }

  const selectorDebug = await page.evaluate(() => {
    const h3Count = document.querySelectorAll('#search a[href] h3').length;
    const searchDiv = document.querySelector('#search');
    const rcntDiv = document.querySelector('div#rcnt');
    const title = document.title;
    return { h3Count, hasSearchDiv: !!searchDiv, hasRcntDiv: !!rcntDiv, title };
  });
  console.log('[search] searchGoogle: selector debug:', selectorDebug);

  const items: Omit<SerpResult, 'rank'>[] = await page.evaluate((maxK: number) => {
    const out: { title: string; url: string; snippet?: string }[] = [];

    // Tier 1: modern organic results
    const tier1 = Array.from(document.querySelectorAll('#search a[href] h3')) as HTMLElement[];
    for (const h3 of tier1) {
      const a = h3.closest('a') as HTMLAnchorElement | null;
      if (!a) continue;
      const title = (h3.innerText || '').trim();
      const href = (a.href || '').trim();
      if (!title || !href.startsWith('http')) continue;
      const block = (h3.closest('div.g, div.MjjYud, div[data-hveid]') as HTMLElement) || undefined;
      const snippetEl = (block?.querySelector('div.VwiC3b, div[data-content-feature="1"], div[data-snf], div[data-md]') as HTMLElement) || null;
      const snippet = (snippetEl?.innerText || '').trim();
      out.push({ title, url: href, snippet });
      if (out.length >= maxK) break;
    }

    // Tier 2: alternative selectors for different Google layouts
    if (out.length === 0) {
      const tier2 = Array.from(document.querySelectorAll('div[data-sokoban-grid] a h3, div.g a h3, div.yuRUbf a h3')) as HTMLElement[];
      for (const h3 of tier2) {
        const a = h3.closest('a') as HTMLAnchorElement | null;
        if (!a) continue;
        const title = (h3.innerText || '').trim();
        const href = (a.href || '').trim();
        if (!title || !href.startsWith('http')) continue;
        out.push({ title, url: href });
        if (out.length >= maxK) break;
      }
    }

    // Tier 3: broad anchor fallback
    if (out.length === 0) {
      const tier3 = Array.from(document.querySelectorAll('a[ping] h3, a[data-ved] h3')) as HTMLElement[];
      for (const h3 of tier3) {
        const a = h3.closest('a') as HTMLAnchorElement | null;
        if (!a) continue;
        const title = (h3.innerText || '').trim();
        const href = (a.href || '').trim();
        if (!title || !href.startsWith('http')) continue;
        out.push({ title, url: href });
        if (out.length >= maxK) break;
      }
    }

    // Deduplicate by URL
    const seen = new Set<string>();
    const dedup = out.filter(r => (seen.has(r.url) ? false : (seen.add(r.url), true)));
    return dedup.slice(0, maxK);
  }, topK);

  const unwrapped = items
    .map(r => ({ ...r, url: unwrapGoogleUrl(r.url) }))
    .filter(r => !isGoogleInternalUrl(r.url));

  console.log(`[search] searchGoogle: raw=${items.length}, unwrapped=${unwrapped.length}`);

  const filterFn = buildKeywordFilter(query);
  const filtered = unwrapped.filter((r: Omit<SerpResult, 'rank'>) => filterFn(r.title, r.snippet));
  const finalBase = filtered.length >= Math.max(1, Math.floor(topK / 2)) ? filtered : unwrapped;
  const final = finalBase.slice(0, topK).map((r: Omit<SerpResult, 'rank'>) => ({ title: r.title, url: r.url, snippet: r.snippet }));

  console.log(`[search] searchGoogle: filtered=${filtered.length}, final=${final.length}`);
  return final;
}

export async function searchWeb(query: string, topK = 10, lang = 'en', existingBrowser?: Browser): Promise<{ engineUsed: 'google' | 'duckduckgo'; results: SerpResult[]; browser: Browser }> {
  console.log(`[search] searchWeb → query="${query}" topK=${topK} lang=${lang}`);

  const browser: Browser = existingBrowser ?? await (chromium as any).launch({
    headless: false,
    args: [
      '--disable-blink-features=AutomationControlled',
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--disable-web-security',
      '--disable-features=IsolateOrigins,site-per-process',
      '--start-maximized',
    ],
  }) as Browser;

  const context = await browser.newContext({
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
    viewport: { width: 1920, height: 1080 },
    locale: lang,
    timezoneId: 'America/New_York',
  });

  const page = await context.newPage();

  let items: Omit<SerpResult, 'rank'>[] = [];
  let engineUsed: 'google' | 'duckduckgo' = 'google';
  let googleError: unknown;

  // Try Google first (with stealth plugin enabled)
  try {
    console.log('[search] searchWeb: trying Google with stealth mode...');
    items = await searchGoogle(page, query, topK, lang);
    if (items.length === 0) {
      throw new Error('Google returned 0 results');
    }
  } catch (err) {
    googleError = err;
    console.warn('[search] Google failed, falling back to DuckDuckGo:', err instanceof Error ? err.message : err);
    try {
      items = await searchDuckDuckGo(page, query, topK, lang);
      engineUsed = 'duckduckgo';
      if (items.length === 0) {
        throw new ScraperError('both', `Both Google and DuckDuckGo returned 0 results. Google error: ${googleError instanceof Error ? googleError.message : googleError}`);
      }
    } catch (err2) {
      if (err2 instanceof ScraperError) throw err2;
      console.error('[search] DuckDuckGo also failed:', err2 instanceof Error ? err2.message : err2);
      throw new ScraperError('both', `Both Google and DuckDuckGo failed. Google: ${googleError instanceof Error ? googleError.message : googleError}. DuckDuckGo: ${err2 instanceof Error ? err2.message : err2}`);
    }
  }

  const ranked: SerpResult[] = items.map((r, i) => ({ rank: i + 1, title: r.title, url: r.url, snippet: r.snippet }));

  console.log(`[search] searchWeb ← results=${ranked.length} engine=${engineUsed}`);
  await page.close();
  await context.close();
  return { engineUsed, results: ranked, browser };
}
