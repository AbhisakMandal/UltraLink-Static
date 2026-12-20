import { useCallback, useEffect, useState } from "react";
import { Download, RefreshCw } from "lucide-react";
import { StatusBadge } from "../components/StatusBadge";
import { EmptyState, Notice, PageHeader, Surface } from "../components/ui";
import type { PacketRecord } from "../services/staticProtocol";
import { exportPacketsCsv, listPackets, subscribeStore } from "../services/staticStore";
import type { SystemSnapshot } from "../types/system";

interface MessageHistoryPageProps {
  snapshot: SystemSnapshot;
}

export function MessageHistoryPage(_props: MessageHistoryPageProps) {
  const [origin, setOrigin] = useState("");
  const [crcFilter, setCrcFilter] = useState("");
  const [search, setSearch] = useState("");
  const [items, setItems] = useState<PacketRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);

  const load = useCallback(() => {
    const res = listPackets({
      data_origin: origin || undefined,
      crc_valid: crcFilter === "" ? undefined : crcFilter === "valid",
      search: search.trim() || undefined,
      page,
      page_size: 25,
    });
    setItems(res.items);
    setTotal(res.total);
  }, [origin, crcFilter, search, page]);

  useEffect(() => {
    load();
    return subscribeStore(load);
  }, [load]);

  return (
    <div className="space-y-6 pt-4 sm:pt-7">
      <PageHeader
        eyebrow="Messaging"
        title="Message History"
        subtitle="Browser-persisted packet records distinguishing manual, simulated, mock, and hardware origins."
        actions={
          <>
            <button
              type="button"
              onClick={() => exportPacketsCsv(origin || undefined)}
              className="inline-flex items-center gap-1.5 rounded-full border border-ul-border bg-ul-surface px-4 py-2 text-[12px] text-[var(--ul-text-primary)] hover:bg-ul-wash"
            >
              <Download className="h-3.5 w-3.5" strokeWidth={1.6} /> Export CSV
            </button>
            <button
              type="button"
              onClick={load}
              className="inline-flex items-center gap-1.5 rounded-full border border-ul-border bg-ul-surface px-4 py-2 text-[12px] text-[var(--ul-text-secondary)] hover:bg-ul-wash"
            >
              <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.6} /> Refresh
            </button>
          </>
        }
      />

      <Notice tone="info">
        Records are stored locally in browser <span className="font-mono">localStorage</span>.
        Send messages in Live Messaging or decode frames in Packet Analyzer to add entries.
      </Notice>

      <div className="grid gap-3 sm:grid-cols-3">
        <input
          type="text"
          value={search}
          onChange={(e) => {
            setPage(1);
            setSearch(e.target.value);
          }}
          placeholder="Search payload text or sequence..."
          className="rounded-full border border-ul-border bg-ul-surface px-4 py-2 text-[13px] text-[var(--ul-text-primary)]"
        />
        <select
          aria-label="Filter origin"
          value={origin}
          onChange={(e) => {
            setPage(1);
            setOrigin(e.target.value);
          }}
          className="rounded-full border border-ul-border bg-ul-surface px-4 py-2 text-[13px] text-[var(--ul-text-primary)]"
        >
          <option value="">All origins</option>
          <option value="SIMULATED">Simulated</option>
          <option value="MOCK">Mock</option>
          <option value="HARDWARE">Hardware</option>
        </select>
        <select
          aria-label="Filter CRC status"
          value={crcFilter}
          onChange={(e) => {
            setPage(1);
            setCrcFilter(e.target.value);
          }}
          className="rounded-full border border-ul-border bg-ul-surface px-4 py-2 text-[13px] text-[var(--ul-text-primary)]"
        >
          <option value="">All CRC statuses</option>
          <option value="valid">CRC valid</option>
          <option value="invalid">CRC invalid</option>
        </select>
      </div>

      <Surface className="overflow-x-auto p-0 sm:p-0">
        {items.length === 0 ? (
          <EmptyState title="No matching messages" description="No packet records match your filters." />
        ) : (
          <table className="w-full text-left text-[13px]">
            <thead className="border-b border-ul-border text-[11px] font-medium uppercase tracking-wider text-[var(--ul-text-muted)]">
              <tr>
                <th className="px-5 py-3">ID</th>
                <th className="px-5 py-3">Seq</th>
                <th className="px-5 py-3">Origin</th>
                <th className="px-5 py-3">Source</th>
                <th className="px-5 py-3">CRC</th>
                <th className="px-5 py-3">Bytes</th>
                <th className="px-5 py-3">Payload</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ul-border">
              {items.map((p) => (
                <tr key={p.id}>
                  <td className="px-5 py-3 font-mono text-[12px] text-[var(--ul-text-muted)]">#{p.id}</td>
                  <td className="px-5 py-3 font-mono text-[12px]">{p.sequence_number ?? "—"}</td>
                  <td className="px-5 py-3">
                    <StatusBadge tone={p.data_origin === "HARDWARE" ? "success" : "info"}>
                      {p.data_origin}
                    </StatusBadge>
                  </td>
                  <td className="px-5 py-3 font-mono text-[11px] text-[var(--ul-text-secondary)]">
                    {p.source_type}
                  </td>
                  <td className="px-5 py-3">
                    <StatusBadge tone={p.crc_valid ? "success" : "danger"}>
                      {p.crc_valid ? "CRC_VALID" : "CRC_INVALID"}
                    </StatusBadge>
                  </td>
                  <td className="px-5 py-3 font-mono text-[12px]">{p.payload_length ?? "—"}</td>
                  <td className="px-5 py-3 text-[var(--ul-text-primary)]">
                    {p.payload_text ?? (
                      <span className="font-mono text-[12px] text-[var(--ul-text-muted)]">
                        {p.payload_hex}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Surface>

      <div className="flex items-center justify-between text-[12px] text-[var(--ul-text-muted)]">
        <span>Total stored packets: {total}</span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="rounded-full border border-ul-border bg-ul-surface px-3 py-1 disabled:opacity-40"
          >
            Prev
          </button>
          <span className="font-mono">Page {page}</span>
          <button
            type="button"
            disabled={page * 25 >= total}
            onClick={() => setPage((p) => p + 1)}
            className="rounded-full border border-ul-border bg-ul-surface px-3 py-1 disabled:opacity-40"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}
