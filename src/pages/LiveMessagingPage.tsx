import { useMemo, useState } from "react";
import { ArrowRight, ChevronDown, ChevronUp } from "lucide-react";
import {
  PacketCapacityMeter,
  PacketFrameDiagram,
} from "../components/UltrasonicGraphics";
import { bytesToHex, encodeTextUtf8 } from "../core/encoding";
import {
  HW_MAX_PAYLOAD_BYTES,
  fragmentMessage,
  reassemblePackets,
} from "../core/fragmentation";
import { HEADER_OVERHEAD_BYTES, PREAMBLE_BYTES, SYNC_WORD_BYTES } from "../core/packet";
import {
  addSystemEvent,
  recordPacketEntry,
  setLastSimulatedTx,
} from "../services/staticStore";
import type { SystemSnapshot } from "../types/system";

interface FragmentPreview {
  index: number;
  seq: number;
  payloadText: string;
  payloadBytes: number;
  frameBytes: number;
  crcHex: string;
}

interface TxFeedback {
  source: "SIMULATED" | "MOCK" | "HARDWARE";
  status: string;
  payloadBytes: number;
  packetCount: number;
  sequences: string;
  crcSummary: string;
}

interface SentMessageRecord {
  id: number;
  timestamp: string;
  text: string;
  byteCount: number;
  fragments: number;
  sequences: string;
  origin: "SIMULATED" | "MOCK" | "HARDWARE";
  status: string;
}

interface LiveMessagingPageProps {
  snapshot: SystemSnapshot;
}

