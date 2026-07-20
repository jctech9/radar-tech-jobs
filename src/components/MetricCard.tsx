interface MetricCardProps {
  label: string;
  value: string;
  detail: string;
  accent?: 'cyan' | 'lime' | 'amber';
}

export function MetricCard({ label, value, detail, accent = 'cyan' }: MetricCardProps) {
  return (
    <article className={`metric-card metric-card--${accent}`}>
      <p>{label}</p>
      <strong>{value}</strong>
      <span>{detail}</span>
    </article>
  );
}
