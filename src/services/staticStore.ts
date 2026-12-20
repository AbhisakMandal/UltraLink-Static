/**
 * Local browser persistence & mathematically honest analytics engine for UltraLink Static Showcase.
 * Replaces SQLite + FastAPI persistence using localStorage with an in-memory fallback.
 * Seeded demonstration records are generated deterministically via the real TypeScript
 * communication & experiment engines — never invented telemetry.
 */

import { bytesToHex } from "../core/encoding";
import {
  type BerSnrExperimentResult,
  type ModulationComparisonResult,
  runStandaloneBerVsSnr,
} from "../core/experiments";
import { encodeTextPacket, PREAMBLE_BYTES, SYNC_WORD_BYTES } from "../core/packet";
import type { SimulationRunOutput } from "../core/simulation";
import { downloadCsv, downloadJson } from "./exporters";
import type {
  AnalyticsSummary,
  DataOrigin,
  ErrorAnalysisData,
  ExperimentRecord,
  ExperimentResultPoint,
  PacketRecord,
  PacketSourceType,
  PerformanceAnalysisData,
  SystemEventRecord,
  TrendsData,
} from "./staticProtocol";

const STORE_KEY = "ultralink.static.store.v1";

export interface StaticStoreState {
  version: 1;
  nextExperimentId: number;
  nextPointId: number;
  nextPacketId: number;
  nextEventId: number;
  experiments: ExperimentRecord[];
  packets: PacketRecord[];
  events: SystemEventRecord[];
  /** Most recent simulated frame sent in this browser session (read by Receiver Monitor). */
  lastSimulatedTx: {
    timestamp: string;
    message: string;
    frameHex: string;
    sequenceNumber: number;
    byteCount: number;
    crcHex: string;
    fragmentCount: number;
  } | null;
}

type Listener = () => void;
const listeners = new Set<Listener>();
let memoryFallback: StaticStoreState | null = null;

function crcHex(crc: number): string {
  return `0x${crc.toString(16).toUpperCase().padStart(4, "0")}`;
}

function buildBerExperimentRecord(
  id: number,
  pointStartId: number,
  name: string,
  createdAt: string,
  run: BerSnrExperimentResult,
  notes: string,
  measuredExecMs: number | null = null
): { record: ExperimentRecord; nextPointId: number } {
  let pid = pointStartId;
  let totalBits = 0;
  let totalErr = 0;
  const results: ExperimentResultPoint[] = run.points.map((pt, idx) => {
    totalBits += pt.totalTransmittedBits;
    totalErr += pt.totalErroneousBits;
    const txDurMs = (pt.totalTransmittedBits / run.bitRateBps) * 1000;
    return {
      id: pid++,
      experiment_id: id,
      point_index: idx,
      snr_db: pt.targetSnrDb,
      ber: pt.ber,
      packet_success_rate: null,
      throughput_bps: pt.ber !== null ? Math.max(0, run.bitRateBps * (1 - pt.ber)) : null,
      transmission_duration_ms: Number(txDurMs.toFixed(2)),
      // Strictly null unless genuine timestamps or explicit simulated delay exist.
      latency_ms: null,
      signal_power: null,
      noise_power: null,
      total_transmitted_bits: pt.totalTransmittedBits,
      erroneous_bits: pt.totalErroneousBits,
      uncertain_symbols: pt.uncertainSymbols,
      metrics: { measured_snr_db_avg: pt.measuredSnrDbAvg },
      metadata: { source: "browser_seed", repetitions: pt.repetitions },
    };
  });

  const avgBer = totalBits > 0 ? totalErr / totalBits : null;
  const bestThroughput =
    results.reduce<number | null>((acc, p) => {
      if (p.throughput_bps === null) return acc;
      return acc === null ? p.throughput_bps : Math.max(acc, p.throughput_bps);
    }, null);

  return {
    nextPointId: pid,
    record: {
      id,
      created_at: createdAt,
      name,
      description: `Seeded demonstration ${run.scheme} BER vs SNR sweep executed in browser.`,
      experiment_type: "ber_vs_snr",
      preset: "noise_vs_ber",
      modulation_scheme: run.scheme,
      bit_rate_bps: run.bitRateBps,
      sample_rate_hz: run.sampleRateHz,
      snr_config: {
        min_db: run.points[0]?.targetSnrDb ?? 0,
        max_db: run.points[run.points.length - 1]?.targetSnrDb ?? 0,
      },
      num_bits: run.numBitsPerRepetition,
      repetitions: run.repetitions,
      parameters: {
        scheme: run.scheme,
        bit_rate_bps: run.bitRateBps,
        sample_rate_hz: run.sampleRateHz,
        num_bits: run.numBitsPerRepetition,
        repetitions: run.repetitions,
        seed: run.seed,
      },
      summary: {
        total_transmitted_bits: totalBits,
        total_erroneous_bits: totalErr,
        avg_ber: avgBer,
        low_sample_warning: totalBits < 1000,
      },
      notes,
      execution_duration_ms: measuredExecMs,
      data_origin: "SIMULATED",
      status: "COMPLETED",
      error_message: null,
      avg_ber: avgBer,
      packet_success_rate: null,
      throughput_bps: bestThroughput,
      total_transmitted_bits: totalBits,
      results,
    },
  };
}

