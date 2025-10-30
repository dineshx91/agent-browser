import { AgentState, AgentStateSchema } from './state';
import { planTermsNode } from './nodes/planTerms';
import { webSearchNode } from './nodes/webSearch';
import { rankUrlsNode } from './nodes/rankUrls';
import { extractNode } from './nodes/extract';
import { qualityNode } from './nodes/quality';
import { synthesizeNode } from './nodes/synthesize';

// Minimal LangGraph-like orchestration without importing lib to keep deps light.
// If using @langchain/langgraph, replace this with a proper StateGraph assembly.

export type RunOptions = { qualityThreshold?: number };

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

  for (let i = 0; i < state.maxAttempts; i++) {
    state = { ...state, ...(await planTermsNode(state)) } as AgentState;
    state = { ...state, ...(await webSearchNode(state)) } as AgentState;
    state = { ...state, ...(await rankUrlsNode(state)) } as AgentState;
    state = { ...state, ...(await extractNode(state)) } as AgentState;
    state = { ...state, ...(await qualityNode(state)) } as AgentState;

    if ((state.quality?.score || 0) >= threshold) {
      state = { ...state, ...(await synthesizeNode(state)) } as AgentState;
      return state;
    }
  }

  // Final attempt synthesis even if below threshold
  state = { ...state, ...(await synthesizeNode(state)) } as AgentState;
  return state;
}


