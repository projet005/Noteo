interface ChartTooltipProps {
  active?: boolean;
  payload?: ReadonlyArray<{ value?: number | string; name?: string }>;
  label?: string | number;
  suffix?: string;
}

/** Infobulle Recharts stylée selon le design system Noteo. */
export default function ChartTooltip({ active, payload, label, suffix = '' }: ChartTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="rounded-xl border border-line/90 bg-elevated/90 px-3.5 py-2.5 shadow-soft backdrop-blur-xl">
      <p className="text-xs font-medium text-mut">{label}</p>
      {payload.map((entry, index) => (
        <p key={index} className="mt-0.5 text-sm font-semibold tabular-nums text-fg">
          {entry.name}
          {' · '}
          {typeof entry.value === 'number' ? entry.value.toFixed(2) : entry.value}
          {suffix}
        </p>
      ))}
    </div>
  );
}