function createSeededState(): StaticStoreState {
  const now = Date.now();
  const ts = (minsAgo: number) => new Date(now - minsAgo * 60_000).toISOString();

  let nextPointId = 1;
  const t0 = typeof performance !== "undefined" ? performance.now() : 0;
  const ookRun = runStandaloneBerVsSnr({
    scheme: "OOK",
    snrMinDb: -4,
    snrMaxDb: 12,
    snrStepDb: 4,
    bitRateBps: 2000,
    sampleRateHz: 160_000,
    numBits: 80,
    repetitions: 2,
    seed: 42,
  });
  const t1 = typeof performance !== "undefined" ? performance.now() : 0;
  const fskRun = runStandaloneBerVsSnr({
    scheme: "FSK",
    snrMinDb: -4,
    snrMaxDb: 12,
    snrStepDb: 4,
    bitRateBps: 2000,
    sampleRateHz: 160_000,
    numBits: 80,
    repetitions: 2,
    seed: 77,
  });
  const t2 = typeof performance !== "undefined" ? performance.now() : 0;
  const askRun = runStandaloneBerVsSnr({
    scheme: "ASK",
    snrMinDb: -4,
    snrMaxDb: 12,
    snrStepDb: 4,
    bitRateBps: 2000,
    sampleRateHz: 160_000,
    numBits: 80,
    repetitions: 2,
    seed: 99,
  });
  const t3 = typeof performance !== "undefined" ? performance.now() : 0;
  const ms = (a: number, b: number) =>
    typeof performance !== "undefined" ? Number(Math.max(0.01, b - a).toFixed(2)) : null;

  const e1 = buildBerExperimentRecord(
    1,
    nextPointId,
    "Demo: OOK BER vs SNR (seed 42)",
    ts(180),
    ookRun,
    "Pre-seeded browser simulation (SIMULATED). Low sample count shown honestly.",
    ms(t0, t1)
  );
  nextPointId = e1.nextPointId;
  const e2 = buildBerExperimentRecord(
    2,
    nextPointId,
    "Demo: FSK BER vs SNR (seed 77)",
    ts(120),
    fskRun,
    "Pre-seeded browser simulation (SIMULATED). Unsmoothed raw points.",
    ms(t1, t2)
  );
  nextPointId = e2.nextPointId;
  const e3 = buildBerExperimentRecord(
    3,
    nextPointId,
    "Demo: ASK BER vs SNR (seed 99)",
    ts(65),
    askRun,
    "Pre-seeded browser simulation (SIMULATED). Amplitude envelope detection.",
    ms(t2, t3)
  );
  nextPointId = e3.nextPointId;

  const mkPkt = (
    id: number,
    text: string,
    seq: number,
    minutesAgo: number,
    sourceType: PacketSourceType,
    corruptLastByte = false
  ): PacketRecord => {
    const pkt = encodeTextPacket(text, seq);
    const frame = pkt.rawBytes.slice();
    if (corruptLastByte) {
      frame[frame.length - 1] ^= 0xff;
    }
    const rxCrc = ((frame[frame.length - 2] << 8) | frame[frame.length - 1]) >>> 0;
    return {
      id,
      experiment_id: null,
      created_at: ts(minutesAgo),
      sequence_number: seq,
      payload_length: pkt.payload.length,
      payload_text: corruptLastByte ? null : text,
      payload_hex: bytesToHex(pkt.payload),
      preamble_hex: bytesToHex(PREAMBLE_BYTES),
      sync_hex: bytesToHex(SYNC_WORD_BYTES),
      received_crc_hex: crcHex(rxCrc),
      expected_crc_hex: crcHex(pkt.crc),
      crc_valid: !corruptLastByte,
      reception_status: corruptLastByte ? "CRC_ERROR" : "CRC_VALID",
      frame_hex: bytesToHex(frame),
      source_type: sourceType,
      data_origin: "SIMULATED",
      error_message: corruptLastByte
        ? `CRC mismatch: expected ${crcHex(pkt.crc)}, got ${crcHex(rxCrc)}`
        : null,
    };
  };

  const packets: PacketRecord[] = [
    mkPkt(4, "HELLO UNO", 1, 24, "SIMULATED", false),
    mkPkt(3, "UltraLink 40kHz", 2, 48, "SIMULATED", false),
    mkPkt(2, "123456789", 3, 95, "MANUAL", false),
    mkPkt(1, "DEMO CRC FAIL", 4, 140, "MANUAL", true),
  ];

  const events: SystemEventRecord[] = [
    {
      id: 4,
      created_at: ts(24),
      category: "SIM_TX",
      severity: "info",
      message: 'Seeded simulated frame "HELLO UNO" (seq 1, 20 B on air).',
      data_origin: "SIMULATED",
    },
    {
      id: 3,
      created_at: ts(65),
      category: "EXPERIMENT",
      severity: "info",
      message: "Completed seeded ASK BER vs SNR sweep (80 bits × 2 reps, SIMULATED).",
      data_origin: "SIMULATED",
    },
    {
      id: 2,
      created_at: ts(140),
      category: "CRC_ERROR",
      severity: "warning",
      message: "Deliberately corrupted MANUAL demo frame flagged CRC_ERROR.",
      data_origin: "MANUAL",
    },
    {
      id: 1,
      created_at: ts(185),
      category: "SHOWCASE",
      severity: "info",
      message: "UltraLink Static Showcase initialized in browser localStorage (no backend).",
      data_origin: "SIMULATED",
    },
  ];

  return {
    version: 1,
    nextExperimentId: 4,
    nextPointId,
    nextPacketId: 5,
    nextEventId: 5,
    experiments: [e3.record, e2.record, e1.record],
    packets,
    events,
    lastSimulatedTx: null,
  };
}

