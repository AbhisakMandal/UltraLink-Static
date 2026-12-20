/**
 * Static protocol defaults & shared data-provenance types for UltraLink Static Showcase.
 * Contains ZERO network calls, localhost URLs, or FastAPI runtime coupling.
 */

export type DataOrigin = "SIMULATED" | "MOCK" | "HARDWARE";
export type PacketSourceType = "MANUAL" | "SIMULATED" | "MOCK" | "HARDWARE";

export const STANDALONE_PROTOCOL_DEFAULTS = {
  carrier_frequency_hz: 40_000,
  primary_modulation: "OOK",
  experimental_modulations: ["ASK", "FSK"],
  crc_algorithm: "CRC-16/CCITT-FALSE",
  frame_structure: ["PREAMBLE", "SYNC", "LENGTH", "SEQUENCE", "PAYLOAD", "CRC"],
  preamble_hex: "55 55 55 55",
  sync_word_hex: "D3 91",
  max_payload_bytes: 1024,
  hw_max_payload_bytes: 64,
  default_baud_rate: 115_200,
  duplex_mode: "one-way (TX -> Ultrasonic Channel -> RX; 1x Arduino UNO R3 target)",
};

export const SHOWCASE_NOTICE =
  "UltraLink Static Showcase — Interactive browser-based demonstration. Physical hardware communication is not connected in this hosted version.";

export interface ExperimentResultPoint {
  id: number;
  experiment_id: number;
  point_index: number;
  snr_db: number | null;
  ber: number | null;
  packet_success_rate: number | null;
  throughput_bps: number | null;
  transmission_duration_ms: number | null;
  latency_ms: number | null;
  signal_power: number | null;
  noise_power: number | null;
  total_transmitted_bits: number | null;
  erroneous_bits: number | null;
  uncertain_symbols: number | null;
  metrics: Record<string, unknown>;
  metadata: Record<string, unknown>;
}

export interface PacketRecord {
  id: number;
  experiment_id: number | null;
  created_at: string;
  sequence_number: number | null;
  payload_length: number | null;
  payload_text: string | null;
  payload_hex: string;
  preamble_hex: string;
  sync_hex: string;
  received_crc_hex: string | null;
  expected_crc_hex: string | null;
  crc_valid: boolean;
  reception_status: string;
  frame_hex: string;
  source_type: PacketSourceType;
  data_origin: DataOrigin;
  error_message: string | null;
}

export interface ExperimentRecord {
  id: number;
  created_at: string;
  name: string;
  description: string;
  experiment_type: string;
  preset: string | null;
  modulation_scheme: string | null;
  bit_rate_bps: number | null;
  sample_rate_hz: number | null;
  snr_config: Record<string, unknown>;
  num_bits: number | null;
  repetitions: number | null;
  parameters: Record<string, unknown>;
  summary: Record<string, unknown>;
  notes: string;
  execution_duration_ms: number | null;
  data_origin: DataOrigin;
  status: "COMPLETED" | "FAILED";
  error_message: string | null;
  avg_ber: number | null;
  packet_success_rate: number | null;
  throughput_bps: number | null;
  total_transmitted_bits: number;
  results: ExperimentResultPoint[];
}

export interface SystemEventRecord {
  id: number;
  created_at: string;
  category: string;
  severity: "info" | "warning" | "error";
  message: string;
  data_origin: DataOrigin | "MANUAL";
}

export interface AnalyticsSummary {
  total_experiments: number;
  successful_experiments: number;
  failed_experiments: number;
  total_transmitted_bits: number;
  average_ber: number | null;
  best_throughput_bps: number | null;
  most_used_modulation: string | null;
  hardware_operation_count: number;
  latest_experiment: {
    id: number;
    name: string;
    experiment_type: string;
    modulation_scheme: string | null;
    status: string;
    data_origin: string;
    created_at: string;
  } | null;
  origin_distribution: Record<string, number>;
  modulation_distribution: Record<string, number>;
  filtered_origin: string;
  is_empty: boolean;
}

export interface ErrorAnalysisData {
  total_transmitted_bits: number;
  total_bit_errors: number;
  aggregate_ber: number | null;
  total_packets: number;
  successful_packets: number;
  failed_packets: number;
  crc_valid_count: number;
  crc_invalid_count: number;
  packet_success_rate: number | null;
  packet_loss_rate: number | null;
  packet_error_rate: number | null;
  ber_vs_snr_points: Array<{
    experiment_id: number;
    snr_db: number | null;
    ber: number | null;
    total_transmitted_bits: number | null;
    erroneous_bits: number | null;
    modulation_scheme: string | null;
    data_origin: string;
    low_sample_warning: boolean;
  }>;
  modulation_comparison: Array<{
    scheme: string;
    avg_ber: number | null;
    total_bits: number;
    total_errors: number;
  }>;
  filtered_origin: string;
  statistical_note: string;
}

export interface PerformanceAnalysisData {
  experiment_count: number;
  avg_transmission_duration_ms: number | null;
  avg_latency_ms: number | null;
  avg_throughput_bps: number | null;
  best_throughput_bps: number | null;
  avg_execution_duration_ms: number | null;
  latency_note: string;
  recent_experiments: Array<{
    id: number;
    name: string;
    modulation_scheme: string | null;
    bit_rate_bps: number | null;
    throughput_bps: number | null;
    avg_ber: number | null;
    packet_success_rate: number | null;
    execution_duration_ms: number | null;
    data_origin: string;
    created_at: string;
  }>;
  filtered_origin: string;
}

export interface TrendsData {
  points: Array<{
    id: number;
    created_at: string;
    name: string;
    modulation_scheme: string | null;
    avg_ber: number | null;
    throughput_bps: number | null;
    packet_success_rate: number | null;
    status: string;
    data_origin: string;
  }>;
  filtered_origin: string;
}
