export function BarChart({ title, items }: { title: string; items: { label: string; value: number }[] }) {
  const max = Math.max(1, ...items.map((item) => item.value));
  const height = Math.max(36, items.length * 36);
  return (
    <figure className="panel p-5">
      <figcaption className="font-serif text-2xl">{title}</figcaption>
      {items.length === 0 ? (
        <p className="mt-3 text-sm text-muted">No rows yet.</p>
      ) : (
        <>
          <svg role="img" aria-label={title} viewBox={`0 0 360 ${height}`} className="mt-4 h-auto w-full">
            {items.map((item, index) => {
              const width = Math.max(2, (item.value / max) * 180);
              return (
                <g key={item.label} transform={`translate(0 ${index * 36})`}>
                  <text x="0" y="18" fill="var(--foreground)" fontSize="13">
                    {item.label}
                  </text>
                  <rect x="110" y="6" width={width} height="16" fill="var(--accent)" />
                  <text x={118 + width} y="18" fill="var(--muted)" fontSize="13">
                    {item.value}
                  </text>
                </g>
              );
            })}
          </svg>
          <ul className="mt-3 space-y-1 text-sm text-muted">
            {items.map((item) => (
              <li key={item.label}>
                {item.label}: {item.value}
              </li>
            ))}
          </ul>
        </>
      )}
    </figure>
  );
}
