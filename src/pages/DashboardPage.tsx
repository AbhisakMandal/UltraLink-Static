import { useCallback, useEffect, useState } from "react";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  UltrasonicHeroMotif,
  UltrasonicPathGraphic,
} from "../components/UltrasonicGraphics";
import {
  STANDALONE_PROTOCOL_DEFAULTS,
  type AnalyticsSummary,
  type ErrorAnalysisData,
  type SystemEventRecord,
  type TrendsData,
} from "../services/staticProtocol";
import {
  computeAnalyticsSummary,
  computeErrorAnalysis,
  computeTrends,
  listSystemEvents,
  subscribeStore,
} from "../services/staticStore";
import type { ModuleKey } from "../types/navigation";
import type { SystemSnapshot } from "../types/system";
import { formatFrequency } from "../utils/format";

interface DashboardPageProps {
  snapshot: SystemSnapshot;
  onNavigate: (key: ModuleKey) => void;
}

export function DashboardPage({ snapshot, onNavigate }: DashboardPageProps) {
  const protocol = snapshot.config?.protocol ?? STANDALONE_PROTOCOL_DEFAULTS;
  const hwConnected = false;
  const hwIsMock = false;

  const [origin, setOrigin] = useState("");
  const [summary, setSummary] = useState<AnalyticsSummary>(() => computeAnalyticsSummary());
  const [errStats, setErrStats] = useState<ErrorAnalysisData>(() => computeErrorAnalysis());
  const [trends, setTrends] = useState<TrendsData>(() => computeTrends());
  const [events, setEvents] = useState<SystemEventRecord[]>(() => listSystemEvents(6));

  const loadAnalytics = useCallback(() => {
    setSummary(computeAnalyticsSummary(origin || undefined));
    setErrStats(computeErrorAnalysis(origin || undefined));
    setTrends(computeTrends(origin || undefined));
    setEvents(listSystemEvents(6));
  }, [origin]);

  useEffect(() => {
    loadAnalytics();
    return subscribeStore(loadAnalytics);
  }, [loadAnalytics]);

  const txState = "Simulation ready";
  const rxState = "Passive (sim only)";
  const carrierLabel = formatFrequency(protocol.carrier_frequency_hz);

  return (
    <div className="space-y-10 pt-4 sm:pt-7">
      {/* Expressive Editorial Hero with subtle harmonic waveform motif */}
      <header className="ul-stagger-1 ul-hero-backdrop relative grid items-center gap-6 rounded-[24px] py-2 lg:grid-cols-[1fr_340px]">
        <div className="max-w-2xl">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-ul-border bg-ul-surface px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-ul-accent">
            <span className="h-1.5 w-1.5 rounded-full bg-ul-accent" />
            <span>{hwConnected ? (hwIsMock ? "Mock serial" : "Hardware active") : "SIMULATED"}</span>
          </div>
          <h1 className="text-[40px] font-light leading-[1.06] tracking-[-0.04em] text-[var(--ul-text-primary)] sm:text-[52px]">
            Welcome to{" "}
            <span className="font-bold tracking-[-0.045em]">UltraLink</span>
            <span className="font-bold text-ul-accent">.</span>
          </h1>
          <p className="mt-3.5 text-[16px] font-normal leading-relaxed text-[var(--ul-text-secondary)]">
            Your <span className="font-medium text-[var(--ul-text-primary)]">one-way</span>{" "}
            ultrasonic text communication workspace — nominal{" "}
            <span className="font-mono text-[14px] font-medium text-ul-accent">
              {carrierLabel}
            </span>{" "}
            OOK carrier.
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate("live-messaging")}
              className="ul-btn-pill inline-flex items-center gap-2 rounded-full bg-ul-cta px-5 py-2.5 text-[13px] font-semibold text-ul-cta-ink"
            >
              Compose message
              <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} />
            </button>
            <button
              type="button"
              onClick={() => onNavigate("hardware-config")}
              className="ul-btn-pill inline-flex items-center gap-2 rounded-full border border-ul-border-strong bg-ul-surface px-5 py-2.5 text-[13px] font-medium text-[var(--ul-text-primary)] hover:bg-ul-wash"
            >
              Hardware configuration
            </button>
          </div>
        </div>

        <div className="hidden flex-col items-end gap-2 lg:flex">
          <div className="w-full rounded-2xl border border-ul-border bg-ul-well/75 px-4 py-3">
            <div className="mb-1 flex items-center justify-between font-mono text-[10px] text-[var(--ul-text-muted)]">
              <span>CARRIER ENVELOPE</span>
              <span className="font-medium text-ul-accent">{carrierLabel}</span>
            </div>
            <UltrasonicHeroMotif />
            <div className="mt-1 flex items-center justify-between font-mono text-[10px] text-[var(--ul-text-muted)]">
              <span>PREAMBLE · SYNC</span>
              <span>CRC-16/CCITT-FALSE</span>
            </div>
          </div>
        </div>
      </header>

      {/* Signature TX -> Ultrasonic Channel -> RX Illustration */}
      <UltrasonicPathGraphic
        txState={txState}
        rxState={rxState}
        carrierLabel={carrierLabel}
        hwConnected={hwConnected}
        hwIsMock={hwIsMock}
      />

      {/* Refined Editorial Metrics Strip with deliberate weight & accent hierarchy */}
      <section aria-label="Workspace statistics" className="ul-stagger-3">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="h-3 w-[2px] rounded-full bg-ul-accent" aria-hidden="true" />
            <h2 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--ul-text-secondary)]">
              Overview
            </h2>
          </div>
          <select
            aria-label="Filter dashboard origin"
            value={origin}
            onChange={(e) => setOrigin(e.target.value)}
            className="rounded-full border border-ul-border bg-ul-surface px-3.5 py-1 text-[12px] font-medium text-[var(--ul-text-secondary)] focus:border-ul-accent focus:outline-none"
          >
            <option value="">All origins</option>
            <option value="SIMULATED">Simulated</option>
            <option value="MOCK">Mock</option>
            <option value="HARDWARE">Hardware</option>
          </select>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              label: "Messages & runs",
              value: String(summary.total_experiments),
              hint: `${summary.successful_experiments} completed · ${summary.failed_experiments} failed`,
              accent: false,
            },
            {
              label: "Packets recorded",
              value: String(errStats.total_packets),
              hint: `${errStats.crc_valid_count} verified`,
              accent: errStats.total_packets > 0,
            },
            {
              label: "CRC failures",
              value: String(errStats.crc_invalid_count),
              hint:
                errStats.packet_loss_rate !== null
                  ? `${(errStats.packet_loss_rate * 100).toFixed(1)}% failed`
                  : "No errors recorded",
              accent: false,
            },
            {
              label: "Demo storage",
              value: "Browser",
              hint: "SIMULATED · localStorage",
              accent: true,
            },
          ].map((item) => (
            <div
              key={item.label}
              className="group border-t border-ul-border pt-4 transition-colors hover:border-ul-accent/60"
            >
              <div className="text-[12px] font-medium text-[var(--ul-text-secondary)]">
                {item.label}
              </div>
              <div
                className={`mt-2 font-sans text-[32px] font-semibold leading-none tracking-[-0.035em] tabular-nums ${
                  item.accent ? "text-ul-accent" : "text-[var(--ul-text-primary)]"
                }`}
              >
                {item.value}
              </div>
              <div className="mt-2 font-mono text-[11px] text-[var(--ul-text-muted)]">
                {item.hint}
              </div>
            </div>
          ))}
        </div>

        <p className="mt-5 text-[12px] text-[var(--ul-text-muted)]">
          Showing mathematically generated <span className="font-mono font-medium text-ul-accent">SIMULATED</span>{" "}
          demonstration data stored locally in your browser. Physical hardware telemetry is unavailable.
        </p>
        {summary.is_empty && (
          <p className="mt-2 text-[13px] text-[var(--ul-text-muted)]">
            No records for origin filter{" "}
            <span className="font-mono font-medium text-[var(--ul-text-secondary)]">
              {summary.filtered_origin}
            </span>
            .
          </p>
        )}
      </section>

      {/* Activity Chart & Editorial Event List */}
      <div className="ul-stagger-4 grid gap-6 lg:grid-cols-[1.48fr_1fr]">
        <section className="ul-surface rounded-[22px] p-6">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-[15px] font-semibold tracking-[-0.015em] text-[var(--ul-text-primary)]">
                Communication activity
              </h2>
              <p className="mt-0.5 text-[12px] text-[var(--ul-text-muted)]">
                Unsmoothed bit-error trend across browser-simulated runs
              </p>
            </div>
            <span className="rounded-full bg-ul-well px-2.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.06em] text-[var(--ul-text-secondary)]">
              {trends.filtered_origin}
            </span>
          </div>

          {trends.points.length === 0 ? (
            <div className="ul-well flex h-56 flex-col items-center justify-center gap-2 rounded-2xl px-6 text-center">
              <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-ul-accent">
                Awaiting data
              </div>
              <p className="max-w-xs text-[13px] text-[var(--ul-text-muted)]">
                Run an experiment to see unsmoothed activity trends.
              </p>
            </div>
          ) : (
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trends.points}>
                  <defs>
                    <linearGradient id="ulLavFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="rgb(var(--ul-accent))" stopOpacity={0.22} />
                      <stop offset="100%" stopColor="rgb(var(--ul-accent))" stopOpacity={0.01} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgb(var(--ul-border))" vertical={false} />
                  <XAxis
                    dataKey="id"
                    stroke="var(--ul-text-muted)"
                    tickLine={false}
                    axisLine={false}
                    tick={{ fontSize: 11 }}
                  />
                  <YAxis
                    stroke="var(--ul-text-muted)"
                    tickLine={false}
                    axisLine={false}
                    tick={{ fontSize: 11 }}
                  />
                  <Tooltip />
                  <Area
                    type="monotone"
                    dataKey="avg_ber"
                    stroke="rgb(var(--ul-accent))"
                    strokeWidth={2}
                    fill="url(#ulLavFill)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        <section className="ul-surface rounded-[22px] p-6">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-[15px] font-semibold tracking-[-0.015em] text-[var(--ul-text-primary)]">
                Recent events
              </h2>
              <p className="mt-0.5 text-[12px] text-[var(--ul-text-muted)]">
                Latest system & packet logs
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate("data-logger")}
              className="inline-flex items-center gap-1 rounded-full bg-ul-pill px-3 py-1 text-[11px] font-semibold text-ul-accent transition-opacity hover:opacity-85"
            >
              View logs
              <ArrowUpRight className="h-3 w-3" />
            </button>
          </div>

          {events.length === 0 ? (
            <div className="ul-well flex h-56 flex-col items-center justify-center gap-2 rounded-2xl px-6 text-center">
              <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--ul-text-muted)]">
                Idle log
              </div>
              <p className="text-[13px] text-[var(--ul-text-muted)]">
                No events recorded yet.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-ul-border">
              {events.map((ev) => (
                <li key={ev.id} className="py-3 first:pt-1 last:pb-0">
                  <div className="flex items-center justify-between gap-2 text-[10px] text-[var(--ul-text-muted)]">
                    <span className="font-mono font-semibold uppercase tracking-[0.06em] text-ul-accent">
                      {ev.category}
                    </span>
                    <span className="font-mono">{ev.data_origin}</span>
                  </div>
                  <p className="mt-1 text-[13px] text-[var(--ul-text-secondary)]">
                    {ev.message}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