function readRaw(): StaticStoreState {
  if (memoryFallback) return memoryFallback;
  if (typeof window !== "undefined") {
    try {
      const raw = window.localStorage.getItem(STORE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as StaticStoreState;
        if (parsed && parsed.version === 1 && Array.isArray(parsed.experiments)) {
          return parsed;
        }
      }
    } catch {
      // fall through to seed
    }
  }
  const seeded = createSeededState();
  writeRaw(seeded);
  return seeded;
}

function writeRaw(state: StaticStoreState): void {
  memoryFallback = state;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORE_KEY, JSON.stringify(state));
    } catch {
      // keep in-memory copy when storage is unavailable
    }
  }
  for (const fn of listeners) fn();
}

export function subscribeStore(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getStoreState(): StaticStoreState {
  return readRaw();
}

export function resetStoreToDemo(): StaticStoreState {
  memoryFallback = null;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.removeItem(STORE_KEY);
    } catch {
      // ignore
    }
  }
  const seeded = createSeededState();
  writeRaw(seeded);
  return seeded;
}

export function addSystemEvent(
  category: string,
  message: string,
  severity: "info" | "warning" | "error" = "info",
  dataOrigin: DataOrigin | "MANUAL" = "SIMULATED"
): SystemEventRecord {
  const state = readRaw();
  const ev: SystemEventRecord = {
    id: state.nextEventId++,
    created_at: new Date().toISOString(),
    category,
    severity,
    message,
    data_origin: dataOrigin,
  };
  state.events.unshift(ev);
  if (state.events.length > 200) state.events.length = 200;
  writeRaw(state);
  return ev;
}

export function recordPacketEntry(entry: Omit<PacketRecord, "id" | "created_at">): PacketRecord {
  const state = readRaw();
  const rec: PacketRecord = {
    ...entry,
    id: state.nextPacketId++,
    created_at: new Date().toISOString(),
  };
  state.packets.unshift(rec);
  writeRaw(state);
  return rec;
}

