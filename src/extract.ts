import { Browser } from 'playwright';
import pLimit from 'p-limit';

export type Extracted = { url: string; text: string; wordCount: number; error?: string };

export async function extractPages(browser: Browser, urls: string[], concurrency = 4, timeoutMs = 15000): Promise<Record<string, Extracted>> {
  console.log(`[extract] extractPages → urls=${urls.length} concurrency=${concurrency} timeoutMs=${timeoutMs}`);
  const context = await browser.newContext();
  const limit = pLimit(concurrency);
  const out: Record<string, Extracted> = {};
  await Promise.all(urls.map(url => limit(async () => {
    try {
      const page = await context.newPage();
      await page.goto(url, { waitUntil: 'domcontentloaded', timeout: timeoutMs });
      await page.waitForLoadState('networkidle', { timeout: 5000 }).catch(() => {});
      const text = await page.evaluate(() => {
        const kill = ['script','style','noscript','iframe','svg','canvas','meta','link','nav','footer','header','aside','button'];
        kill.forEach(sel => document.querySelectorAll(sel).forEach(n => n.remove()));
        const bodyText = document.body?.innerText || '';
        return bodyText.replace(/\s+/g, ' ').trim();
      });
      const words = text ? text.split(/\s+/).length : 0;
      out[url] = { url, text, wordCount: words };
      await page.close();
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.warn(`[extract] failed to extract ${url}: ${message}`);
      out[url] = { url, text: '', wordCount: 0, error: message };
    }
  })));
  await context.close();
  console.log(`[extract] extractPages ← done urls=${Object.keys(out).length}, failed=${Object.values(out).filter(e => e.error).length}`);
  return out;
}

export function summarize(text: string, maxChars = 600): string {
  if (!text) return '';
  const slice = text.slice(0, maxChars);
  const sentences = slice.split(/(?<=[\.!\?])\s+/).slice(0, 5).join(' ');
  return sentences || slice;
}
