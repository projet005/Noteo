interface StatCardProps {
  label: string;
  value: string;
  sub?: string;
  accent?: boolean;
}

export default function StatCard({ label, value, sub, accent = false }: StatCardProps) {
  return (
    <div className="card p-5">
      <p className="text-xs font-medium tracking-wide text-mut">{label}</p>
      <p
        className={`mt-2 font-display text-3xl font-bold tabular-nums ${
          accent ? 'text-accent' : 'text-fg'
        }`}
      >
        {value}
      </p>
      {sub && <p className="mt-1.5 text-xs text-mut">{sub}</p>}
    </div>
  );
}
