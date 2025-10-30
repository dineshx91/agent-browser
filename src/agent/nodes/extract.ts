import { AgentState } from '../state';
import { extract_only } from '../../index';
import { chromium } from 'playwright';

export async function extractNode(state: AgentState): Promise<Partial<AgentState>> {
  const urls = state.selectedUrls.slice(0, 7);
  if (!urls.length) return { extractions: {} } as any;

  // Launch a fresh browser for extraction
  const browser = await chromium.launch({ headless: true, args: ['--disable-blink-features=AutomationControlled'] });
  try {
    const data = await extract_only(browser, urls, { concurrency: 4, timeout_ms: 20000 });
    return { extractions: data } as any;
  } finally {
    await browser.close();
  }
}


