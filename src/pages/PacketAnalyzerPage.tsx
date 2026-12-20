import { useCallback, useEffect, useState } from "react";
import { Download, RefreshCw } from "lucide-react";
import { StatusBadge } from "../components/StatusBadge";
import { crc16CcittFalse } from "../core/crc";
import { bytesToHex, decodeBytesUtf8, hexToBytes } from "../core/encoding";
import {
  decodePacket,
  encodeTextPacket,
  HEADER_OVERHEAD_BYTES,
  PacketError,
  PREAMBLE_BYTES,
  SYNC_WORD_BYTES,
} from "../core/packet";
import type { PacketRecord } from "../services/staticProtocol";
import {
  exportPacketsCsv,
  listPackets,
  recordPacketEntry,
  subscribeStore,
} from "../services/staticStore";
import type { SystemSnapshot } from "../types/system";

interface DecodedView {
  crcStatus: "CRC_VALID" | "CRC_INVALID";
  crcValid: boolean;
  frameValid: boolean;
  receptionStatus: string;
  errorMessage: string | null;
  frameHex: string;
  preambleHex: string;
  syncHex: string;
  lengthHex: string | null;
  lengthBytes: number | null;
  sequenceHex: string | null;
  sequenceNumber: number | null;
  payloadHex: string;
  payloadText: string | null;
  receivedCrcHex: string | null;
  expectedCrcHex: string | null;
  totalBytes: number;
  totalBits: number;
  provenanceNote: string;
}

interface PacketAnalyzerPageProps {
  snapshot: SystemSnapshot;
}

function fmtCrc(val: number): string {
  return `0x${val.toString(16).toUpperCase().padStart(4, "0")}`;
}

function analyzeFrameBytes(frame: Uint8Array): DecodedView {
  const frameHex = bytesToHex(frame);
  if (frame.length < HEADER_OVERHEAD_BYTES) {
    return {
      crcStatus: "CRC_INVALID",
      crcValid: false,
      frameValid: false,
      receptionStatus: "INCOMPLETE_PACKET",
      errorMessage: `Frame too short: expected >= ${HEADER_OVERHEAD_BYTES} bytes, got ${frame.length}.`,
      frameHex,
      preambleHex: bytesToHex(frame.slice(0, Math.min(4, frame.length))),
      syncHex: bytesToHex(frame.slice(4, Math.min(6, frame.length))),
      lengthHex: null,
      lengthBytes: null,
      sequenceHex: null,
      sequenceNumber: null,
      payloadHex: "",
      payloadText: null,
      receivedCrcHex: null,
      expectedCrcHex: null,
      totalBytes: frame.length,
      totalBits: frame.length * 8,
      provenanceNote: "Manual browser inspection (MANUAL / SIMULATED) — not a physical wireless reception.",
    };
  }

  const preamble = frame.slice(0, 4);
  const sync = frame.slice(4, 6);
  const lenBytes = (frame[6] << 8) | frame[7];
  const seq = frame[8];
  const payloadEnd = frame.length - 2;
  const payload = frame.slice(9, payloadEnd);
  const rxCrc = ((frame[payloadEnd] << 8) | frame[payloadEnd + 1]) >>> 0;
  const expCrc = crc16CcittFalse(frame.slice(4, payloadEnd));

  try {
    const pkt = decodePacket(frame, true);
    return {
      crcStatus: "CRC_VALID",
      crcValid: true,
      frameValid: true,
      receptionStatus: "CRC_VALID",
      errorMessage: null,
      frameHex,
      preambleHex: bytesToHex(pkt.preamble),
      syncHex: bytesToHex(pkt.sync),
      lengthHex: `${frame[6].toString(16).padStart(2, "0").toUpperCase()} ${frame[7].toString(16).padStart(2, "0").toUpperCase()}`,
      lengthBytes: pkt.payload.length,
      sequenceHex: pkt.sequenceNumber.toString(16).padStart(2, "0").toUpperCase(),
      sequenceNumber: pkt.sequenceNumber,
      payloadHex: bytesToHex(pkt.payload),
      payloadText: decodeBytesUtf8(pkt.payload),
      receivedCrcHex: fmtCrc(rxCrc),
      expectedCrcHex: fmtCrc(pkt.crc),
      totalBytes: frame.length,
      totalBits: frame.length * 8,
      provenanceNote: "Manual browser inspection (MANUAL / SIMULATED) — not a physical wireless reception.",
    };
  } catch (err) {
    const code = err instanceof PacketError ? err.code : "INVALID_PACKET";
    return {
      crcStatus: "CRC_INVALID",
      crcValid: rxCrc === expCrc,
      frameValid: false,
      receptionStatus: code,
      errorMessage: err instanceof Error ? err.message : String(err),
      frameHex,
      preambleHex: bytesToHex(preamble),
      syncHex: bytesToHex(sync),
      lengthHex: `${frame[6].toString(16).padStart(2, "0").toUpperCase()} ${frame[7].toString(16).padStart(2, "0").toUpperCase()}`,
      lengthBytes: lenBytes,
      sequenceHex: seq.toString(16).padStart(2, "0").toUpperCase(),
      sequenceNumber: seq,
      payloadHex: bytesToHex(payload),
      payloadText: null,
      receivedCrcHex: fmtCrc(rxCrc),
      expectedCrcHex: fmtCrc(expCrc),
      totalBytes: frame.length,
      totalBits: frame.length * 8,
      provenanceNote: "Manual browser inspection (MANUAL / SIMULATED) — not a physical wireless reception.",
    };
  }
}

