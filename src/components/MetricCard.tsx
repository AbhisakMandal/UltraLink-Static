import { StatusBadge } from "./StatusBadge";

interface MetricCardProps {
  label: string;
  value: string;
  unit?: string;
  subtitle: string;
  badge?: string;
  badgeTone?: "info" | "success" | "warning" | "neutral" | "danger";
}

export function MetricCard({
  label,
  value,
  unit,
  subtitle,
  badge,
  badgeTone = "neutral",
}: MetricCardProps) {
  return (
    <div className="ul-card rounded-lg p-3.5 transition-colors hover:border-navy-600">
      <div className="flex items-center justify-between gap-2">
        <span className="truncate text-[11px] font-medium uppercase tracking-wider text-slate-400">
          {label}
        </span>
        {badge && <StatusBadge tone={badgeTone}>{badge}</StatusBadge>}
      </div>
      <div className="mt-2 flex items-baseline gap-1.5">
        <span className="font-mono text-xl font-semibold text-slate-100 tabular-nums">
          {value}
        </span>
        {unit && <span className="font-mono text-xs text-slate-400">{unit}</span>}
      </div>
      <p className="mt-1 text-[11px] leading-snug text-slate-400">{subtitle}</p>
    </div>
  );
}
