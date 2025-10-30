import { AgentState, Quality as QualitySchema } from '../state';
import { z } from 'zod';
type Quality = z.infer<typeof QualitySchema>;
import { getChatModel } from '../../llm';

export async function qualityNode(state: AgentState): Promise<Partial<AgentState>> {
  const model = getChatModel();
  const system = 'Evaluate the gathered extractions for relevance, coverage, and credibility. Return a JSON object {"score": number 0-1, "reason": string}.';
  const corpus = Object.values(state.extractions || {})
    .map(ex => `URL: ${ex.url}\nTEXT: ${ex.text.slice(0, 2000)}`)
    .join('\n\n');
  const prompt = `User: ${state.userQuery}\nSERP URLs considered: ${state.selectedUrls.length}\nCorpus sample (truncated):\n${corpus}`;
  const raw = await model.generate(prompt, system);
  try { console.log(`[agent] quality raw -> ${String(raw).slice(0, 300)}${String(raw).length > 300 ? '...' : ''}`); } catch {}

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
  } catch {}

  if (!parsed) {
    const texts = Object.values(state.extractions || {});
    const total = texts.length || 1;
    const minUsefulWords = 300;
    const useful = texts.filter(t => (t.wordCount || 0) >= minUsefulWords).length;
    const coverage = useful / total;
    const domains = new Set(
      texts.map(t => {
        try { return new URL(t.url).hostname.replace(/^www\./, ''); } catch { return t.url; }
      })
    );
    const diversity = Math.min(1, domains.size / Math.max(1, total));
    const score = Math.max(0, Math.min(1, 0.2 + 0.6 * coverage + 0.2 * diversity));
    parsed = { score, reason: `Heuristic: coverage=${coverage.toFixed(2)}, diversity=${diversity.toFixed(2)}` } as Quality;
  }

  try { console.log(`[agent] quality score -> ${parsed.score.toFixed(2)} (${parsed.reason})`); } catch {}
  return { quality: parsed };
}


