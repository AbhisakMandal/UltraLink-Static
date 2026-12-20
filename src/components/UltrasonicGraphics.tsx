import { useId } from "react";

/**
 * Restrained geometric ultrasonic waveform motif tucked beside editorial headings.
 * Represents a nominal 40 kHz modulated burst envelope purely as visual character.
 */
export function UltrasonicHeroMotif({ className = "" }: { className?: string }) {
  const gradId = useId();
  // Smooth damped sine wave inside 320x96 viewBox
  const wavePath = (() => {
    const pts: string[] = [];
    for (let x = 0; x <= 320; x += 2) {
      const t = x / 320;
      const env = Math.sin(Math.PI * t) ** 1.35 * (0.55 + 0.45 * Math.cos((t - 0.5) * 14));
      const y = 48 - Math.sin(t * Math.PI * 22) * env * 28;
      pts.push(`${x === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`);
    }
    return pts.join(" ");
  })();

  const envTop = (() => {
    const pts: string[] = [];
    for (let x = 0; x <= 320; x += 6) {
      const t = x / 320;
      const env = Math.sin(Math.PI * t) ** 1.35 * 29;
      pts.push(`${x === 0 ? "M" : "L"}${x.toFixed(1)},${(48 - env).toFixed(1)}`);
    }
    return pts.join(" ");
  })();

  const envBot = (() => {
    const pts: string[] = [];
    for (let x = 0; x <= 320; x += 6) {
      const t = x / 320;
      const env = Math.sin(Math.PI * t) ** 1.35 * 29;
      pts.push(`${x === 0 ? "M" : "L"}${x.toFixed(1)},${(48 + env).toFixed(1)}`);
    }
    return pts.join(" ");
  })();

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none select-none overflow-hidden ${className}`}
    >
      <svg viewBox="0 0 320 96" className="h-24 w-full" preserveAspectRatio="xMidYMid meet">
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="rgb(var(--ul-accent))" stopOpacity="0" />
            <stop offset="28%" stopColor="rgb(var(--ul-accent))" stopOpacity="0.6" />
            <stop offset="72%" stopColor="rgb(var(--ul-accent))" stopOpacity="0.5" />
            <stop offset="100%" stopColor="rgb(var(--ul-accent))" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Fine datum axis & subtle vertical ticks */}
        <line
          x1="0"
          y1="48"
          x2="320"
          y2="48"
          stroke="rgb(var(--ul-border-strong))"
          strokeWidth="0.75"
          strokeDasharray="2 5"
        />
        {[40, 80, 120, 160, 200, 240, 280].map((tickX) => (
          <line
            key={tickX}
            x1={tickX}
            y1="44"
            x2={tickX}
            y2="52"
            stroke="rgb(var(--ul-border-strong))"
            strokeWidth="0.75"
          />
        ))}

        {/* Delicate dashed carrier envelope */}
        <path
          d={envTop}
          fill="none"
          stroke="rgb(var(--ul-accent))"
          strokeOpacity="0.18"
          strokeWidth="1"
          strokeDasharray="3 4"
        />
        <path
          d={envBot}
          fill="none"
          stroke="rgb(var(--ul-accent))"
          strokeOpacity="0.18"
          strokeWidth="1"
          strokeDasharray="3 4"
        />

        {/* Harmonic carrier trace */}
        <path
          d={wavePath}
          fill="none"
          stroke={`url(#${gradId})`}
          strokeWidth="1.4"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}

interface UltrasonicPathGraphicProps {
  txState: string;
  rxState: string;
  carrierLabel: string;
  hwConnected: boolean;
  hwIsMock: boolean;
}

/**
 * Signature Dashboard graphic: Transmitter -> Ultrasonic Channel -> Receiver.
 * Strictly unidirectional: a muted lavender signal pulse travels TX -> RX and
 * dissolves before the receiver so no return ACK or receipt is ever implied.
 */
export function UltrasonicPathGraphic({
  txState,
  rxState,
  carrierLabel,
  hwConnected,
  hwIsMock,
}: UltrasonicPathGraphicProps) {
  const waveGradId = useId();
  const clipId = useId();

  // Build repeating OOK-modulated sine strip (width 520 + 80px left buffer for seamless TX->RX drift)
  const buildWave = (amp: number, freq: number, phaseOffset: number, bursts: boolean) => {
    const pts: string[] = [];
    for (let x = -80; x <= 600; x += 2.5) {
      const t = x / 80;
      const smoothEnv = bursts
        ? 0.22 + 0.78 * Math.pow(0.5 + 0.5 * Math.sin((x / 160) * Math.PI * 2), 2.1)
        : 1;
      const y = 36 - Math.sin(t * Math.PI * freq + phaseOffset) * amp * smoothEnv;
      pts.push(`${x === -80 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`);
    }
    return pts.join(" ");
  };

  const carrierWave = buildWave(19, 10, 0, true);
  const ghostWave = buildWave(10, 5, 1.1, false);

  const txDotColor = hwConnected
    ? hwIsMock
      ? "var(--ul-warn)"
      : "var(--ul-ok)"
    : "rgb(var(--ul-accent))";
  const rxDotColor = hwConnected
    ? hwIsMock
      ? "var(--ul-warn)"
      : "var(--ul-ok)"
    : "var(--ul-text-muted)";

  return (
    <section
      aria-label="One-Way Communication Path"
      className="ul-surface ul-stagger-2 relative overflow-hidden rounded-[22px] p-5 sm:p-7"
    >
      {/* Fine corner crosshair accents */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute left-3 top-3 h-2 w-2 border-l border-t border-ul-border-strong opacity-65"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute right-3 top-3 h-2 w-2 border-r border-t border-ul-border-strong opacity-65"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-3 left-3 h-2 w-2 border-b border-l border-ul-border-strong opacity-65"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-3 right-3 h-2 w-2 border-b border-r border-ul-border-strong opacity-65"
      />

      {/* Top technical rail */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2 border-b border-ul-border pb-3.5">
        <div className="flex items-center gap-2.5">
          <span className="h-1.5 w-1.5 rounded-full bg-ul-accent" />
          <h2 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--ul-text-secondary)]">
            One-Way Communication Path
          </h2>
        </div>
        <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] text-[var(--ul-text-muted)]">
          <span className="font-medium text-ul-accent">{carrierLabel}</span>
          <span aria-hidden="true">·</span>
          <span>OOK</span>
          <span aria-hidden="true">·</span>
          <span>NO RETURN ACK</span>
        </div>
      </div>

      {/* Signature 3-stage graphic */}
      <div className="grid items-center gap-6 md:grid-cols-[198px_1fr_228px]">
        {/* TX Node */}
        <div className="flex items-center gap-3.5">
          <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-ul-border bg-ul-well">
            <svg viewBox="0 0 48 48" className="h-10 w-10" aria-hidden="true">
              <circle
                cx="24"
                cy="24"
                r="16"
                fill="none"
                stroke="rgb(var(--ul-accent))"
                strokeOpacity="0.22"
                strokeWidth="1"
              />
              <circle
                cx="24"
                cy="24"
                r="10"
                fill="none"
                stroke="rgb(var(--ul-accent))"
                strokeOpacity="0.48"
                strokeWidth="1.25"
                className="ul-tx-core-ring"
              />
              <circle cx="24" cy="24" r="3.4" fill={txDotColor} />
            </svg>
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-[14px] font-semibold tracking-[-0.01em] text-[var(--ul-text-primary)]">
                Transmitter
              </span>
              <span className="whitespace-nowrap rounded bg-ul-pill px-1.5 py-0.5 font-mono text-[10px] font-semibold text-ul-accent">
                TX
              </span>
            </div>
            <div className="mt-0.5 text-[12px] text-[var(--ul-text-secondary)]">{txState}</div>
            <div className="mt-0.5 font-mono text-[10px] text-[var(--ul-text-muted)]">
              Max 64 B / frame
            </div>
          </div>
        </div>

        {/* Center Ultrasonic Wave Channel */}
        <div className="ul-well relative overflow-hidden rounded-2xl px-3 py-2.5">
          <svg
            viewBox="0 0 520 72"
            className="h-[72px] w-full"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id={waveGradId} x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="rgb(var(--ul-accent))" stopOpacity="0.18" />
                <stop offset="16%" stopColor="rgb(var(--ul-accent))" stopOpacity="0.72" />
                <stop offset="68%" stopColor="rgb(var(--ul-accent))" stopOpacity="0.52" />
                <stop offset="86%" stopColor="rgb(var(--ul-accent))" stopOpacity="0.14" />
                <stop offset="100%" stopColor="rgb(var(--ul-accent))" stopOpacity="0.03" />
              </linearGradient>
              <clipPath id={clipId}>
                <rect x="0" y="0" width="520" height="72" />
              </clipPath>
            </defs>

            {/* Hairline ruler grid */}
            <line
              x1="0"
              y1="36"
              x2="520"
              y2="36"
              stroke="rgb(var(--ul-border-strong))"
              strokeWidth="0.8"
              strokeDasharray="3 5"
            />
            {[65, 130, 195, 260, 325, 390, 455].map((x) => (
              <line
                key={x}
                x1={x}
                y1="31"
                x2={x}
                y2="41"
                stroke="rgb(var(--ul-border-strong))"
                strokeWidth="0.7"
                strokeOpacity="0.75"
              />
            ))}

            {/* Animated carrier waves drifting strictly left -> right (negative shift? No, translateX moves envelope nicely) */}
            <g clipPath={`url(#${clipId})`}>
              <path
                d={ghostWave}
                fill="none"
                stroke="rgb(var(--ul-border-strong))"
                strokeOpacity="0.45"
                strokeWidth="1"
              />
              <g className="ul-wave-drift">
                <path
                  d={carrierWave}
                  fill="none"
                  stroke={`url(#${waveGradId})`}
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
              </g>
            </g>

            {/* Subtle directional chevrons */}
            {[160, 260, 360].map((cx) => (
              <path
                key={cx}
                d={`M${cx - 3},32 L${cx + 1.5},36 L${cx - 3},40`}
                fill="none"
                stroke="rgb(var(--ul-text-muted))"
                strokeOpacity="0.55"
                strokeWidth="1.1"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ))}
          </svg>

          {/* Single restrained lavender pulse traveling strictly TX -> RX and fading BEFORE RX */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-4 top-1/2 -translate-y-1/2 overflow-hidden"
          >
            <div className="ul-pulse-lane flex items-center">
              <span
                className="h-[1.5px] w-12 rounded-full"
                style={{
                  background:
                    "linear-gradient(90deg, transparent 0%, rgb(var(--ul-accent)) 85%)",
                }}
              />
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: "rgb(var(--ul-accent))" }}
              />
            </div>
          </div>

          <div className="mt-1 flex items-center justify-between px-1 font-mono text-[10px] text-[var(--ul-text-muted)]">
            <span>Acoustic medium (air)</span>
            <span className="font-medium text-[var(--ul-text-secondary)]">
              Ultrasonic Channel →
            </span>
            <span>Unidirectional</span>
          </div>
        </div>

        {/* Passive RX Node (zero outgoing arrows / no ACK) */}
        <div className="flex items-center gap-3.5 md:flex-row-reverse md:text-right">
          <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-ul-border bg-ul-well">
            <svg viewBox="0 0 48 48" className="h-10 w-10" aria-hidden="true">
              {/* Passive curved listening aperture */}
              <path
                d="M28,11 A13,13 0 0,0 28,37"
                fill="none"
                stroke={hwConnected ? "var(--ul-ok)" : "var(--ul-text-muted)"}
                strokeOpacity={hwConnected ? "0.7" : "0.55"}
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeDasharray={hwConnected ? undefined : "3 3"}
              />
              <path
                d="M32,16 A8,8 0 0,0 32,32"
                fill="none"
                stroke={hwConnected ? "var(--ul-ok)" : "var(--ul-text-muted)"}
                strokeOpacity={hwConnected ? "0.45" : "0.35"}
                strokeWidth="1.15"
                strokeLinecap="round"
              />
              <circle cx="29" cy="24" r="2.8" fill={rxDotColor} />
            </svg>
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 md:justify-end">
              <span className="whitespace-nowrap rounded bg-ul-wash px-1.5 py-0.5 font-mono text-[10px] font-medium text-[var(--ul-text-muted)]">
                RX · PASSIVE
              </span>
              <span className="text-[14px] font-semibold tracking-[-0.01em] text-[var(--ul-text-primary)]">
                Receiver
              </span>
            </div>
            <div className="mt-0.5 text-[12px] text-[var(--ul-text-secondary)]">{rxState}</div>
            <div className="mt-0.5 font-mono text-[10px] text-[var(--ul-text-muted)]">
              No ACK channel
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/**
 * Animated 64-byte capacity bar with proportional fragment segments for Live Messaging.
 */
export function PacketCapacityMeter({
  byteCount,
  limit = 64,
  packetCount,
}: {
  byteCount: number;
  limit?: number;
  packetCount: number;
}) {
  const over = byteCount > limit;
  const segments = Math.max(1, Math.min(packetCount, 8));
  const fillPct = Math.min(100, (byteCount / limit) * 100);

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-[11px] tabular-nums">
        <span className="font-medium text-[var(--ul-text-secondary)]">
          Hardware frame capacity{" "}
          <span className="font-mono font-semibold text-ul-accent">
            {byteCount} / {limit} B
          </span>
        </span>
        <span
          className="font-mono text-[10px] font-semibold uppercase tracking-[0.06em]"
          style={{ color: over ? "var(--ul-warn)" : "var(--ul-text-muted)" }}
        >
          {over ? `Fragmented ×${packetCount}` : `${Math.round(fillPct)}% of 1 packet`}
        </span>
      </div>
      <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-ul-wash">
        {!over ? (
          <div
            className="h-full rounded-full transition-[width,background-color] duration-300 ease-out"
            style={{
              width: `${fillPct}%`,
              backgroundColor: "rgb(var(--ul-accent))",
            }}
          />
        ) : (
          <div className="flex h-full w-full gap-1">
            {Array.from({ length: segments }).map((_, i) => (
              <div
                key={i}
                className="h-full flex-1 rounded-full transition-opacity duration-300"
                style={{
                  backgroundColor:
                    i === segments - 1 ? "var(--ul-warn)" : "rgb(var(--ul-accent))",
                  opacity: i === segments - 1 ? 0.85 : 0.65 + (i % 2) * 0.2,
                }}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * Proportional visual representation of the Phase 2 wire packet format.
 */
export function PacketFrameDiagram({
  payloadBytes,
  sequence,
  crcHex,
}: {
  payloadBytes: number;
  sequence: number;
  crcHex: string;
}) {
  const fields = [
    { label: "PREAMBLE", meta: "4 B", weight: 1.4, accent: false },
    { label: "SYNC", meta: "2 B", weight: 1.0, accent: false },
    { label: "LEN", meta: "2 B", weight: 0.9, accent: false },
    { label: "SEQ", meta: `#${sequence}`, weight: 0.9, accent: true },
    { label: "PAYLOAD", meta: `${payloadBytes} B`, weight: Math.max(2.2, Math.min(4.5, payloadBytes / 10)), accent: true },
    { label: "CRC-16", meta: crcHex, weight: 1.5, accent: true },
  ];

  return (
    <div aria-label="Phase 2 packet frame structure" className="ul-well rounded-xl p-3">
      <div className="mb-2 flex items-center justify-between text-[10px] font-semibold uppercase tracking-[0.1em] text-[var(--ul-text-muted)]">
        <span>Wire frame structure</span>
        <span className="font-mono font-medium normal-case tracking-normal">
          11 B overhead + {payloadBytes} B payload
        </span>
      </div>
      <div className="flex flex-wrap gap-1.5 sm:flex-nowrap">
        {fields.map((f) => (
          <div
            key={f.label}
            style={{ flexGrow: f.weight }}
            className={`min-w-[62px] rounded-lg border px-2 py-1.5 transition-colors ${
              f.accent
                ? "border-ul-accent/25 bg-ul-pill/70"
                : "border-ul-border bg-ul-surface"
            }`}
          >
            <div className="text-[9px] font-semibold tracking-[0.08em] text-[var(--ul-text-muted)]">
              {f.label}
            </div>
            <div
              className={`mt-0.5 truncate font-mono text-[11px] font-semibold tabular-nums ${
                f.accent ? "text-ul-accent-strong" : "text-[var(--ul-text-secondary)]"
              }`}
            >
              {f.meta}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
