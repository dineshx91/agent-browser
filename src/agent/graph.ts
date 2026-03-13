import { AgentState, AgentStateSchema } from './state';
import { planTermsNode } from './nodes/planTerms';
import { webSearchNode } from './nodes/webSearch';
import { rankUrlsNode } from './nodes/rankUrls';
import { extractNode } from './nodes/extract';
import { qualityNode } from './nodes/quality';
import { synthesizeNode } from './nodes/synthesize';
import { launchBrowser, RunContext } from '../browser/pool';

// Minimal LangGraph-like orchestration without importing lib to keep deps light.
// If using @langchain/langgraph, replace this with a proper StateGraph assembly.

export type RunOptions = { qualityThreshold?: number };

/**
 * Merges a node's partial update into the current state and validates the
 * result with Zod. Any node that drops a required field will immediately throw
 * a ZodError naming the offending field instead of propagating silently.
 */
function mergeState(current: AgentState, update: Partial<AgentState>): AgentState {
  return AgentStateSchema.parse({ ...current, ...update });
}

export async function runAgent(initial: Partial<AgentState>, opts: RunOptions = {}): Promise<AgentState> {
  let state = AgentStateSchema.parse({
    userQuery: initial.userQuery || '',
    lang: initial.lang || 'en',
    k: initial.k || 10,
    attempt: 0,
    maxAttempts: initial.maxAttempts || 3,
    searchTerms: [],
    serp: [],
    selectedUrls: [],
    extractions: {},
  });

  const threshold = opts.qualityThreshold ?? 0.65;
  const browser = await launchBrowser();
  const ctx: RunContext = { browser };

  try {
    for (let i = 0; i < state.maxAttempts; i++) {
      state = mergeState(state, await planTermsNode(state));
      state = mergeState(state, await webSearchNode(state, ctx));
      state = mergeState(state, await rankUrlsNode(state));
      state = mergeState(state, await extractNode(state, ctx));
      state = mergeState(state, await qualityNode(state));

      if ((state.quality?.score || 0) >= threshold) {
        state = mergeState(state, await synthesizeNode(state));
        return state;
      }
    }

    // Final attempt synthesis even if below threshold
    state = mergeState(state, await synthesizeNode(state));
    return state;
  } finally {
    console.log('[graph] closing browser');
    await browser.close();
  }
}
