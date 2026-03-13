import { AgentState, Quality as QualitySchema } from '../state';
import { z } from 'zod';
type Quality = z.infer<typeof QualitySchema>;
import { getChatModel } from '../../llm';
import { withRetry } from '../../utils/retry';

export async function qualityNode(state: AgentState): Promise<Partial<AgentState>> {
  const model = getChatModel();
  const system = 'Evaluate the gathered extractions for relevance, coverage, and credibility. Return a JSON object {"score": number 0-1, "reason": string}.';
  const allExtractions = Object.values(state.extractions || {});
  const successfulExtractions = allExtractions.filter(ex => !ex.error);
  const corpus = successfulExtractions
    .map(ex => `URL: ${ex.url}\nTEXT: ${ex.text.slice(0, 2000)}`)
    .join('\n\n');
  const prompt = `User: ${state.userQuery}\nSERP URLs considered: ${state.selectedUrls.length}\nCorpus sample (truncated):\n${corpus}`;

  const raw = await withRetry('quality', () => model.generate(prompt, system));
  console.log(`[quality] raw -> ${String(raw).slice(0, 300)}${String(raw).length > 300 ? '...' : ''}`);

  const cleaned = String(raw)
    .replace(/```[a-zA-Z]*\n?/g, '')
    .replace(/```/g, '')
    .trim();

  let parsed: Quality | null = null;
  try {
    const objMatch = cleaned.match(/\{[\s\S]*\}/);
    if (objMatch) {
      parsed = JSON.parse(objMatch[0]) as Quality;
    } else {
      parsed = JSON.parse(cleaned) as Quality;
    }
  } catch (err) {
    console.warn('[quality] failed to parse LLM response as JSON, falling back to heuristic:', err instanceof Error ? err.message : err);
  }

  if (!parsed) {
    // Only count successful (non-errored) extractions for coverage and diversity
    const total = successfulExtractions.length || 1;
    const minUsefulWords = 300;
    const useful = successfulExtractions.filter(t => (t.wordCount || 0) >= minUsefulWords).length;
    const coverage = useful / total;
    const domains = new Set(
      successfulExtractions.map(t => {
        try { return new URL(t.url).hostname.replace(/^www\./, ''); } catch { return t.url; }
      })
    );
    const diversity = Math.min(1, domains.size / Math.max(1, total));
    const score = Math.max(0, Math.min(1, 0.2 + 0.6 * coverage + 0.2 * diversity));
    parsed = { score, reason: `Heuristic: coverage=${coverage.toFixed(2)}, diversity=${diversity.toFixed(2)}, failed=${allExtractions.length - successfulExtractions.length}` };
  }

  console.log(`[quality] score -> ${parsed.score.toFixed(2)} (${parsed.reason})`);
  return { quality: parsed };
}