export function setLastSimulatedTx(tx: StaticStoreState["lastSimulatedTx"]): void {
  const state = readRaw();
  state.lastSimulatedTx = tx;
  writeRaw(state);
}

export function recordSimulationRun(output: SimulationRunOutput, label = "OOK Sim Run"): ExperimentRecord {
  const state = readRaw();
  const expId = state.nextExperimentId++;
  const pid = state.nextPointId++;
  const rec: ExperimentRecord = {
    id: expId,
    created_at: new Date().toISOString(),
    name: `${label} (seq ${output.packet.sequenceNumber})`,
    description: "Browser-side Phase 2 OOK simulation run.",
    experiment_type: "ook_simulation",
    preset: null,
    modulation_scheme: "OOK",
    bit_rate_bps:
      output.metrics.transmissionDurationMs && output.metrics.transmissionDurationMs > 0
        ? Math.round((output.metrics.totalTransmittedBits / output.metrics.transmissionDurationMs) * 1000)
        : null,
    sample_rate_hz: null,
    snr_config: { snr_db: output.snrDb },
    num_bits: output.metrics.totalTransmittedBits,
    repetitions: 1,
    parameters: { sequence_number: output.packet.sequenceNumber },
    summary: {
      reception_state: output.reception.state,
      crc_valid: output.reception.crcValid,
      erroneous_bits: output.metrics.erroneousBits,
    },
    notes: "Recorded locally in browser (SIMULATED). No hardware involved.",
    execution_duration_ms: null,
    data_origin: "SIMULATED",
    status: "COMPLETED",
    error_message: output.reception.errorMessage,
    avg_ber: output.metrics.bitErrorRate,
    packet_success_rate: output.metrics.packetSuccessRate,
    throughput_bps: output.metrics.payloadThroughputBps,
    total_transmitted_bits: output.metrics.totalTransmittedBits,
    results: [
      {
        id: pid,
        experiment_id: expId,
        point_index: 0,
        snr_db: output.snrDb,
        ber: output.metrics.bitErrorRate,
        packet_success_rate: output.metrics.packetSuccessRate,
        throughput_bps: output.metrics.payloadThroughputBps,
        transmission_duration_ms: output.metrics.transmissionDurationMs,
        latency_ms: output.metrics.latencyMs,
        signal_power: null,
        noise_power: null,
        total_transmitted_bits: output.metrics.totalTransmittedBits,
        erroneous_bits: output.metrics.erroneousBits,
        uncertain_symbols: output.uncertainIndices.length,
        metrics: { reception_state: output.reception.state },
        metadata: { source: "transmitter_monitor" },
      },
    ],
  };
  state.experiments.unshift(rec);
  state.events.unshift({
    id: state.nextEventId++,
    created_at: rec.created_at,
    category: "SIM_RUN",
    severity: output.reception.crcValid ? "info" : "warning",
    message: `OOK run seq ${output.packet.sequenceNumber}: ${output.reception.state} (BER ${
      output.metrics.bitErrorRate === null ? "—" : output.metrics.bitErrorRate.toFixed(4)
    }).`,
    data_origin: "SIMULATED",
  });
  writeRaw(state);
  return rec;
}

export function recordBerExperiment(run: BerSnrExperimentResult, customName?: string): ExperimentRecord {
  const state = readRaw();
  const id = state.nextExperimentId++;
  const built = buildBerExperimentRecord(
    id,
    state.nextPointId,
    customName || `${run.scheme} BER vs SNR (seed ${run.seed})`,
    new Date().toISOString(),
    run,
    "Executed in browser via standalone TypeScript engine (SIMULATED)."
  );
  state.nextPointId = built.nextPointId;
  state.experiments.unshift(built.record);
  state.events.unshift({
    id: state.nextEventId++,
    created_at: built.record.created_at,
    category: "EXPERIMENT",
    severity: "info",
    message: `Saved ${built.record.name} (${built.record.total_transmitted_bits} bits, SIMULATED).`,
    data_origin: "SIMULATED",
  });
  writeRaw(state);
  return built.record;
}

