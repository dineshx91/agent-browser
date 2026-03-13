import { AgentState } from '../state';
import { getChatModel } from '../../llm';
import { withRetry } from '../../utils/retry';

export async function synthesizeNode(state: AgentState): Promise<Partial<AgentState>> {
  const model = getChatModel();
  const system = 'You are a careful researcher. Synthesize a concise, well-structured answer with bullet points and short paragraphs. Include inline numbered citations like [1], [2] mapped to URLs at the end.';
  const sources = state.selectedUrls.map((u, i) => `[${i + 1}] ${u}`).join('\n');
  const corpus = Object.values(state.extractions || {})
    .filter(ex => !ex.error)
    .map(ex => `(${ex.url}) ${ex.text.slice(0, 2000)}`)
    .join('\n\n');
  const prompt = `Question: ${state.userQuery}\nLanguage: ${state.lang}\nSources (to cite):\n${sources}\n\nCorpus (truncated):\n${corpus}`;
  const answer = await withRetry('synthesize', () => model.generate(prompt, system));
  return { synthesis: answer };
}
