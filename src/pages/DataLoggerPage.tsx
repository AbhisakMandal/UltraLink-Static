import { useCallback, useEffect, useState } from "react";
import { Copy, Download, RefreshCw, Trash2 } from "lucide-react";
import { StatusBadge } from "../components/StatusBadge";
import type { ExperimentRecord } from "../services/staticProtocol";
import {
  deleteExperiment,
  duplicateExperiment,
  exportExperimentCsv,
  exportExperimentJson,
  getExperimentById,
  listExperiments,
  subscribeStore,
} from "../services/staticStore";
import type { SystemSnapshot } from "../types/system";

interface DataLoggerPageProps {
  snapshot: SystemSnapshot;
}

export function DataLoggerPage(_props: DataLoggerPageProps) {
  const [search, setSearch] = useState("");
  const [scheme, setScheme] = useState("");
  const [origin, setOrigin] = useState("");
  const [sortBy, setSortBy] = useState<"created_at" | "ber" | "bit_rate">("created_at");
  const [sortOrder, setSortOrder] = useState<"desc" | "asc">("desc");
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<ExperimentRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [selected, setSelected] = useState<ExperimentRecord | null>(null);

  const load = useCallback(() => {
    const res = listExperiments({
      search: search.trim() || undefined,
      modulation_scheme: scheme || undefined,
      data_origin: origin || undefined,
      sort_by: sortBy,
      sort_order: sortOrder,
      page,
      page_size: 15,
    });
    setItems(res.items);
    setTotal(res.total);
  }, [search, scheme, origin, sortBy, sortOrder, page]);

  useEffect(() => {
    load();
    return subscribeStore(load);
  }, [load]);

  const handleDuplicate = (id: number) => {
    duplicateExperiment(id);
    load();
  };

  const handleDelete = (id: number) => {
    deleteExperiment(id);
    if (selected?.id === id) setSelected(null);
    load();
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-navy-700 bg-navy-900/70 p-4">
        <div>
          <h2 className="text-sm font-semibold text-slate-100">Experiment History &amp; Data Logger</h2>
          <p className="text-xs text-slate-400">
            Stored locally in browser <span className="font-mono">localStorage</span>. All runs are
            marked <span className="font-mono">SIMULATED</span>.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <StatusBadge tone="info">BROWSER STORE</StatusBadge>
          <button
            type="button"
            onClick={load}
            className="inline-flex items-center gap-1 rounded border border-navy-600 bg-navy-800 px-3 py-1.5 text-xs text-slate-200 hover:border-signal-cyan"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Refresh
          </button>
        </div>
      </div>

      <div className="grid gap-2 rounded-lg border border-navy-700 bg-navy-850 p-3 sm:grid-cols-2 lg:grid-cols-5">
        <input
          type="text"
          value={search}
          onChange={(e) => {
            setPage(1);
            setSearch(e.target.value);
          }}
          placeholder="Search experiment name..."
          className="rounded border border-navy-600 bg-navy-950 px-2.5 py-1.5 text-xs text-slate-100"
        />
        <select
          aria-label="Filter modulation"
          value={scheme}
          onChange={(e) => {
            setPage(1);
            setScheme(e.target.value);
          }}
          className="rounded border border-navy-600 bg-navy-950 px-2.5 py-1.5 text-xs text-slate-100"
        >
          <option value="">All Modulations</option>
          <option value="OOK">OOK</option>
          <option value="ASK">ASK</option>
          <option value="FSK">FSK</option>
        </select>
        <select
          aria-label="Filter origin"
          value={origin}
          onChange={(e) => {
            setPage(1);
            setOrigin(e.target.value);
          }}
          className="rounded border border-navy-600 bg-navy-950 px-2.5 py-1.5 text-xs text-slate-100"
        >
          <option value="">All Origins</option>
          <option value="SIMULATED">SIMULATED</option>
          <option value="MOCK">MOCK</option>
          <option value="HARDWARE">HARDWARE</option>
        </select>
        <select
          aria-label="Sort field"
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as "created_at" | "ber" | "bit_rate")}
          className="rounded border border-navy-600 bg-navy-950 px-2.5 py-1.5 text-xs text-slate-100"
        >
          <option value="created_at">Sort: Date</option>
          <option value="ber">Sort: BER</option>
          <option value="bit_rate">Sort: Bit Rate</option>
        </select>
        <select
          aria-label="Sort order"
          value={sortOrder}
          onChange={(e) => setSortOrder(e.target.value as "desc" | "asc")}
          className="rounded border border-navy-600 bg-navy-950 px-2.5 py-1.5 text-xs text-slate-100"
        >
          <option value="desc">Descending</option>
          <option value="asc">Ascending</option>
        </select>
      </div>

      <div className="overflow-x-auto rounded-lg border border-navy-700 bg-navy-850">
        {items.length === 0 ? (
          <p className="p-8 text-center text-xs text-slate-400">
            No matching experiments in browser storage.
          </p>
        ) : (
          <table className="w-full text-left text-xs">
            <thead className="border-b border-navy-700 bg-navy-900 text-slate-400">
              <tr>
                <th className="px-3 py-2">ID</th>
                <th className="px-3 py-2">Name</th>
                <th className="px-3 py-2">Mod</th>
                <th className="px-3 py-2">Origin</th>
                <th className="px-3 py-2">Bits</th>
                <th className="px-3 py-2">Avg BER</th>
                <th className="px-3 py-2">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy-700/60">
              {items.map((exp) => (
                <tr key={exp.id} className="hover:bg-navy-800/40">
                  <td className="px-3 py-2 font-mono text-cyan-300">#{exp.id}</td>
                  <td className="px-3 py-2">
                    <button
                      type="button"
                      onClick={() => setSelected(getExperimentById(exp.id))}
                      className="text-left font-medium text-slate-100 hover:text-cyan-300"
                    >
                      {exp.name}
                    </button>
                  </td>
                  <td className="px-3 py-2 font-mono">{exp.modulation_scheme ?? "—"}</td>
                  <td className="px-3 py-2">
                    <StatusBadge tone="info">{exp.data_origin}</StatusBadge>
                  </td>
                  <td className="px-3 py-2 font-mono">{exp.total_transmitted_bits}</td>
                  <td className="px-3 py-2 font-mono">
                    {exp.avg_ber === null ? "—" : exp.avg_ber.toFixed(5)}
                  </td>
                  <td className="px-3 py-2">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        title="Export CSV"
                        onClick={() => exportExperimentCsv(exp.id)}
                        className="rounded border border-navy-600 px-2 py-1 text-[11px] hover:border-signal-cyan"
                      >
                        <Download className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        title="Export JSON"
                        onClick={() => exportExperimentJson(exp.id)}
                        className="rounded border border-navy-600 px-2 py-1 text-[11px] hover:border-signal-cyan"
                      >
                        JSON
                      </button>
                      <button
                        type="button"
                        title="Duplicate"
                        onClick={() => handleDuplicate(exp.id)}
                        className="rounded border border-navy-600 px-2 py-1 text-[11px] hover:border-signal-cyan"
                      >
                        <Copy className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        title="Delete"
                        onClick={() => handleDelete(exp.id)}
                        className="rounded border border-red-500/40 px-2 py-1 text-[11px] text-red-300 hover:bg-red-500/10"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="flex items-center justify-between text-xs text-slate-400">
        <span>Total stored experiments: {total}</span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="rounded border border-navy-600 px-2.5 py-1 disabled:opacity-40"
          >
            Prev
          </button>
          <span className="font-mono">Page {page}</span>
          <button
            type="button"
            disabled={page * 15 >= total}
            onClick={() => setPage((p) => p + 1)}
            className="rounded border border-navy-600 px-2.5 py-1 disabled:opacity-40"
          >
            Next
          </button>
        </div>
      </div>

      {selected && (
        <div className="space-y-3 rounded-lg border border-navy-700 bg-navy-850 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-slate-100">
                #{selected.id} — {selected.name}
              </h3>
              <p className="text-xs text-slate-400">{selected.description}</p>
            </div>
            <button
              type="button"
              onClick={() => setSelected(null)}
              className="rounded border border-navy-600 px-2.5 py-1 text-xs text-slate-300"
            >
              Close
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono">
              <thead className="border-b border-navy-700 text-slate-400">
                <tr>
                  <th className="px-2 py-1.5">SNR (dB)</th>
                  <th className="px-2 py-1.5">BER</th>
                  <th className="px-2 py-1.5">Bits</th>
                  <th className="px-2 py-1.5">Errors</th>
                  <th className="px-2 py-1.5">Tx Dur (ms)</th>
                  <th className="px-2 py-1.5">Latency (ms)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-navy-700/60">
                {selected.results.map((pt) => (
                  <tr key={pt.id}>
                    <td className="px-2 py-1.5">{pt.snr_db ?? "—"}</td>
                    <td className="px-2 py-1.5">{pt.ber === null ? "—" : pt.ber.toFixed(5)}</td>
                    <td className="px-2 py-1.5">{pt.total_transmitted_bits ?? "—"}</td>
                    <td className="px-2 py-1.5">{pt.erroneous_bits ?? "—"}</td>
                    <td className="px-2 py-1.5">{pt.transmission_duration_ms ?? "—"}</td>
                    <td className="px-2 py-1.5">{pt.latency_ms ?? "null"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