export function recordComparisonExperiment(cmp: ModulationComparisonResult): ExperimentRecord {
  const state = readRaw();
  const id = state.nextExperimentId++;
  let pid = state.nextPointId;
  let totalBits = 0;
  let totalErr = 0;
  const results: ExperimentResultPoint[] = cmp.entries.map((entry, idx) => {
    totalBits += entry.totalBits;
    totalErr += entry.erroneousBits;
    return {
      id: pid++,
      experiment_id: id,
      point_index: idx,
      snr_db: entry.measuredSnrDb,
      ber: entry.ber,
      packet_success_rate: null,
      throughput_bps: entry.ber !== null ? Math.max(0, entry.bitRateBps * (1 - entry.ber)) : null,
      transmission_duration_ms: entry.transmissionDurationMs,
      latency_ms: null,
      signal_power: entry.signalPower,
      noise_power: null,
      total_transmitted_bits: entry.totalBits,
      erroneous_bits: entry.erroneousBits,
      uncertain_symbols: entry.uncertainSymbols,
      metrics: { scheme: entry.scheme, estimated_bw_hz: entry.estimatedBandwidthHz },
      metadata: { target_snr_db: entry.targetSnrDb },
    };
  });
  state.nextPointId = pid;
  const rec: ExperimentRecord = {
    id,
    created_at: new Date().toISOString(),
    name: `Modulation Compare @ ${cmp.targetSnrDb} dB (seed ${cmp.seed})`,
    description: "Side-by-side OOK, ASK, and FSK comparison on identical bit sequences.",
    experiment_type: "modulation_comparison",
    preset: "modulation_comparison",
    modulation_scheme: "OOK/ASK/FSK",
    bit_rate_bps: cmp.entries[0]?.bitRateBps ?? null,
    sample_rate_hz: null,
    snr_config: { target_snr_db: cmp.targetSnrDb },
    num_bits: cmp.entries[0]?.totalBits ?? null,
    repetitions: 1,
    parameters: { seed: cmp.seed, target_snr_db: cmp.targetSnrDb },
    summary: { comparison_notes: cmp.comparisonNotes },
    notes: "SIMULATED in browser.",
    execution_duration_ms: null,
    data_origin: "SIMULATED",
    status: "COMPLETED",
    error_message: null,
    avg_ber: totalBits > 0 ? totalErr / totalBits : null,
    packet_success_rate: null,
    throughput_bps: null,
    total_transmitted_bits: totalBits,
    results,
  };
  state.experiments.unshift(rec);
  state.events.unshift({
    id: state.nextEventId++,
    created_at: rec.created_at,
    category: "EXPERIMENT",
    severity: "info",
    message: `Saved modulation comparison @ ${cmp.targetSnrDb} dB (SIMULATED).`,
    data_origin: "SIMULATED",
  });
  writeRaw(state);
  return rec;
}

export function listExperiments(filters: {
  search?: string;
  modulation_scheme?: string;
  data_origin?: string;
  sort_by?: "created_at" | "ber" | "bit_rate";
  sort_order?: "asc" | "desc";
  page?: number;
  page_size?: number;
} = {}): { items: ExperimentRecord[]; total: number; page: number; page_size: number } {
  const state = readRaw();
  let rows = state.experiments.slice();
  if (filters.search) {
    const q = filters.search.trim().toLowerCase();
    rows = rows.filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q) ||
        (r.modulation_scheme ?? "").toLowerCase().includes(q)
    );
  }
  if (filters.modulation_scheme) {
    rows = rows.filter((r) =>
      (r.modulation_scheme ?? "").toUpperCase().includes(filters.modulation_scheme!.toUpperCase())
    );
  }
  if (filters.data_origin) {
    rows = rows.filter((r) => r.data_origin === filters.data_origin);
  }
  const dir = filters.sort_order === "asc" ? 1 : -1;
  rows.sort((a, b) => {
    if (filters.sort_by === "ber") {
      return ((a.avg_ber ?? -1) - (b.avg_ber ?? -1)) * dir;
    }
    if (filters.sort_by === "bit_rate") {
      return ((a.bit_rate_bps ?? -1) - (b.bit_rate_bps ?? -1)) * dir;
    }
    return a.created_at.localeCompare(b.created_at) * dir;
  });

  const page = Math.max(1, filters.page ?? 1);
  const pageSize = Math.max(1, filters.page_size ?? 15);
  const start = (page - 1) * pageSize;
  return {
    items: rows.slice(start, start + pageSize),
    total: rows.length,
    page,
    page_size: pageSize,
  };
}

export function getExperimentById(id: number): ExperimentRecord | null {
  return readRaw().experiments.find((e) => e.id === id) ?? null;
}

