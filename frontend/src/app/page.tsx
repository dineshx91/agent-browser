"use client";
import { useState } from 'react';
import { QualityBadge } from '@/components/QualityBadge';
import { SourcesList } from '@/components/SourcesList';
import { SerpTable } from '@/components/SerpTable';

type AgentResponse = {
  searchTerms: string[];
  serp: { rank: number; title: string; url: string; snippet?: string }[];
  selectedUrls: string[];
  quality?: { score: number; reason: string };
  synthesis?: string;
  meta: { duration_ms: number };
};

export default function Home() {
  const [query, setQuery] = useState('');
  const [k, setK] = useState(10);
  const [lang, setLang] = useState('en');
  const [maxAttempts, setMaxAttempts] = useState(3);
  const [quality, setQuality] = useState(0.65);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<AgentResponse | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setData(null);
    if (!query.trim()) {
      setError('Please enter a query');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('http://localhost:4000/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query, k, lang, max_attempts: maxAttempts, quality }),
      });
      if (!res.ok) throw new Error(await res.text());
      const json = (await res.json()) as AgentResponse;
      setData(json);
    } catch (err: any) {
      setError(err?.message || 'Request failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen py-10">
      <div className="max-w-4xl mx-auto px-4">
        <h1 className="text-2xl font-semibold mb-6">Agent Research</h1>

        <form onSubmit={onSubmit} className="bg-white rounded-lg shadow p-4 space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Query</label>
            <input
              value={query}
              onChange={e => setQuery(e.target.value)}
              className="w-full border rounded px-3 py-2"
              placeholder="What do you want to research?"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">k</label>
              <input type="number" min={1} max={20} value={k} onChange={e => setK(Number(e.target.value))} className="w-full border rounded px-3 py-2" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">lang</label>
              <input value={lang} onChange={e => setLang(e.target.value)} className="w-full border rounded px-3 py-2" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">max_attempts</label>
              <input type="number" min={1} max={5} value={maxAttempts} onChange={e => setMaxAttempts(Number(e.target.value))} className="w-full border rounded px-3 py-2" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">quality threshold</label>
              <input type="number" step="0.05" min={0} max={1} value={quality} onChange={e => setQuality(Number(e.target.value))} className="w-full border rounded px-3 py-2" />
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button disabled={loading} className="px-4 py-2 rounded bg-black text-white disabled:opacity-60">{loading ? 'Running…' : 'Run Agent'}</button>
            {error ? <span className="text-red-600 text-sm">{error}</span> : null}
          </div>
        </form>

        {data ? (
          <div className="mt-8 space-y-6">
            <div className="flex items-center justify-between">
              <QualityBadge score={data.quality?.score} reason={data.quality?.reason} />
              <span className="text-sm text-gray-600">{(data.meta?.duration_ms ?? 0)} ms</span>
            </div>

            {data.synthesis ? (
              <section className="bg-white rounded-lg shadow p-4">
                <h2 className="font-semibold mb-2">Synthesis</h2>
                <pre className="whitespace-pre-wrap text-sm">{data.synthesis}</pre>
              </section>
            ) : null}

            <section className="bg-white rounded-lg shadow p-4">
              <h2 className="font-semibold mb-2">Sources</h2>
              <SourcesList urls={data.selectedUrls} />
            </section>

            <section className="bg-white rounded-lg shadow p-4">
              <h2 className="font-semibold mb-2">SERP</h2>
              <SerpTable items={data.serp} />
            </section>
          </div>
        ) : null}
      </div>
    </main>
  );
}


