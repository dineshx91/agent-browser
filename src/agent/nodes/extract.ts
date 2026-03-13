import { AgentState } from '../state';
import { extract_only } from '../../index';
import { RunContext } from '../../browser/pool';

export async function extractNode(state: AgentState, ctx: RunContext): Promise<Partial<AgentState>> {
  const urls = state.selectedUrls.slice(0, 7);
  if (!urls.length) return { extractions: {} as AgentState['extractions'] };

  const data = await extract_only(ctx.browser, urls, { concurrency: 4, timeout_ms: 20000 });
  return { extractions: data };
}