export function duplicateExperiment(id: number): ExperimentRecord | null {
  const state = readRaw();
  const orig = state.experiments.find((e) => e.id === id);
  if (!orig) return null;
  const newId = state.nextExperimentId++;
  let pid = state.nextPointId;
  const copy: ExperimentRecord = {
    ...orig,
    id: newId,
    created_at: new Date().toISOString(),
    name: `${orig.name} (copy)`,
    results: orig.results.map((pt) => ({ ...pt, id: pid++, experiment_id: newId })),
  };
  state.nextPointId = pid;
  state.experiments.unshift(copy);
  state.events.unshift({
    id: state.nextEventId++,
    created_at: copy.created_at,
    category: "EXPERIMENT",
    severity: "info",
    message: `Duplicated experiment "${orig.name}" as #${newId}.`,
    data_origin: copy.data_origin,
  });
  writeRaw(state);
  return copy;
}

export function deleteExperiment(id: number): boolean {
  const state = readRaw();
  const idx = state.experiments.findIndex((e) => e.id === id);
  if (idx < 0) return false;
  const [removed] = state.experiments.splice(idx, 1);
  state.events.unshift({
    id: state.nextEventId++,
    created_at: new Date().toISOString(),
    category: "EXPERIMENT",
    severity: "warning",
    message: `Deleted experiment "${removed.name}" (#${id}) from browser store.`,
    data_origin: removed.data_origin,
  });
  writeRaw(state);
  return true;
}

export function listPackets(filters: {
  data_origin?: string;
  source_type?: string;
  crc_valid?: boolean;
  search?: string;
  page?: number;
  page_size?: number;
} = {}): { items: PacketRecord[]; total: number; page: number; page_size: number } {
  const state = readRaw();
  let rows = state.packets.slice();
  if (filters.data_origin) {
    rows = rows.filter((p) => p.data_origin === filters.data_origin);
  }
  if (filters.source_type) {
    rows = rows.filter((p) => p.source_type === filters.source_type);
  }
  if (filters.crc_valid !== undefined) {
    rows = rows.filter((p) => p.crc_valid === filters.crc_valid);
  }
  if (filters.search) {
    const q = filters.search.trim().toLowerCase();
    rows = rows.filter(
      (p) =>
        (p.payload_text ?? "").toLowerCase().includes(q) ||
        p.frame_hex.toLowerCase().includes(q) ||
        String(p.sequence_number ?? "").includes(q)
    );
  }
  const page = Math.max(1, filters.page ?? 1);
  const pageSize = Math.max(1, filters.page_size ?? 25);
  const start = (page - 1) * pageSize;
  return {
    items: rows.slice(start, start + pageSize),
    total: rows.length,
    page,
    page_size: pageSize,
  };
}

export function listSystemEvents(limit = 12): SystemEventRecord[] {
  return readRaw().events.slice(0, limit);
}

// ---------- Analytics Aggregation (zero-denominator safe, NULL-honest latency) ----------

export function computeAnalyticsSummary(dataOrigin?: string): AnalyticsSummary {
  const state = readRaw();
  const filtered = dataOrigin
    ? state.experiments.filter((e) => e.data_origin === dataOrigin)
    : state.experiments;
  const originDist: Record<string, number> = {};
  const modDist: Record<string, number> = {};
  let totalBits = 0;
  let berSum = 0;
  let berCount = 0;
  let bestTp: number | null = null;
  let okCount = 0;
  let failCount = 0;

  for (const e of filtered) {
    originDist[e.data_origin] = (originDist[e.data_origin] ?? 0) + 1;
    if (e.modulation_scheme) {
      modDist[e.modulation_scheme] = (modDist[e.modulation_scheme] ?? 0) + 1;
    }
    totalBits += e.total_transmitted_bits;
    if (e.avg_ber !== null) {
      berSum += e.avg_ber;
      berCount++;
    }
    if (e.throughput_bps !== null) {
      bestTp = bestTp === null ? e.throughput_bps : Math.max(bestTp, e.throughput_bps);
    }
    if (e.status === "COMPLETED") okCount++;
    else failCount++;
  }

  let mostUsed: string | null = null;
  let mostCount = 0;
  for (const [k, v] of Object.entries(modDist)) {
    if (v > mostCount) {
      mostUsed = k;
      mostCount = v;
    }
  }

  const latest = filtered[0] ?? null;
  return {
    total_experiments: filtered.length,
    successful_experiments: okCount,
    failed_experiments: failCount,
    total_transmitted_bits: totalBits,
    average_ber: berCount > 0 ? berSum / berCount : null,
    best_throughput_bps: bestTp,
    most_used_modulation: mostUsed,
    hardware_operation_count: 0,
    latest_experiment: latest
      ? {
          id: latest.id,
          name: latest.name,
          experiment_type: latest.experiment_type,
          modulation_scheme: latest.modulation_scheme,
          status: latest.status,
          data_origin: latest.data_origin,
          created_at: latest.created_at,
        }
      : null,
    origin_distribution: originDist,
    modulation_distribution: modDist,
    filtered_origin: dataOrigin || "ALL",
    is_empty: filtered.length === 0,
  };
}

