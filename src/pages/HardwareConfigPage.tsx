import { Cpu } from "lucide-react";
import { MetricCard } from "../components/MetricCard";
import { StatusBadge } from "../components/StatusBadge";
import type { SystemSnapshot } from "../types/system";

interface HardwareConfigPageProps {
  snapshot: SystemSnapshot;
}

const PROVISIONAL_PINS = [
  ["D9 (OC1A / Timer1)", "TX carrier gate (40.000 kHz CTC, OCR1A = 199)", "PROVISIONAL"],
  ["D2 / Digital In", "LM393 comparator output (external pull-up required)", "PROVISIONAL"],
  ["5V / GND", "Analog front-end supply & shared reference ground", "PROVISIONAL"],
  ["USB Serial (115200)", "@CMD / @RSP * CRC-16 control plane (Layer 1)", "DEFINED"],
];

export function HardwareConfigPage({ snapshot }: HardwareConfigPageProps) {
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-navy-700 bg-navy-900/70 p-4">
        <div>
          <div className="flex items-center gap-2 text-sm font-medium text-slate-100">
            <Cpu className="h-4 w-4 text-ul-accent" />
            Hardware Architecture &amp; Configuration (Reference View)
          </div>
          <p className="mt-0.5 text-xs text-slate-400">
            Physical hardware is <strong>not connected</strong> in UltraLink Static Showcase. This
            view documents the real intended single-UNO architecture.
          </p>
        </div>
        <StatusBadge tone="danger">NOT CONNECTED</StatusBadge>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="Connection State"
          value="OFFLINE"
          subtitle="Hosted static browser demo"
          badge="HARDWARE"
          badgeTone="neutral"
        />
        <MetricCard
          label="Target MCU"
          value="UNO R3"
          subtitle="1× ATmega328P (16 MHz, 2 KB SRAM)"
        />
        <MetricCard
          label="Firmware SRAM"
          value="596 B"
          subtitle="29% of 2,048 B · 7,568 B Flash (23%)"
        />
        <MetricCard
          label="HW Max Payload"
          value="64 B"
          subtitle="vs 1,024 B software simulation cap"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="space-y-3 rounded-lg border border-navy-700 bg-navy-850 p-4 text-xs">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Intended TX / RX Component Stack
          </h3>
          <dl className="grid grid-cols-[140px_1fr] gap-y-2 text-slate-300">
            <dt className="text-slate-500">Controller</dt>
            <dd className="font-mono">1× Arduino UNO R3 (no second MCU / ESP32 / FPGA)</dd>
            <dt className="text-slate-500">Transducers</dt>
            <dd className="font-mono">TCT40-16R ultrasonic pair (~40 kHz nominal)</dd>
            <dt className="text-slate-500">TX Driver</dt>
            <dd className="font-mono">External driver stage required (never direct GPIO)</dd>
            <dt className="text-slate-500">RX Front-End</dt>
            <dd className="font-mono">Amp → 40 kHz BPF → LM393 comparator + pull-up</dd>
            <dt className="text-slate-500">Architecture</dt>
            <dd className="font-mono">Strictly one-way TX → Channel → RX (no ACK)</dd>
            <dt className="text-slate-500">Live Drive Gate</dt>
            <dd className="font-mono">ULTRALINK_ENABLE_LIVE_DRIVE = 0 (safety locked)</dd>
          </dl>
        </section>

        <section className="space-y-3 rounded-lg border border-navy-700 bg-navy-850 p-4 text-xs">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Provisional Pin Map (Not Final)
          </h3>
          <div className="divide-y divide-navy-700/60">
            {PROVISIONAL_PINS.map(([pin, role, state]) => (
              <div key={pin} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <div>
                  <div className="font-mono font-medium text-slate-100">{pin}</div>
                  <div className="text-slate-400">{role}</div>
                </div>
                <StatusBadge tone={state === "DEFINED" ? "info" : "warning"}>{state}</StatusBadge>
              </div>
            ))}
          </div>
        </section>
      </div>

      <section className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-4 text-xs leading-relaxed text-amber-200">
        <strong>Honest Status:</strong> Physical ultrasonic bench testing (Tests A–H) has{" "}
        <strong>not</strong> been performed yet. Web Serial API availability in this browser:{" "}
        <span className="font-mono">
          {snapshot.webSerialSupported
            ? "Detected (not enabled in showcase)"
            : "Unavailable in this browser"}
        </span>
        . To connect a physical Arduino UNO R3, run the full <strong>UltraLink</strong> desktop or
        local FastAPI application.
      </section>
    </div>
  );
}
