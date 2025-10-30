export function SourcesList({ urls }: { urls: string[] }) {
  if (!urls?.length) return null;
  return (
    <ol className="list-decimal ml-6 space-y-1">
      {urls.map((u, i) => (
        <li key={u} className="break-all">
          [{i + 1}] <a className="text-blue-600 hover:underline" href={u} target="_blank" rel="noreferrer">{u}</a>
        </li>
      ))}
    </ol>
  );
}


