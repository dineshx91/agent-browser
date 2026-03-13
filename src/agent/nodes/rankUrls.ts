import { AgentState } from '../state';
import { getChatModel } from '../../llm';
import { withRetry } from '../../utils/retry';

export async function rankUrlsNode(state: AgentState): Promise<Partial<AgentState>> {
  console.log(`[rankUrls] input SERP has ${state.serp.length} results`);

  const model = getChatModel();
  const system = 'Select 3-7 URLs from SERP that best answer the user. Prefer credible, diverse sources. Return JSON array of URLs only.';
  const prompt = `User: ${state.userQuery}\nLanguage: ${state.lang}\nSERP: ${JSON.stringify(state.serp, null, 2)}`;
  const raw = await withRetry('rankUrls', () => model.generate(prompt, system));
  let urls: string[] = [];
  try {
    urls = JSON.parse(raw);
  } catch (err) {
    console.warn('[rankUrls] failed to parse LLM output as JSON, falling back to URL extraction:', err instanceof Error ? err.message : err);
    urls = raw.split(/\s+/).filter(s => s.startsWith('http')).slice(0, 7);
  }
  if (urls.length < 3) {
    console.log(`[rankUrls] LLM returned <3 URLs (${urls.length}), using fallback`);
    urls = state.serp.slice(0, 5).map(s => s.url);
  }
  console.log(`[rankUrls] selected ${urls.length} URLs:`, urls);
  return { selectedUrls: urls };
}
