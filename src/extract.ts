import { Browser } from 'playwright';
import pLimit from 'p-limit';

export type Extracted = { url: string; text: string; wordCount: number };

export async function extractPages(browser: Browser, urls: string[], concurrency = 4, timeoutMs = 15000): Promise<Record<string, Extracted>> {
  try { console.log(`[agent] extractPages → urls=${urls.length} concurrency=${concurrency} timeoutMs=${timeoutMs}`); } catch {}
  const context = await browser.newContext();
  const limit = pLimit(concurrency);
  const out: Record<string, Extracted> = {};
  await Promise.all(urls.map(url => limit(async () => {
    try {
      const page = await context.newPage();
      await page.goto(url, { waitUntil: 'domcontentloaded', timeout: timeoutMs });
      await page.waitForLoadState('networkidle', { timeout: 5000 }).catch(() => {});
      const text = await page.evaluate(() => {
        // Basic boilerplate stripping
        const kill = ['script','style','noscript','iframe','svg','canvas','meta','link','nav','footer','header','aside','button'];
        kill.forEach(sel => document.querySelectorAll(sel).forEach(n => n.remove()));
        const bodyText = document.body?.innerText || '';
        return bodyText.replace(/\s+/g, ' ').trim();
      });
      const words = text ? text.split(/\s+/).length : 0;
      out[url] = { url, text, wordCount: words };
      await page.close();
    } catch {
      out[url] = { url, text: '', wordCount: 0 };
    }
  })));
  await context.close();
  try { console.log(`[agent] extractPages ← done urls=${Object.keys(out).length}`); } catch {}
  return out;
}

export function summarize(text: string, maxChars = 600): string {
  if (!text) return '';
  const slice = text.slice(0, maxChars);
  // Simple heuristic summary: first N sentences or chars
  const sentences = slice.split(/(?<=[\.!\?])\s+/).slice(0, 5).join(' ');
  return sentences || slice;
}

