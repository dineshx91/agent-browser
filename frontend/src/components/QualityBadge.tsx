export function QualityBadge({ score, reason }: { score?: number; reason?: string }) {
  const pct = typeof score === 'number' ? (score * 100).toFixed(0) : '—';
  const color = !score ? 'bg-gray-200 text-gray-800' : score >= 0.7 ? 'bg-green-100 text-green-800' : score >= 0.5 ? 'bg-yellow-100 text-yellow-800' : 'bg-red-100 text-red-800';
  return (
    <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-sm ${color}`}>
      <span>Quality: {pct}%</span>
      {reason ? <span className="hidden sm:inline text-xs opacity-80">{reason}</span> : null}
    </div>
  );
}


