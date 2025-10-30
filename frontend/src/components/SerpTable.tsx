type Item = { rank: number; title: string; url: string; snippet?: string };

export function SerpTable({ items }: { items: Item[] }) {
  if (!items?.length) return null;
  return (
    <div className="overflow-x-auto">
      <table className="min-w-full text-sm">
        <thead>
          <tr className="text-left text-gray-600">
            <th className="py-2 pr-4">Rank</th>
            <th className="py-2 pr-4">Title</th>
            <th className="py-2 pr-4">URL</th>
            <th className="py-2">Snippet</th>
          </tr>
        </thead>
        <tbody>
          {items.map(r => (
            <tr key={r.url} className="border-t">
              <td className="py-2 pr-4 align-top">{r.rank}</td>
              <td className="py-2 pr-4 align-top font-medium">{r.title}</td>
              <td className="py-2 pr-4 align-top break-all">
                <a className="text-blue-600 hover:underline" href={r.url} target="_blank" rel="noreferrer">{r.url}</a>
              </td>
              <td className="py-2 align-top text-gray-700">{r.snippet}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}