export function LiveMessagingPage(_props: LiveMessagingPageProps) {
  const [message, setMessage] = useState("HELLO UNO");
  const [startSeq, setStartSeq] = useState(1);
  const [showFragments, setShowFragments] = useState(true);
  const [txBusy, setTxBusy] = useState(false);
  const [sweepKey, setSweepKey] = useState(0);
  const [feedback, setFeedback] = useState<TxFeedback | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [history, setHistory] = useState<SentMessageRecord[]>([]);

  const hwConnected = false;

  const byteCount = useMemo(() => encodeTextUtf8(message).length, [message]);
  const packets = useMemo(() => {
    try {
      return fragmentMessage(message, startSeq, HW_MAX_PAYLOAD_BYTES);
    } catch {
      return [];
    }
  }, [message, startSeq]);

  const fragments: FragmentPreview[] = useMemo(
    () =>
      packets.map((pkt, idx) => ({
        index: idx + 1,
        seq: pkt.sequenceNumber,
        payloadText: new TextDecoder().decode(pkt.payload),
        payloadBytes: pkt.payload.length,
        frameBytes: pkt.rawBytes.length,
        crcHex: `0x${pkt.crc.toString(16).toUpperCase().padStart(4, "0")}`,
      })),
    [packets]
  );

  // Confirm round-trip reassembly capability honestly for UI status preview.
  const reassemblyReady = useMemo(() => {
    if (packets.length === 0) return null;
    return reassemblePackets(packets, startSeq).complete;
  }, [packets, startSeq]);

  const overSingleLimit = byteCount > HW_MAX_PAYLOAD_BYTES;
  const firstFrag = fragments[0] ?? null;

  const seqRangeLabel =
    fragments.length === 0
      ? "—"
      : fragments.length === 1
        ? String(fragments[0].seq)
        : `${fragments[0].seq}–${fragments[fragments.length - 1].seq}`;

  const crcSummary =
    fragments.length === 0
      ? "—"
      : fragments.length === 1
        ? fragments[0].crcHex
        : `${fragments.map((f) => f.crcHex).slice(0, 3).join(", ")}${fragments.length > 3 ? "…" : ""}`;

  const handleSend = async (_mode: "simulated" | "hardware") => {
    setErrorMsg(null);
    if (!message.trim()) {
      setErrorMsg("Write a message before sending.");
      return;
    }
    setTxBusy(true);
    try {
      for (let i = 0; i < packets.length; i++) {
        const pkt = packets[i];
        const fragText = new TextDecoder().decode(pkt.payload);
        const crcHex = `0x${pkt.crc.toString(16).toUpperCase().padStart(4, "0")}`;
        recordPacketEntry({
          experiment_id: null,
          sequence_number: pkt.sequenceNumber,
          payload_length: pkt.payload.length,
          payload_text: fragText,
          payload_hex: bytesToHex(pkt.payload),
          preamble_hex: bytesToHex(PREAMBLE_BYTES),
          sync_hex: bytesToHex(SYNC_WORD_BYTES),
          received_crc_hex: crcHex,
          expected_crc_hex: crcHex,
          crc_valid: true,
          reception_status: "CRC_VALID",
          frame_hex: bytesToHex(pkt.rawBytes),
          source_type: "SIMULATED",
          data_origin: "SIMULATED",
          error_message: null,
        });
      }
      const firstPkt = packets[0];
      if (firstPkt) {
        setLastSimulatedTx({
          timestamp: new Date().toISOString(),
          message,
          frameHex: bytesToHex(firstPkt.rawBytes),
          sequenceNumber: firstPkt.sequenceNumber,
          byteCount,
          crcHex: `0x${firstPkt.crc.toString(16).toUpperCase().padStart(4, "0")}`,
          fragmentCount: packets.length,
        });
      }
      addSystemEvent(
        "SIM_TX",
        `Simulated TX "${message.slice(0, 48)}${message.length > 48 ? "…" : ""}" (${byteCount} B, ${fragments.length} packet${fragments.length === 1 ? "" : "s"}, seq ${seqRangeLabel}).`,
        "info",
        "SIMULATED"
      );

      setSweepKey((k) => k + 1);
      setFeedback({
        source: "SIMULATED",
        status: "Transmission completed. Receiver confirmation is unavailable in one-way mode.",
        payloadBytes: byteCount,
        packetCount: fragments.length,
        sequences: seqRangeLabel,
        crcSummary,
      });
      setHistory((prev) => [
        {
          id: Date.now(),
          timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          text: message,
          byteCount,
          fragments: fragments.length,
          sequences: seqRangeLabel,
          origin: "SIMULATED",
          status: "Simulated · Unconfirmed (1-way)",
        },
        ...prev,
      ]);
      setStartSeq((s) => (s + fragments.length) % 256);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Transmission failed.");
    } finally {
      setTxBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-[880px] space-y-9 pt-4 sm:pt-7">
      <header className="ul-stagger-1">
        <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-ul-border bg-ul-surface px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--ul-text-secondary)]">
          <span className="h-1.5 w-1.5 rounded-full bg-ul-accent" />
          <span>One-way · No automatic acknowledgement</span>
        </div>
        <h1 className="text-[38px] font-light leading-[1.06] tracking-[-0.035em] text-[var(--ul-text-primary)] sm:text-[46px]">
          Live <span className="font-bold tracking-[-0.04em]">Messaging</span>
          <span className="font-bold text-ul-accent">.</span>
        </h1>
        <p className="mt-3 max-w-2xl text-[15px] font-normal leading-relaxed text-[var(--ul-text-secondary)]">
          Compose a UTF-8 message for ultrasonic transmission. Each hardware frame carries up to{" "}
          <span className="font-mono text-[13px] font-semibold text-ul-accent">64 B</span>; longer
          text fragments safely with modulo-256 sequence numbers.
        </p>
      </header>

      {/* Spacious Rounded Composer with live 64 B capacity bar & wire frame graphic */}
      <section className="ul-surface ul-stagger-2 relative overflow-hidden rounded-[24px] p-6 sm:p-8">
        {sweepKey > 0 && (
          <div
            key={sweepKey}
            aria-hidden="true"
            className="ul-send-sweep-bar pointer-events-none absolute inset-x-0 top-0 h-[2.5px]"
            style={{ backgroundColor: "rgb(var(--ul-accent))" }}
          />
        )}

        <label htmlFor="live-msg-input" className="sr-only">
          Compose Message
        </label>
        <textarea
          id="live-msg-input"
          rows={5}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Start typing your message..."
          className="w-full resize-y bg-transparent text-[21px] font-normal leading-[1.55] tracking-[-0.015em] text-[var(--ul-text-primary)] placeholder:text-[var(--ul-text-muted)] focus:outline-none"
        />

        <div className="mt-5 space-y-5 border-t border-ul-border pt-5">
          {/* Segmented 64-byte capacity graphic */}
          <PacketCapacityMeter
            byteCount={byteCount}
            limit={HW_MAX_PAYLOAD_BYTES}
            packetCount={fragments.length}
          />

          {/* Metadata & sequence selector */}
          <div className="flex flex-wrap items-center justify-between gap-3 text-[12px] text-[var(--ul-text-muted)] tabular-nums">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <span>
                <strong className="font-semibold text-[var(--ul-text-primary)]">
                  {message.length}
                </strong>{" "}
                chars
              </span>
              <span className={overSingleLimit ? "font-semibold text-[var(--ul-warn)]" : ""}>
                <strong className="font-mono font-semibold text-ul-accent">{byteCount}</strong> /{" "}
                {HW_MAX_PAYLOAD_BYTES} B single packet
              </span>
              <span>
                <strong className="font-semibold text-[var(--ul-text-primary)]">
                  {fragments.length}
                </strong>{" "}
                packet{fragments.length === 1 ? "" : "s"}
              </span>
              {reassemblyReady && (
                <span className="font-medium text-ul-accent">UTF-8 reassembly verified</span>
              )}
            </div>
            <label className="inline-flex items-center gap-2">
              <span className="font-medium">Start seq</span>
              <input
                type="number"
                min={0}
                max={255}
                value={startSeq}
                onChange={(e) => setStartSeq(Math.max(0, Math.min(255, Number(e.target.value) || 0)))}
                className="w-16 rounded-full border border-ul-border bg-ul-well px-2.5 py-1 text-center font-mono text-[12px] font-semibold text-[var(--ul-text-primary)] focus:border-ul-accent focus:outline-none"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2.5">
            <button
              type="button"
              disabled={txBusy || !hwConnected}
              onClick={() => void handleSend("hardware")}
              className="ul-btn-pill rounded-full border border-ul-border-strong bg-ul-surface px-4 py-2 text-[13px] font-medium text-[var(--ul-text-secondary)] hover:bg-ul-wash disabled:cursor-not-allowed disabled:opacity-45"
            >
              Send to device
            </button>
            <button
              type="button"
              disabled={txBusy}
              onClick={() => void handleSend("simulated")}
              className="ul-btn-pill inline-flex items-center gap-2 rounded-full bg-ul-cta px-5 py-2.5 text-[13px] font-semibold text-ul-cta-ink disabled:opacity-50"
            >
              Send simulated
              <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} />
            </button>
          </div>
        </div>

        {overSingleLimit && (
          <p className="mt-4 rounded-xl bg-ul-well px-3.5 py-2.5 text-[12px] leading-relaxed text-[var(--ul-warn)]">
            Exceeds the <strong>64-byte</strong> hardware payload limit —{" "}
            <strong>split into {fragments.length} sequential packets</strong> (+
            {HEADER_OVERHEAD_BYTES} B overhead each). Nothing is truncated.
          </p>
        )}

        {errorMsg && (
          <p className="mt-4 text-[13px] font-medium" style={{ color: "var(--ul-err)" }}>
            {errorMsg}
          </p>
        )}
      </section>

      {/* Rich One-Way Transmission Feedback */}
      {feedback && (
        <section
          aria-label="Transmission feedback"
          className="ul-surface ul-animate-enter relative overflow-hidden rounded-2xl p-5 sm:p-6"
        >
          <span
            aria-hidden="true"
            className="absolute inset-y-0 left-0 w-[3px] bg-ul-accent"
          />
          <div className="flex flex-wrap items-baseline justify-between gap-2 pl-2">
            <span className="text-[13px] font-semibold text-[var(--ul-text-primary)]">
              {feedback.status}
            </span>
            <span className="rounded-full bg-ul-pill px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-ul-accent">
              {feedback.source}
            </span>
          </div>
          <dl className="mt-4 grid gap-4 border-t border-ul-border pl-2 pt-4 text-[12px] sm:grid-cols-4">
            <div>
              <dt className="text-[11px] font-medium text-[var(--ul-text-muted)]">Payload bytes</dt>
              <dd className="mt-0.5 font-mono text-[16px] font-semibold text-[var(--ul-text-primary)] tabular-nums">
                {feedback.payloadBytes} B
              </dd>
            </div>
            <div>
              <dt className="text-[11px] font-medium text-[var(--ul-text-muted)]">Packets</dt>
              <dd className="mt-0.5 font-mono text-[16px] font-semibold text-ul-accent tabular-nums">
                {feedback.packetCount}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] font-medium text-[var(--ul-text-muted)]">Sequence</dt>
              <dd className="mt-0.5 font-mono text-[16px] font-semibold text-[var(--ul-text-primary)] tabular-nums">
                {feedback.sequences}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] font-medium text-[var(--ul-text-muted)]">CRC-16</dt>
              <dd className="mt-0.5 truncate font-mono text-[14px] font-semibold text-ul-accent tabular-nums">
                {feedback.crcSummary}
              </dd>
            </div>
          </dl>
        </section>
      )}

      {/* Visual Wire Frame Structure + Packet Preview List */}
      <section className="ul-stagger-3 space-y-4 border-t border-ul-border pt-6">
        <button
          type="button"
          onClick={() => setShowFragments((v) => !v)}
          className="flex w-full items-center justify-between text-left"
        >
          <span className="text-[14px] font-semibold text-[var(--ul-text-primary)]">
            Packet preview{" "}
            <span className="ml-1 font-mono text-[12px] font-semibold text-ul-accent">
              ({fragments.length})
            </span>
          </span>
          {showFragments ? (
            <ChevronUp className="h-4 w-4 text-[var(--ul-text-muted)]" />
          ) : (
            <ChevronDown className="h-4 w-4 text-[var(--ul-text-muted)]" />
          )}
        </button>

        {showFragments && (
          <div className="space-y-4">
            {firstFrag && (
              <PacketFrameDiagram
                payloadBytes={firstFrag.payloadBytes}
                sequence={firstFrag.seq}
                crcHex={firstFrag.crcHex}
              />
            )}

            <div className="divide-y divide-ul-border">
              {fragments.length === 0 ? (
                <p className="py-4 text-[13px] text-[var(--ul-text-muted)]">
                  Type a message above to inspect its packet frames.
                </p>
              ) : (
                fragments.map((frag) => (
                  <div key={frag.index} className="py-3.5 text-[13px]">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <span className="font-semibold text-[var(--ul-text-primary)]">
                        Packet {frag.index}
                        <span className="ml-2 font-mono text-[12px] font-medium text-[var(--ul-text-muted)]">
                          seq <span className="text-[var(--ul-text-secondary)]">{frag.seq}</span> ·{" "}
                          {frag.payloadBytes} B · CRC{" "}
                          <span className="text-ul-accent">{frag.crcHex}</span>
                        </span>
                      </span>
                      <span className="rounded-full bg-ul-well px-2 py-0.5 font-mono text-[11px] font-medium text-[var(--ul-text-secondary)]">
                        {frag.frameBytes} B on air
                      </span>
                    </div>
                    <p className="mt-1.5 truncate text-[var(--ul-text-secondary)]">
                      {frag.payloadText}
                    </p>
                    <p className="mt-0.5 truncate font-mono text-[11px] text-[var(--ul-text-muted)]">
                      {bytesToHex(encodeTextUtf8(frag.payloadText))}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </section>

      {/* Recent Messages */}
      <section className="ul-stagger-4 border-t border-ul-border pt-6">
        <h2 className="mb-4 text-[14px] font-semibold text-[var(--ul-text-primary)]">
          Recent messages
        </h2>
        {history.length === 0 ? (
          <p className="py-4 text-[13px] text-[var(--ul-text-muted)]">
            No messages sent during this session.
          </p>
        ) : (
          <ul className="divide-y divide-ul-border">
            {history.map((item) => (
              <li key={item.id} className="flex flex-wrap items-baseline justify-between gap-4 py-3.5">
                <div className="min-w-0">
                  <p className="text-[14px] font-medium text-[var(--ul-text-primary)]">{item.text}</p>
                  <p className="mt-0.5 font-mono text-[11px] text-[var(--ul-text-muted)]">
                    {item.timestamp} · {item.byteCount} B · {item.fragments} packet
                    {item.fragments === 1 ? "" : "s"} (seq {item.sequences}) · {item.origin}
                  </p>
                </div>
                <span className="text-[12px] font-medium text-[var(--ul-text-secondary)]">
                  {item.status}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
