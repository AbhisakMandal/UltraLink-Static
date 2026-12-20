import { useCallback, useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { MetricCard } from "../components/MetricCard";
import { StatusBadge } from "../components/StatusBadge";
import type { PerformanceAnalysisData } from "../services/staticProtocol";
import { computePerformanceAnalysis, subscribeStore } from "../services/staticStore";
import type { SystemSnapshot } from "../types/system";

interface PerformanceMonitorPageProps {
  snapshot: SystemSnapshot;
}

export function PerformanceMonitorPage(_props: PerformanceMonitorPageProps) {
  const [origin, setOrigin] = useState("");
  const [data, setData] = useState<PerformanceAnalysisData>(() => computePerformanceAnalysis());

  const load = useCallback(() => {
    setData(computePerformanceAnalysis(origin || undefined));
  }, [origin]);

  useEffect(() => {
    load();
    return subscribeStore(load);
  }, [load]);

  const chartData = data.recent_experiments
    .filter((r) => r.throughput_bps !== null)
    .map((r) => ({
      name: `#${r.id}`,
      throughput: Number((r.throughput_bps ?? 0).toFixed(1)),
    }))
    .reverse();

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-navy-700 bg-navy-900/70 p-4">
        <div>
          <h2 className="text-sm font-semibold text-slate-100">Performance Monitor</h2>
          <p className="text-xs text-slate-400">{data.latency_note}</p>
        </div>
        <div className="flex items-center gap-2">
          <StatusBadge tone="danger">HW DISCONNECTED</StatusBadge>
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
            onClick={load}
            className="inline-flex items-center gap-1 rounded border border-navy-600 bg-navy-800 px-3 py-1.5 text-xs text-slate-200"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Refresh
          </button>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="Best Throughput"
          value={data.best_throughput_bps === null ? "—" : data.best_throughput_bps.toFixed(1)}
          unit="bps"
          subtitle="Highest recorded effective rate"
        />
        <MetricCard
          label="Avg Throughput"
          value={data.avg_throughput_bps === null ? "—" : data.avg_throughput_bps.toFixed(1)}
          unit="bps"
          subtitle={`${data.experiment_count} runs`}
        />
        <MetricCard
          label="Avg Tx Duration"
          value={
            data.avg_transmission_duration_ms === null
              ? "—"
              : data.avg_transmission_duration_ms.toFixed(2)
          }
          unit="ms"
          subtitle="transmitted_bits / bit_rate × 1000"
        />
        <MetricCard
          label="Avg Latency"
          value={data.avg_latency_ms === null ? "—" : data.avg_latency_ms.toFixed(2)}
          unit={data.avg_latency_ms === null ? undefined : "ms"}
          subtitle="NULL when unmeasured"
        />
      </div>

      {chartData.length > 0 && (
        <div className="rounded-lg border border-navy-700 bg-navy-850 p-4">
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
            Simulated Effective Throughput (bps) by Run
          </h3>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgb(var(--ul-border))" />
                <XAxis dataKey="name" stroke="var(--ul-text-muted)" tick={{ fontSize: 11 }} />
                <YAxis stroke="var(--ul-text-muted)" tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="throughput" fill="rgb(var(--ul-accent))" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      <div className="overflow-x-auto rounded-lg border border-navy-700 bg-navy-850">
        {data.recent_experiments.length === 0 ? (
          <p className="p-8 text-center text-xs text-slate-400">
            No experiment performance records stored yet.
          </p>
        ) : (
          <table className="w-full text-left text-xs">
            <thead className="border-b border-navy-700 bg-navy-900 text-slate-400">
              <tr>
                <th className="px-3 py-2">ID</th>
                <th className="px-3 py-2">Name</th>
                <th className="px-3 py-2">Mod</th>
                <th className="px-3 py-2">Origin</th>
                <th className="px-3 py-2">Bit Rate</th>
                <th className="px-3 py-2">Throughput</th>
                <th className="px-3 py-2">Exec (ms)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy-700/60 font-mono">
              {data.recent_experiments.map((r) => (
                <tr key={r.id}>
                  <td className="px-3 py-2 text-cyan-300">#{r.id}</td>
                  <td className="px-3 py-2 font-sans text-slate-100">{r.name}</td>
                  <td className="px-3 py-2">{r.modulation_scheme ?? "MULTI"}</td>
                  <td className="px-3 py-2">
                    <StatusBadge tone={r.data_origin === "HARDWARE" ? "success" : "info"}>
                      {r.data_origin}
                    </StatusBadge>
                  </td>
                  <td className="px-3 py-2">
                    {r.bit_rate_bps === null ? "—" : `${r.bit_rate_bps.toFixed(0)} bps`}
                  </td>
                  <td className="px-3 py-2">
                    {r.throughput_bps === null ? "—" : `${r.throughput_bps.toFixed(1)} bps`}
                  </td>
                  <td className="px-3 py-2">
                    {r.execution_duration_ms === null ? "—" : r.execution_duration_ms.toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