export function computeErrorAnalysis(dataOrigin?: string): ErrorAnalysisData {
  const state = readRaw();
  const exps = dataOrigin
    ? state.experiments.filter((e) => e.data_origin === dataOrigin)
    : state.experiments;
  const pkts = dataOrigin
    ? state.packets.filter((p) => p.data_origin === dataOrigin)
    : state.packets;

  let totalBits = 0;
  let totalErrors = 0;
  const points: ErrorAnalysisData["ber_vs_snr_points"] = [];
  const modMap = new Map<string, { bits: number; errs: number }>();

  for (const e of exps) {
    for (const pt of e.results) {
      const b = pt.total_transmitted_bits ?? 0;
      const err = pt.erroneous_bits ?? 0;
      totalBits += b;
      totalErrors += err;
      points.push({
        experiment_id: e.id,
        snr_db: pt.snr_db,
        ber: pt.ber,
        total_transmitted_bits: pt.total_transmitted_bits,
        erroneous_bits: pt.erroneous_bits,
        modulation_scheme: e.modulation_scheme,
        data_origin: e.data_origin,
        low_sample_warning: b < 1000,
      });
      const sch = (pt.metrics?.scheme as string) || e.modulation_scheme || "UNKNOWN";
      const cur = modMap.get(sch) ?? { bits: 0, errs: 0 };
      cur.bits += b;
      cur.errs += err;
      modMap.set(sch, cur);
    }
  }

  const crcValid = pkts.filter((p) => p.crc_valid).length;
  const crcInvalid = pkts.filter((p) => !p.crc_valid).length;
  const totalPkts = pkts.length;

  return {
    total_transmitted_bits: totalBits,
    total_bit_errors: totalErrors,
    aggregate_ber: totalBits > 0 ? totalErrors / totalBits : null,
    total_packets: totalPkts,
    successful_packets: crcValid,
    failed_packets: crcInvalid,
    crc_valid_count: crcValid,
    crc_invalid_count: crcInvalid,
    packet_success_rate: totalPkts > 0 ? crcValid / totalPkts : null,
    packet_loss_rate: totalPkts > 0 ? crcInvalid / totalPkts : null,
    packet_error_rate: totalPkts > 0 ? crcInvalid / totalPkts : null,
    ber_vs_snr_points: points,
    modulation_comparison: Array.from(modMap.entries()).map(([scheme, v]) => ({
      scheme,
      avg_ber: v.bits > 0 ? v.errs / v.bits : null,
      total_bits: v.bits,
      total_errors: v.errs,
    })),
    filtered_origin: dataOrigin || "ALL",
    statistical_note:
      "All points are unsmoothed raw browser simulations (SIMULATED). Sample counts under 1,000 bits carry statistical variance warnings.",
  };
}