export function PacketAnalyzerPage(_props: PacketAnalyzerPageProps) {
  const [message, setMessage] = useState("HELLO UNO");
  const [seq, setSeq] = useState(1);
  const [rawHex, setRawHex] = useState("");
  const [result, setResult] = useState<DecodedView | null>(null);
  const [history, setHistory] = useState<PacketRecord[]>(() => listPackets({ page: 1, page_size: 25 }).items);
  const [error, setError] = useState<string | null>(null);

  const loadHistory = useCallback(() => {
    setHistory(listPackets({ page: 1, page_size: 25 }).items);
  }, []);

  useEffect(() => {
    loadHistory();
    return subscribeStore(loadHistory);
  }, [loadHistory]);

  const handleDecodeText = () => {
    setError(null);
    try {
      const pkt = encodeTextPacket(message, seq);
      const view = analyzeFrameBytes(pkt.rawBytes);
      setResult(view);
      setRawHex(view.frameHex);
      recordPacketEntry({
        experiment_id: null,
        sequence_number: pkt.sequenceNumber,
        payload_length: pkt.payload.length,
        payload_text: message,
        payload_hex: bytesToHex(pkt.payload),
        preamble_hex: bytesToHex(PREAMBLE_BYTES),
        sync_hex: bytesToHex(SYNC_WORD_BYTES),
        received_crc_hex: view.receivedCrcHex,
        expected_crc_hex: view.expectedCrcHex,
        crc_valid: view.crcValid,
        reception_status: view.receptionStatus,
        frame_hex: view.frameHex,
        source_type: "MANUAL",
        data_origin: "SIMULATED",
        error_message: view.errorMessage,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Packet encode/decode failed.");
    }
  };

  const handleDecodeHex = () => {
    setError(null);
    try {
      const bytes = hexToBytes(rawHex);
      const view = analyzeFrameBytes(bytes);
      setResult(view);
      recordPacketEntry({
        experiment_id: null,
        sequence_number: view.sequenceNumber,
        payload_length: view.lengthBytes,
        payload_text: view.payloadText,
        payload_hex: view.payloadHex,
        preamble_hex: view.preambleHex,
        sync_hex: view.syncHex,
        received_crc_hex: view.receivedCrcHex,
        expected_crc_hex: view.expectedCrcHex,
        crc_valid: view.crcValid,
        reception_status: view.receptionStatus,
        frame_hex: view.frameHex,
        source_type: "MANUAL",
        data_origin: "SIMULATED",
        error_message: view.errorMessage,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid hexadecimal frame input.");
    }
  };

  const fields = result
    ? [
        ["PREAMBLE", result.preambleHex],
        ["SYNC", result.syncHex],
        ["LENGTH", `${result.lengthHex ?? "—"} (${result.lengthBytes ?? "—"} B)`],
        ["SEQUENCE", `${result.sequenceHex ?? "—"} (${result.sequenceNumber ?? "—"})`],
        ["PAYLOAD", result.payloadText ?? result.payloadHex],
        ["CRC (RX / EXP)", `${result.receivedCrcHex ?? "—"} / ${result.expectedCrcHex ?? "—"}`],
      ]
    : [];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-navy-700 bg-navy-900/70 p-4">
        <div>
          <h2 className="text-sm font-semibold text-slate-100">Packet Analyzer (Phase 2 Protocol)</h2>
          <p className="text-xs text-slate-400">
            PREAMBLE | SYNC | LENGTH | SEQUENCE | PAYLOAD | CRC-16/CCITT-FALSE — client-side inspection.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <StatusBadge tone="info">MANUAL / SIMULATED</StatusBadge>
          <button
            type="button"
            onClick={() => exportPacketsCsv()}
            className="inline-flex items-center gap-1 rounded border border-navy-600 bg-navy-800 px-3 py-1.5 text-xs text-slate-200 hover:border-signal-cyan"
          >
            <Download className="h-3.5 w-3.5" /> CSV
          </button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-3 rounded-lg border border-navy-700 bg-navy-850 p-4">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Build &amp; Inspect Text Packet
          </h3>
          <div className="grid gap-2 sm:grid-cols-[1fr_90px]">
            <input
              aria-label="Packet message"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="rounded border border-navy-600 bg-navy-950 px-3 py-1.5 text-xs text-slate-100"
              placeholder="Enter UTF-8 message"
            />
            <input
              aria-label="Sequence number"
              type="number"
              min={0}
              max={255}
              value={seq}
              onChange={(e) => setSeq(Number(e.target.value))}
              className="rounded border border-navy-600 bg-navy-950 px-3 py-1.5 text-xs text-slate-100"
            />
          </div>
          <button
            type="button"
            onClick={handleDecodeText}
            className="rounded-full bg-ul-cta px-4 py-1.5 text-[12px] font-medium text-ul-cta-ink transition-opacity hover:opacity-90"
          >
            Encode &amp; Analyze Packet
          </button>
        </div>

        <div className="space-y-3 rounded-lg border border-navy-700 bg-navy-850 p-4">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Decode Raw Hex Frame
          </h3>
          <textarea
            aria-label="Raw hex packet"
            rows={2}
            value={rawHex}
            onChange={(e) => setRawHex(e.target.value)}
            placeholder="55 55 55 55 D3 91 00 09 01 ..."
            className="w-full rounded border border-navy-600 bg-navy-950 px-3 py-1.5 font-mono text-xs text-slate-100"
          />
          <button
            type="button"
            onClick={handleDecodeHex}
            className="rounded border border-ul-accent/40 bg-ul-pill px-3 py-1.5 text-xs font-medium text-cyan-200 hover:bg-signal-cyan/25"
          >
            Decode Hex Packet
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-200">
          {error}
        </div>
      )}

      {result && (
        <div className="space-y-3 rounded-lg border border-navy-700 bg-navy-850 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <StatusBadge tone={result.crcValid ? "success" : "danger"}>
                {result.crcStatus}
              </StatusBadge>
              <StatusBadge tone="neutral">{result.receptionStatus}</StatusBadge>
            </div>
            <span className="font-mono text-[11px] text-slate-400">
              {result.totalBytes} B ({result.totalBits} bits)
            </span>
          </div>

          <p className="text-xs text-amber-200">{result.provenanceNote}</p>
          {result.errorMessage && <p className="text-xs text-red-300">{result.errorMessage}</p>}

          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {fields.map(([k, v]) => (
              <div key={k} className="rounded border border-navy-700 bg-navy-900 p-2.5">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  {k}
                </div>
                <div className="mt-1 break-all font-mono text-xs text-slate-100">{v}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="rounded-lg border border-navy-700 bg-navy-850">
        <div className="flex items-center justify-between border-b border-navy-700 px-4 py-2.5">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Browser Packet History ({history.length})
          </h3>
          <button
            type="button"
            onClick={loadHistory}
            className="inline-flex items-center gap-1 text-xs text-slate-300 hover:text-cyan-300"
          >
            <RefreshCw className="h-3 w-3" /> Refresh
          </button>
        </div>
        {history.length === 0 ? (
          <p className="p-6 text-center text-xs text-slate-400">
            No packet records stored yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-navy-700 bg-navy-900 text-slate-400">
                <tr>
                  <th className="px-3 py-2">ID</th>
                  <th className="px-3 py-2">Source</th>
                  <th className="px-3 py-2">Origin</th>
                  <th className="px-3 py-2">Seq</th>
                  <th className="px-3 py-2">CRC</th>
                  <th className="px-3 py-2">Payload</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-navy-700/60 font-mono">
                {history.map((p) => (
                  <tr key={p.id}>
                    <td className="px-3 py-2 text-cyan-300">#{p.id}</td>
                    <td className="px-3 py-2">{p.source_type}</td>
                    <td className="px-3 py-2">{p.data_origin}</td>
                    <td className="px-3 py-2">{p.sequence_number ?? "—"}</td>
                    <td className="px-3 py-2">
                      <StatusBadge tone={p.crc_valid ? "success" : "danger"}>
                        {p.crc_valid ? "CRC_VALID" : "CRC_INVALID"}
                      </StatusBadge>
                    </td>
                    <td className="px-3 py-2 font-sans text-slate-100">
                      {p.payload_text ?? p.payload_hex}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
