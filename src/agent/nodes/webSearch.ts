import { AgentState } from '../state';
import { search_only } from '../../index';

export async function webSearchNode(state: AgentState): Promise<Partial<AgentState>> {
  const term = state.searchTerms[0] || state.userQuery;
  const k = Math.min(Math.max(state.k, 1), 20);
  const { results, browser } = await search_only(term, k, state.lang);
  await browser.close();
  return { serp: results } as any;
}