export function computePerformanceAnalysis(dataOrigin?: string): PerformanceAnalysisData {
  const state = readRaw();
  const exps = dataOrigin
    ? state.experiments.filter((e) => e.data_origin === dataOrigin)
    : state.experiments;

  const avg = (arr: number[]) => (arr.length > 0 ? arr.reduce((a, b) => a + b, 0) / arr.length : null);
  const durations: number[] = [];
  const latencies: number[] = [];
  const tps: number[] = [];
  const execs: number[] = [];

  for (const e of exps) {
    if (e.execution_duration_ms !== null) execs.push(e.execution_duration_ms);
    if (e.throughput_bps !== null) tps.push(e.throughput_bps);
    for (const pt of e.results) {
      if (pt.transmission_duration_ms !== null) durations.push(pt.transmission_duration_ms);
      if (pt.latency_ms !== null) latencies.push(pt.latency_ms);
    }
  }

  return {
    experiment_count: exps.length,
    avg_transmission_duration_ms: avg(durations),
    avg_latency_ms: avg(latencies),
    avg_throughput_bps: avg(tps),
    best_throughput_bps: tps.length > 0 ? Math.max(...tps) : null,
    avg_execution_duration_ms: avg(execs),
    latency_note:
      "transmission_duration_ms is computed from bits / bit_rate_bps. latency_ms remains null unless explicit simulation delay or real timestamps exist.",
    recent_experiments: exps.slice(0, 12).map((e) => ({
      id: e.id,
      name: e.name,
      modulation_scheme: e.modulation_scheme,
      bit_rate_bps: e.bit_rate_bps,
      throughput_bps: e.throughput_bps,
      avg_ber: e.avg_ber,
      packet_success_rate: e.packet_success_rate,
      execution_duration_ms: e.execution_duration_ms,
      data_origin: e.data_origin,
      created_at: e.created_at,
    })),
    filtered_origin: dataOrigin || "ALL",
  };
}

export function computeTrends(dataOrigin?: string): TrendsData {
  const state = readRaw();
  const exps = (dataOrigin
    ? state.experiments.filter((e) => e.data_origin === dataOrigin)
    : state.experiments
  )
    .slice()
    .reverse();

  return {
    points: exps.map((e) => ({
      id: e.id,
      created_at: e.created_at,
      name: e.name,
      modulation_scheme: e.modulation_scheme,
      avg_ber: e.avg_ber,
      throughput_bps: e.throughput_bps,
      packet_success_rate: e.packet_success_rate,
      status: e.status,
      data_origin: e.data_origin,
    })),
    filtered_origin: dataOrigin || "ALL",
  };
}

// ---------- Client-side Export Actions ----------

export function exportExperimentCsv(id: number): void {
  const exp = getExperimentById(id);
  if (!exp) return;
  downloadCsv(
    `ultralink_experiment_${id}.csv`,
    [
      "experiment_id",
      "name",
      "data_origin",
      "modulation",
      "point_index",
      "snr_db",
      "ber",
      "total_transmitted_bits",
      "erroneous_bits",
      "throughput_bps",
      "transmission_duration_ms",
      "latency_ms",
    ],
    exp.results.map((pt) => [
      exp.id,
      exp.name,
      exp.data_origin,
      exp.modulation_scheme ?? "",
      pt.point_index,
      pt.snr_db,
      pt.ber,
      pt.total_transmitted_bits,
      pt.erroneous_bits,
      pt.throughput_bps,
      pt.transmission_duration_ms,
      pt.latency_ms,
    ])
  );
}

export function exportExperimentJson(id: number): void {
  const exp = getExperimentById(id);
  if (!exp) return;
  downloadJson(`ultralink_experiment_${id}.json`, {
    exported_at: new Date().toISOString(),
    source: "UltraLink Static Showcase (browser localStorage)",
    experiment: exp,
  });
}

export function exportPacketsCsv(dataOrigin?: string): void {
  const { items } = listPackets({ data_origin: dataOrigin, page: 1, page_size: 1000 });
  downloadCsv(
    `ultralink_packets_${(dataOrigin || "all").toLowerCase()}.csv`,
    [
      "id",
      "created_at",
      "sequence_number",
      "payload_length",
      "payload_text",
      "expected_crc_hex",
      "received_crc_hex",
      "crc_valid",
      "reception_status",
      "source_type",
      "data_origin",
      "frame_hex",
    ],
    items.map((p) => [
      p.id,
      p.created_at,
      p.sequence_number,
      p.payload_length,
      p.payload_text ?? "",
      p.expected_crc_hex ?? "",
      p.received_crc_hex ?? "",
      p.crc_valid,
      p.reception_status,
      p.source_type,
      p.data_origin,
      p.frame_hex,
    ])
  );
}

export function exportAnalyticsJson(dataOrigin?: string): void {
  downloadJson(`ultralink_analytics_${(dataOrigin || "all").toLowerCase()}.json`, {
    exported_at: new Date().toISOString(),
    source: "UltraLink Static Showcase (SIMULATED)",
    summary: computeAnalyticsSummary(dataOrigin),
    error_analysis: computeErrorAnalysis(dataOrigin),
    performance: computePerformanceAnalysis(dataOrigin),
  });
}
