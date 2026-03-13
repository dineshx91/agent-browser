import { AgentState } from '../state';
import { search_only } from '../../index';
import { RunContext } from '../../browser/pool';

export async function webSearchNode(state: AgentState, ctx: RunContext): Promise<Partial<AgentState>> {
  const term = state.searchTerms[0] || state.userQuery;
  const k = Math.min(Math.max(state.k, 1), 20);
  const { results } = await search_only(term, k, state.lang, ctx.browser);
  return { serp: results };
}
