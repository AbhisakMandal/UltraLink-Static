import { ArrowRight, Radio, Send, Waves } from "lucide-react";
import { StatusBadge } from "./StatusBadge";

interface ChannelFlowCardProps {
  txStatus: string;
  txTone: "success" | "info" | "warning" | "danger" | "neutral";
  rxStatus: string;
  rxTone: "success" | "info" | "warning" | "danger" | "neutral";
  carrierLabel: string;
  modeLabel: string;
}

export function ChannelFlowCard({
  txStatus,
  txTone,
  rxStatus,
  rxTone,
  carrierLabel,
  modeLabel,
}: ChannelFlowCardProps) {
  return (
    <section
      aria-label="One-way communication flow"
      className="ul-card rounded-lg p-4"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            One-Way Communication Path
          </h2>
          <p className="mt-0.5 text-[11px] text-slate-400">
            Unidirectional acoustic link — no automatic return channel or ACK.
          </p>
        </div>
        <StatusBadge tone="info">{modeLabel}</StatusBadge>
      </div>

      <div className="grid items-center gap-3 md:grid-cols-[1fr_auto_1fr_auto_1fr]">
        <div className="rounded-md border border-navy-700 bg-navy-900 p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-100">
              <Send className="h-3.5 w-3.5 text-signal-blue" /> Transmitter (TX)
            </span>
            <StatusBadge tone={txTone}>{txStatus}</StatusBadge>
          </div>
          <p className="mt-1.5 text-[11px] text-slate-400">
            Frames UTF-8 payload (max 64 B HW) and gates 40 kHz OOK carrier.
          </p>
        </div>

        <ArrowRight className="mx-auto hidden h-4 w-4 text-slate-500 md:block" />

        <div className="rounded-md border border-dashed border-navy-600 bg-navy-900/70 p-3 text-center">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-300">
            <Waves className="h-3.5 w-3.5" /> Ultrasonic Channel
          </div>
          <div className="mt-1 font-mono text-[11px] text-slate-300">
            {carrierLabel} · OOK · 1-Way
          </div>
          <p className="mt-0.5 text-[10px] text-slate-500">
            Air acoustic medium (simulated until bench hardware connected)
          </p>
        </div>

        <ArrowRight className="mx-auto hidden h-4 w-4 text-slate-500 md:block" />

        <div className="rounded-md border border-navy-700 bg-navy-900 p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-100">
              <Radio className="h-3.5 w-3.5 text-signal-cyan" /> Receiver (RX)
            </span>
            <StatusBadge tone={rxTone}>{rxStatus}</StatusBadge>
          </div>
          <p className="mt-1.5 text-[11px] text-slate-400">
            Read-only listener: sync detection, CRC-16 check, UTF-8 decode.
          </p>
        </div>
      </div>
    </section>
  );
}
