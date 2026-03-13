import { AgentState } from '../state';
import { getChatModel } from '../../llm';
import { withRetry } from '../../utils/retry';

export async function planTermsNode(state: AgentState): Promise<Partial<AgentState>> {
  const model = getChatModel();
  const system = 'You generate 3-6 high-quality web search queries for research. Queries should be diverse and targeted. Return as a JSON array of strings only.';
  const feedback = state.quality && state.quality.score < 0.65 ? ` Prior feedback: ${state.quality.reason}. Improve coverage.` : '';
  const prompt = `User question: ${state.userQuery}. Language: ${state.lang}. ${feedback}`;
  const raw = await withRetry('planTerms', () => model.generate(prompt, system));
  const cleaned = raw
    .replace(/```[a-zA-Z]*\n?/g, '')
    .replace(/```/g, '')
    .trim();
  let terms: string[] = [];
  try {
    const arrMatch = cleaned.match(/\[[\s\S]*?\]/);
    if (arrMatch) {
      terms = JSON.parse(arrMatch[0]);
    } else {
      terms = JSON.parse(cleaned);
    }
    if (!Array.isArray(terms)) {
      console.warn('[planTerms] parsed result is not an array, falling back to userQuery');
      terms = [];
    } else {
      // Validate every element is a string
      const nonStrings = terms.filter(t => typeof t !== 'string');
      if (nonStrings.length > 0) {
        console.warn(`[planTerms] parsed array contains ${nonStrings.length} non-string element(s), filtering`);
        terms = terms.filter((t): t is string => typeof t === 'string');
      }
    }
  } catch (err) {
    console.warn('[planTerms] failed to parse LLM output as JSON array:', err instanceof Error ? err.message : err);
    const quoted: string[] = [];
    const rx = /"([^"]+)"/g;
    let m: RegExpExecArray | null;
    while ((m = rx.exec(cleaned))) quoted.push(m[1]);
    const fallback = cleaned
      .split(/\n|;|\||,/)
      .map(s => s.replace(/^[-*]\s*/, '').trim())
      .filter(Boolean);
    terms = (quoted.length ? quoted : fallback).slice(0, 6);
  }
  terms = terms
    .map(s => s.replace(/^"|"$/g, '').trim())
    .filter(s => s && !s.startsWith('```') && s.toLowerCase() !== 'json');
  if (!terms.length) {
    console.warn('[planTerms] no valid terms extracted, falling back to userQuery');
    terms = [state.userQuery];
  }
  return { searchTerms: terms, attempt: state.attempt + 1 };
}
