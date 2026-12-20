import { useState } from "react";
import { Cpu, SearchCheck } from "lucide-react";
import { StatusBadge } from "../components/StatusBadge";
import { bytesToBits, bytesToHex, hexToBytes } from "../core/encoding";
import { encodeTextPacket } from "../core/packet";
import {
  type ReceptionResult,
  receivePacketFromBits,
} from "../core/receiver";
import { getStoreState } from "../services/staticStore";

export function ReceiverPage() {
  const [rawInput, setRawInput] = useState("");
  const [inputMode, setInputMode] = useState<"hex" | "bits">("hex");
  const [timedOut, setTimedOut] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ReceptionResult | null>(null);

  const loadExample = () => {
    const lastTx = getStoreState().lastSimulatedTx;
    if (lastTx && inputMode === "hex") {
      setRawInput(lastTx.frameHex);
      setError(null);
      return;
    }
    const pkt = encodeTextPacket("UltraLink 40kHz", 7);
    if (inputMode === "hex") {
      setRawInput(bytesToHex(pkt.rawBytes));
    } else {
      setRawInput(bytesToBits(pkt.rawBytes).join(""));
    }
    setError(null);
  };

  const handleDecode = () => {
    setError(null);
    try {
      let bits: number[];
      if (inputMode === "hex") {
        bits = bytesToBits(hexToBytes(rawInput));
      } else {
        const cleaned = rawInput.replace(/\s+/g, "");
        bits = Array.from(cleaned).map((ch) => {
          if (ch !== "0" && ch !== "1") {
            throw new Error(`Invalid bit character '${ch}'. Expected only 0 or 1.`);
          }
          return Number(ch);
        });
      }
      setResult(receivePacketFromBits(bits, timedOut));
    } catch (err) {
      setResult(null);
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const tone =
    result?.state === "CRC_VALID"
      ? "success"
      : result?.state === "CRC_ERROR" ||
          result?.state === "INVALID_PACKET" ||
          result?.state === "TIMEOUT"
        ? "danger"
        : "warning";

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-navy-700 bg-navy-900/70 p-4">
        <div>
          <div className="flex items-center gap-2 text-sm font-medium text-slate-100">
            <Cpu className="h-4 w-4 text-ul-accent" />
            Frame Receiver & CRC-16 Validator (Phase 2)
          </div>
          <p className="mt-0.5 text-xs text-slate-400">
            Detects preamble <span className="font-mono text-slate-300">0x55555555</span>,
            sync <span className="font-mono text-slate-300">0xD391</span>, big-endian
            length/CRC, and strictly decodes UTF-8 without silently correcting corrupted bits.
          </p>
        </div>
        <StatusBadge tone="info">SIMULATED</StatusBadge>
      </div>

      <section className="rounded-lg border border-navy-700 bg-navy-850 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setInputMode("hex")}
              className={`rounded border px-3 py-1 text-xs font-medium ${
                inputMode === "hex"
                  ? "border-ul-accent/40 bg-ul-pill text-cyan-200"
                  : "border-navy-600 bg-navy-900 text-slate-400"
              }`}
            >
              Hex Frame
            </button>
            <button
              type="button"
              onClick={() => setInputMode("bits")}
              className={`rounded border px-3 py-1 text-xs font-medium ${
                inputMode === "bits"
                  ? "border-ul-accent/40 bg-ul-pill text-cyan-200"
                  : "border-navy-600 bg-navy-900 text-slate-400"
              }`}
            >
              MSB-First Bits
            </button>
          </div>
          <button
            type="button"
            onClick={loadExample}
            className="rounded border border-navy-600 bg-navy-900 px-3 py-1 text-xs text-slate-300 hover:border-signal-cyan"
          >
            Load Sample Packet
          </button>
        </div>

        <textarea
          value={rawInput}
          onChange={(e) => setRawInput(e.target.value)}
          rows={4}
          placeholder={
            inputMode === "hex"
              ? "Paste hex bytes, e.g. 55 55 55 55 D3 91 00 00 00 78 17"
              : "Paste MSB-first binary digits (0/1)..."
          }
          className="w-full rounded border border-navy-600 bg-navy-950 p-3 font-mono text-xs text-slate-100 focus:border-signal-cyan focus:outline-none"
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="flex items-center gap-2 text-xs text-slate-300">
            <input
              type="checkbox"
              checked={timedOut}
              onChange={(e) => setTimedOut(e.target.checked)}
              className="rounded border-navy-600 bg-navy-950 accent-amber-400"
            />
            Simulate timeout if frame is incomplete
          </label>
          <button
            type="button"
            onClick={handleDecode}
            className="inline-flex items-center gap-2 rounded-md border rounded-full bg-ul-cta px-5 py-2 text-[13px] font-medium text-ul-cta-ink transition-opacity hover:opacity-90"
          >
            <SearchCheck className="h-4 w-4" />
            Decode & Validate Frame
          </button>
        </div>
      </section>

      {error && (
        <div className="rounded border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-200">
          {error}
        </div>
      )}

      {result && (
        <section className="rounded-lg border border-navy-700 bg-navy-850 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Reception Result
            </h3>
            <StatusBadge tone={tone}>{result.state}</StatusBadge>
          </div>
          <div className="text-xs text-slate-400">
            State trace:{" "}
            <span className="font-mono text-cyan-300">
              {result.stateHistory.join(" → ")}
            </span>
          </div>
          <dl className="grid gap-3 text-xs sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded border border-navy-700 bg-navy-900 p-3">
              <dt className="text-slate-400">Sequence</dt>
              <dd className="mt-1 font-mono text-slate-100">
                {result.sequenceNumber ?? "—"}
              </dd>
            </div>
            <div className="rounded border border-navy-700 bg-navy-900 p-3">
              <dt className="text-slate-400">Payload Length</dt>
              <dd className="mt-1 font-mono text-slate-100">
                {result.lengthBytes !== null ? `${result.lengthBytes} bytes` : "—"}
              </dd>
            </div>
            <div className="rounded border border-navy-700 bg-navy-900 p-3">
              <dt className="text-slate-400">Expected CRC</dt>
              <dd className="mt-1 font-mono text-slate-100">
                {result.expectedCrcHex ? `0x${result.expectedCrcHex}` : "—"}
              </dd>
            </div>
            <div className="rounded border border-navy-700 bg-navy-900 p-3">
              <dt className="text-slate-400">Received CRC</dt>
              <dd className="mt-1 font-mono text-slate-100">
                {result.receivedCrcHex ? `0x${result.receivedCrcHex}` : "—"}
              </dd>
            </div>
          </dl>
          <div>
            <div className="mb-1 text-xs text-slate-400">Decoded Message</div>
            <div className="rounded border border-navy-700 bg-navy-950 p-3 font-mono text-sm text-slate-100">
              {result.decodedText !== null
                ? result.decodedText
                : result.errorMessage ?? "(none)"}
            </div>
          </div>
          {result.decodedText !== null && result.errorMessage && (
            <div className="text-xs text-amber-300">{result.errorMessage}</div>
          )}
        </section>
      )}
    </div>
  );
}
