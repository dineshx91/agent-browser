import { AgentState } from '../state';
import { getChatModel } from '../../llm';

export async function planTermsNode(state: AgentState): Promise<Partial<AgentState>> {
  const model = getChatModel();
  const system = 'You generate 3-6 high-quality web search queries for research. Queries should be diverse and targeted. Return as a JSON array of strings only.';
  const feedback = state.quality && state.quality.score < 0.65 ? ` Prior feedback: ${state.quality.reason}. Improve coverage.` : '';
  const prompt = `User question: ${state.userQuery}. Language: ${state.lang}. ${feedback}`;
  const raw = await model.generate(prompt, system);
  // Normalize possible code-fenced JSON
  const cleaned = raw
    .replace(/```[a-zA-Z]*\n?/g, '')
    .replace(/```/g, '')
    .trim();
  let terms: string[] = [];
  try {
    // Prefer parsing the first JSON array found
    const arrMatch = cleaned.match(/\[[\s\S]*?\]/);
    if (arrMatch) {
      terms = JSON.parse(arrMatch[0]);
    } else {
      terms = JSON.parse(cleaned);
    }
    if (!Array.isArray(terms)) terms = [];
  } catch {
    // Fallback: extract quoted strings or plain lines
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
  if (!terms.length) terms = [state.userQuery];
  return { searchTerms: terms, attempt: state.attempt + 1 };
}


