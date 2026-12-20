import type { ReactNode } from "react";

type BadgeTone = "info" | "success" | "warning" | "neutral" | "danger";

const DOT_COLOR: Record<BadgeTone, string> = {
  info: "bg-[rgb(var(--ul-accent))]",
  success: "bg-[var(--ul-ok)]",
  warning: "bg-[var(--ul-warn)]",
  neutral: "bg-[var(--ul-text-muted)]",
  danger: "bg-[var(--ul-err)]",
};

interface StatusBadgeProps {
  tone?: BadgeTone;
  children: ReactNode;
  mono?: boolean;
}

export function StatusBadge({ tone = "neutral", children }: StatusBadgeProps) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-ul-border bg-ul-surface px-2.5 py-0.5 text-[11px] font-medium text-[var(--ul-text-secondary)] whitespace-nowrap">
      <span className={`h-1.5 w-1.5 rounded-full ${DOT_COLOR[tone]}`} />
      <span>{children}</span>
    </span>
  );
}
