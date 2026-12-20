import { useCallback, useEffect, useState } from "react";
import { Download, RefreshCw } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { MetricCard } from "../components/MetricCard";
import { StatusBadge } from "../components/StatusBadge";
import type { ErrorAnalysisData } from "../services/staticProtocol";
import {
  computeErrorAnalysis,
  exportAnalyticsJson,
  subscribeStore,
} from "../services/staticStore";
import type { SystemSnapshot } from "../types/system";

interface ErrorAnalysisPageProps {
  snapshot: SystemSnapshot;
}

export function ErrorAnalysisPage(_props: ErrorAnalysisPageProps) {
  const [origin, setOrigin] = useState("");
  const [data, setData] = useState<ErrorAnalysisData>(() => computeErrorAnalysis());

  const load = useCallback(() => {
    setData(computeErrorAnalysis(origin || undefined));
  }, [origin]);

  useEffect(() => {
    load();
    return subscribeStore(load);
  }, [load]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-navy-700 bg-navy-900/70 p-4">
        <div>
          <h2 className="text-sm font-semibold text-slate-100">Error Analysis (Unsmoothed)</h2>
          <p className="text-xs text-slate-400">{data.statistical_note}</p>
        </div>
        <div className="flex items-center gap-2">
          <StatusBadge tone="info">SIMULATED</StatusBadge>
          <select
            aria-label="Origin filter"
            value={origin}
            onChange={(e) => setOrigin(e.target.value)}
            className="rounded border border-navy-600 bg-navy-900 px-2 py-1.5 text-xs text-slate-100"
          >
            <option value="">All Origins</option>
            <option value="SIMULATED">SIMULATED</option>
            <option value="MOCK">MOCK</option>
            <option value="HARDWARE">HARDWARE</option>
          </select>
          <button
            type="button"
            onClick={() => exportAnalyticsJson(origin || undefined)}
            className="inline-flex items-center gap-1 rounded border border-navy-600 bg-navy-800 px-3 py-1.5 text-xs text-slate-200"
          >
            <Download className="h-3.5 w-3.5" /> JSON
          </button>
          <button
            type="button"
            onClick={load}
            className="inline-flex items-center gap-1 rounded border border-navy-600 bg-navy-800 px-3 py-1.5 text-xs text-slate-200"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Refresh
          </button>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="Aggregate BER"
          value={data.aggregate_ber === null ? "—" : data.aggregate_ber.toFixed(5)}
          subtitle={`${data.total_bit_errors} errs / ${data.total_transmitted_bits} bits`}
        />
        <MetricCard
          label="CRC Valid / Invalid"
          value={`${data.crc_valid_count} / ${data.crc_invalid_count}`}
          subtitle={`${data.total_packets} stored packets`}
        />
        <MetricCard
          label="Packet Success Rate"
          value={
            data.packet_success_rate === null
              ? "—"
              : `${(data.packet_success_rate * 100).toFixed(1)}%`
          }
          subtitle="Zero-denominator safe"
        />
        <MetricCard
          label="Packet Loss / Error"
          value={
            data.packet_loss_rate === null
              ? "—"
              : `${(data.packet_loss_rate * 100).toFixed(1)}%`
          }
          subtitle="CRC failure ratio"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-lg border border-navy-700 bg-navy-850 p-4">
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
            Raw BER vs SNR (dB)
          </h3>
          {data.ber_vs_snr_points.length === 0 ? (
            <p className="py-10 text-center text-xs text-slate-400">
              No BER points recorded yet.
            </p>
          ) : (
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <ScatterChart>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgb(var(--ul-border))" />
                  <XAxis dataKey="snr_db" name="SNR (dB)" stroke="var(--ul-text-muted)" tick={{ fontSize: 11 }} />
                  <YAxis dataKey="ber" name="BER" stroke="var(--ul-text-muted)" tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Scatter name="BER" data={data.ber_vs_snr_points} fill="rgb(var(--ul-accent))" />
                </ScatterChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="rounded-lg border border-navy-700 bg-navy-850 p-4">
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
            Modulation Avg BER Comparison
          </h3>
          {data.modulation_comparison.length === 0 ? (
            <p className="py-10 text-center text-xs text-slate-400">
              No modulation-tagged results recorded yet.
            </p>
          ) : (
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.modulation_comparison}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgb(var(--ul-border))" />
                  <XAxis dataKey="scheme" stroke="var(--ul-text-muted)" tick={{ fontSize: 11 }} />
                  <YAxis stroke="var(--ul-text-muted)" tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="avg_ber" fill="rgb(var(--ul-accent))" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {data.ber_vs_snr_points.some((p) => p.low_sample_warning) && (
        <div className="flex items-center gap-2 rounded border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-200">
          <StatusBadge tone="warning">LOW SAMPLE COUNT</StatusBadge>
          <span>
            One or more BER points used fewer than 1,000 transmitted bits and have coarse
            statistical resolution.
          </span>
        </div>
      )}
    </div>
  );
}
