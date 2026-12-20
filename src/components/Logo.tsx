interface LogoProps {
  compact?: boolean;
}

export function Logo({ compact = false }: LogoProps) {
  if (compact) {
    return (
      <span
        aria-label="ultralink"
        className="select-none font-sans text-[19px] font-medium tracking-[-0.05em] text-[var(--ul-text-primary)]"
      >
        u<span className="text-ul-accent">.</span>
      </span>
    );
  }

  return (
    <span
      aria-label="ultralink"
      className="select-none font-sans text-[20px] font-medium tracking-[-0.04em] text-[var(--ul-text-primary)]"
    >
      ultra<span className="font-light text-[var(--ul-text-secondary)]">link</span>
      <span className="text-ul-accent">.</span>
    </span>
  );
}
