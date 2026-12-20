export type OperatingMode = "simulation" | "hardware";

export interface DatabaseHealth {
  connected: boolean;
  path: string;
  tables_ready: boolean;
  table_count: number;
  total_table_count?: number;
  schema_version?: number;
  integrity_ok?: boolean;
  missing_tables: string[];
  error?: string | null;
}

export interface HealthResponse {
  status: string;
  app_name: string;
  version: string;
  phase: number;
  operating_mode: OperatingMode;
  uptime_seconds: number;
  database: DatabaseHealth;
}

export interface SystemInfoResponse {
  app_name: string;
  app_subtitle: string;
  version: string;
  current_phase: number;
  operating_mode: OperatingMode;
  data_label: string;
  python_version: string;
  platform: string;
  hardware_mode_available: boolean;
  hardware_note: string;
  timestamp_utc: string;
}

export interface ProtocolConfigSummary {
  carrier_frequency_hz: number;
  primary_modulation: string;
  experimental_modulations: string[];
  crc_algorithm: string;
  frame_structure: string[];
  preamble_hex: string;
  sync_word_hex: string;
  max_payload_bytes: number;
  default_baud_rate: number;
  duplex_mode: string;
}

export interface SystemConfigResponse {
  operating_mode: OperatingMode;
  host: string;
  port: number;
  log_level: string;
  protocol: ProtocolConfigSummary;
}

export interface HardwareStatusResponse {
  connected: boolean;
  is_mock?: boolean;
  hardware_mode_available: boolean;
  operating_mode: OperatingMode;
  device_identified: boolean;
  port: string | null;
  baud_rate: number | null;
  target_board: string;
  transducers: string;
  comparator: string;
  pinout_status: string;
  message: string;
}

export type BackendConnectionState = "checking" | "connected" | "standalone";

export interface SystemSnapshot {
  connectionState: BackendConnectionState;
  apiBaseUrl: string;
  lastCheckedAt: string | null;
  health: HealthResponse | null;
  info: SystemInfoResponse | null;
  config: SystemConfigResponse | null;
  hardware: HardwareStatusResponse | null;
  webSerialSupported: boolean;
}
