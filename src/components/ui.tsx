import type { ReactNode } from "react";

interface PageHeaderProps {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}

export function PageHeader({ eyebrow, title, subtitle, actions }: PageHeaderProps) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4 pb-2">
      <div className="max-w-2xl">
        {eyebrow && (
          <div className="mb-2.5 inline-flex items-center gap-2 text-[12px] font-medium text-ul-accent">
            <span className="h-1.5 w-1.5 rounded-full bg-ul-accent" />
            <span>{eyebrow}</span>
          </div>
        )}
        <h1 className="text-[32px] font-normal leading-[1.12] tracking-[-0.03em] text-[var(--ul-text-primary)] sm:text-[38px]">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-2 text-[15px] font-light leading-relaxed text-[var(--ul-text-secondary)]">
            {subtitle}
          </p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

interface SurfaceProps {
  children: ReactNode;
  className?: string;
}

export function Surface({ children, className = "" }: SurfaceProps) {
  return <section className={`ul-surface rounded-2xl p-5 sm:p-6 ${className}`}>{children}</section>;
}

export function SectionHeading({
  title,
  meta,
}: {
  title: string;
  meta?: ReactNode;
}) {
  return (
    <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
      <h2 className="text-[14px] font-medium text-[var(--ul-text-primary)]">{title}</h2>
      {meta && <div className="text-[12px] text-[var(--ul-text-muted)]">{meta}</div>}
    </div>
  );
}

export function EmptyState({
  title,
  description,
}: {
  title: string;
  description?: string;
}) {
  return (
    <div className="py-10 text-center">
      <p className="text-[14px] font-normal text-[var(--ul-text-secondary)]">{title}</p>
      {description && (
        <p className="mx-auto mt-1.5 max-w-md text-[12px] text-[var(--ul-text-muted)]">
          {description}
        </p>
      )}
    </div>
  );
}

export function Notice({
  tone = "info",
  children,
}: {
  tone?: "info" | "success" | "warning" | "danger";
  children: ReactNode;
}) {
  const color =
    tone === "danger"
      ? "var(--ul-err)"
      : tone === "success"
        ? "var(--ul-ok)"
        : tone === "warning"
          ? "var(--ul-warn)"
          : "rgb(var(--ul-accent))";
  return (
    <div
      className="rounded-xl border border-ul-border bg-ul-surface px-4 py-3 text-[13px] leading-relaxed"
      style={{ color }}
    >
      {children}
    </div>
  );
}

export function StatCell({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <div className="border-t border-ul-border pt-3.5">
      <div className="text-[12px] text-[var(--ul-text-secondary)]">{label}</div>
      <div className="mt-1.5 text-[28px] font-light tracking-[-0.03em] text-[var(--ul-text-primary)] tabular-nums">
        {value}
      </div>
      {hint && <div className="mt-1 text-[12px] text-[var(--ul-text-muted)]">{hint}</div>}
    </div>
  );
}
