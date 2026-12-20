import type { ModuleDefinition, ModuleKey } from "../types/navigation";

export const MODULE_DEFINITIONS: ModuleDefinition[] = [
  {
    key: "dashboard",
    title: "Dashboard",
    category: "Overview",
    summary:
      "System health, one-way TX → Channel → RX link overview, statistics, and recent activity.",
    targetPhase: 1,
    implemented: true,
    apiPrefix: "/api/v1/system",
    plannedCapabilities: [
      "System, backend, SQLite, TX, and RX readiness status",
      "Persisted communication statistics & origin separation",
      "One-way TX → Ultrasonic Channel → RX visual link status",
    ],
    engineeringNote:
      "Dashboard metrics come strictly from saved SQLite records or live status checks — never fabricated telemetry.",
  },
  {
    key: "live-messaging",
    title: "Live Messaging",
    category: "Communication",
    summary:
      "Compose UTF-8 text messages, inspect 64-byte hardware fragmentation, and transmit one-way frames.",
    targetPhase: 6,
    implemented: true,
    apiPrefix: "/api/v1/transmitter",
    plannedCapabilities: [
      "Character & UTF-8 byte counter with 64 B hardware payload indicator",
      "Automatic multi-packet fragmentation preview with sequence numbers",
      "Clear distinction between transmission completion and verified reception",
    ],
    engineeringNote:
      "UltraLink is strictly one-way (TX → RX). No automatic acknowledgement (ACK) is assumed unless RX verifies reception.",
  },
  {
    key: "transmitter",
    title: "Transmitter Monitor",
    category: "Communication",
    summary:
      "TX link state, encoding preview, OOK modulation simulator, packet sequence, and TX history.",
    targetPhase: 2,
    implemented: true,
    apiPrefix: "/api/v1/transmitter",
    plannedCapabilities: [
      "Connection state, serial port, active packet, sequence, and payload size",
      "UTF-8 → MSB-first binary framing and mathematical OOK envelope",
      "Session transmission history (simulated vs hardware-acknowledged)",
    ],
    engineeringNote:
      "Physical 40 kHz carrier generation uses ATmega328P Timer1 CTC (OCR1A = 199) on the Arduino UNO R3.",
  },
  {
    key: "receiver",
    title: "Receiver Monitor",
    category: "Communication",
    summary:
      "One-way read-only RX listener monitoring incoming frames, CRC-16 checks, and decoded text.",
    targetPhase: 2,
    implemented: true,
    apiPrefix: "/api/v1/receiver",
    plannedCapabilities: [
      "Connection & listening state without any transmit or ACK controls",
      "PREAMBLE/SYNC detection and CRC-16/CCITT-FALSE verification",
      "Decoded UTF-8 text and reception history",
    ],
    engineeringNote:
      "Strictly one-way receiver view: contains no transmission controls and does not imply ACK capability.",
  },
  {
    key: "message-history",
    title: "Message History",
    category: "Communication",
    summary:
      "Searchable, filterable history of persisted decoded/inspected packet messages with CSV export.",
    targetPhase: 5,
    implemented: true,
    apiPrefix: "/api/v1/packets",
    plannedCapabilities: [
      "Search by payload text or sequence number",
      "Filter by origin (SIMULATED, MOCK, HARDWARE) and CRC validity",
      "UTF-8 CSV export directly from SQLite",
    ],
    engineeringNote:
      "Manual Packet Analyzer entries remain labeled MANUAL and are never reported as real wireless receptions.",
  },
  {
    key: "packet-analyzer",
    title: "Packet Analyzer",
    category: "Analysis",
    summary:
      "Byte-level frame inspection: PREAMBLE, SYNC, LENGTH, SEQUENCE, PAYLOAD, and CRC-16/CCITT-FALSE.",
    targetPhase: 5,
    implemented: true,
    apiPrefix: "/api/v1/packets",
    plannedCapabilities: [
      "PREAMBLE (4B), SYNC (2B), LENGTH (2B BE), SEQUENCE (1B), PAYLOAD, CRC (2B BE)",
      "Expected vs received CRC-16 verification over SYNC+LENGTH+SEQUENCE+PAYLOAD",
      "Persisted SQLite packet history and CSV export",
    ],
    engineeringNote:
      "Shared CRC-16 test vector across Python, TypeScript, and AVR firmware: '123456789' → 0x29B1.",
  },
  {
    key: "signal-analyzer",
    title: "Signal Analyzer",
    category: "Analysis",
    summary:
      "Time-domain OOK/ASK/FSK waveforms, single-sided FFT spectrum, and SNR analysis.",
    targetPhase: 3,
    implemented: true,
    apiPrefix: "/api/v1/analytics",
    plannedCapabilities: [
      "Time-domain waveform around configurable ~40 kHz carrier",
      "FFT spectrum with dominant frequency & frequency resolution",
      "SNR power breakdown (strictly SIMULATED)",
    ],
    engineeringNote:
      "Mathematical waveform analysis does not represent measured physical transducer characteristics.",
  },
  {
    key: "error-analysis",
    title: "Error Analysis",
    category: "Analysis",
    summary:
      "Unsmoothed BER vs SNR, packet loss rate, CRC failures, and sample-count resolution warnings.",
    targetPhase: 5,
    implemented: true,
    apiPrefix: "/api/v1/analytics",
    plannedCapabilities: [
      "Aggregate BER, PSR, PLR, and CRC valid/invalid totals",
      "Raw unsmoothed BER vs SNR scatter plot",
      "Low-sample-count (< 1,000 bits) statistical warnings",
    ],
    engineeringNote:
      "Zero-denominator ratios return — / null rather than invented percentages.",
  },
  {
    key: "performance-monitor",
    title: "Performance Monitor",
    category: "Analysis",
    summary:
      "Throughput, transmission duration, packet delivery ratio, and NULL-honest latency tracking.",
    targetPhase: 5,
    implemented: true,
    apiPrefix: "/api/v1/analytics",
    plannedCapabilities: [
      "Effective throughput and execution duration trends",
      "transmission_duration_ms strictly separated from latency_ms",
      "Origin-filtered historical performance tables",
    ],
    engineeringNote:
      "latency_ms remains null unless genuine timestamps or explicit simulation delay are provided.",
  },
  {
    key: "experiment-lab",
    title: "Experiment Lab",
    category: "Analysis",
    summary:
      "Reproducible BER vs SNR sweeps, modulation comparison, and preset experiments saved to SQLite.",
    targetPhase: 3,
    implemented: true,
    apiPrefix: "/api/v1/experiments",
    plannedCapabilities: [
      "noise_vs_ber, snr_vs_reliability, bitrate_vs_ber, packet_size_vs_tx_time",
      "OOK / ASK / FSK comparison on identical bit sequences",
      "Honest calibration notice for distance_vs_psr",
    ],
    engineeringNote:
      "Simulation results are unsmoothed and clearly tagged SIMULATED.",
  },
  {
    key: "data-logger",
    title: "Data Logger",
    category: "System",
    summary:
      "Paginated SQLite experiment & event logs with search, filters, duplication, and CSV/JSON export.",
    targetPhase: 5,
    implemented: true,
    apiPrefix: "/api/v1/experiments",
    plannedCapabilities: [
      "Searchable, paginated SQLite experiment records",
      "Duplicate configuration, delete, and inspect raw points",
      "UTF-8 CSV and JSON export downloads",
    ],
    engineeringNote:
      "Static web deployments (GitHub Pages) require a local FastAPI backend for SQLite persistence.",
  },
  {
    key: "hw-overview",
    title: "Hardware Overview",
    category: "Hardware Design",
    summary: "Complete TX → Ultrasonic Channel → RX architecture, main components, and verification status.",
    targetPhase: 4,
    implemented: true,
    apiPrefix: "/hardware-design",
    plannedCapabilities: ["One-way architecture diagram", "Component & status overview", "Links to all hardware pages"],
    engineeringNote: "APPROVED FOR SIMULATION | NOT APPROVED FOR POWER-UP until physical checks complete.",
  },
  {
    key: "tx-circuit",
    title: "Transmitter Circuit",
    category: "Hardware Design",
    summary: "Standalone UltraLink TX schematic (REV 1.1), pinout, component inspector, and verification status.",
    targetPhase: 4,
    implemented: true,
    apiPrefix: "/hardware-design/transmitter",
    plannedCapabilities: ["Zoomable TX REV 1.1 schematic", "REV 1.0 preserved comparison", "Component inspector & BOM specs"],
    engineeringNote: "APPROVED FOR SIMULATION | NOT APPROVED FOR POWER-UP until physical TCT40-16T/R ID is verified.",
  },
  {
    key: "rx-circuit",
    title: "Receiver Circuit",
    category: "Hardware Design",
    summary: "Standalone UltraLink RX schematic (REV 1.0): MCP6022-I/P front-end, BAT85 doubler, LM393P Schmitt, UNO R3 & LCD.",
    targetPhase: 4,
    implemented: true,
    apiPrefix: "/hardware-design/receiver",
    plannedCapabilities: ["Zoomable RX REV 1.0 schematic", "Analog stage rationale", "Component inspector"],
    engineeringNote: "Strictly one-way receiver with zero ACK hardware. NOT APPROVED FOR POWER-UP.",
  },
  {
    key: "system-circuit",
    title: "Complete System",
    category: "Hardware Design",
    summary: "Two electrically independent UNO R3 stations connected solely by a one-way 40 kHz ultrasonic air channel.",
    targetPhase: 4,
    implemented: true,
    apiPrefix: "/hardware-design/system",
    plannedCapabilities: ["TX / Channel / RX boundary diagram", "No-ACK verification", "End-to-end signal flow"],
    engineeringNote: "No shared ground, no wire, no PC/browser required at runtime.",
  },
  {
    key: "hw-simulation",
    title: "Interactive Simulation",
    category: "Hardware Design",
    summary: "5-mode behavioral & analytical parameter studio with presets, limits, waveforms, and CSV/JSON export.",
    targetPhase: 4,
    implemented: true,
    apiPrefix: "/hardware-design/simulation",
    plannedCapabilities: ["5 categories + feasibility badges", "5 modes + step playback", "Profiles & CSV/JSON export"],
    engineeringNote: "SIMULATED / ANALYTICAL ESTIMATE only — not SPICE and not physical proof.",
  },
  {
    key: "hw-components",
    title: "Component Reference",
    category: "Hardware Design",
    summary: "Searchable verified datasheet ratings matrix across TX, RX, and shared components.",
    targetPhase: 4,
    implemented: true,
    apiPrefix: "/hardware-design/shared",
    plannedCapabilities: ["Verified vs unverified separation", "Abs. max ratings & datasheet refs"],
    engineeringNote: "Never substitutes or invents missing datasheet specifications.",
  },
  {
    key: "hw-notes",
    title: "Engineering Notes",
    category: "Hardware Design",
    summary: "Timer1 REV 1.1 fix, revision logs, hardware documentation index, and pre-power-up checklist.",
    targetPhase: 4,
    implemented: true,
    apiPrefix: "/hardware-design",
    plannedCapabilities: ["Atomic Timer1 code", "Complete doc file map", "Pre-power-up checklist"],
    engineeringNote: "All previous schematic revisions remain preserved.",
  },
  {
    key: "hardware-config",
    title: "Hardware Configuration",
    category: "System",
    summary:
      "Serial port discovery, baud rate, mock/physical UNO R3 connection, capabilities, and diagnostics.",
    targetPhase: 4,
    implemented: true,
    apiPrefix: "/api/v1/hardware",
    plannedCapabilities: [
      "COM port discovery & explicit connection handshake",
      "Device identification, firmware version, and capabilities readout",
      "Optional browser Web Serial API when supported",
    ],
    engineeringNote:
      "1× Arduino UNO R3 target (ATmega328P, 596 B SRAM optimized). Pinout remains provisional until bench verification.",
  },
  {
    key: "documentation",
    title: "Documentation",
    category: "System",
    summary:
      "Structured engineering reference: architecture, protocol, circuits, calibration, and testing.",
    targetPhase: 1,
    implemented: true,
    apiPrefix: "/api/v1/system",
    plannedCapabilities: [
      "Project overview & one-way ultrasonic link theory",
      "Binary packet layout & CRC-16/CCITT-FALSE reference",
      "Hardware schematics, firmware build metrics, and test matrix",
    ],
    engineeringNote:
      "Complete markdown documentation files reside under docs/ in the repository.",
  },
  {
    key: "settings",
    title: "Settings",
    category: "System",
    summary:
      "Theme appearance, backend API endpoint, display density, and data provenance preferences.",
    targetPhase: 1,
    implemented: true,
    apiPrefix: "/api/v1/system",
    plannedCapabilities: [
      "Dark / Light theme persistence",
      "Backend connection & Web Serial compatibility check",
      "Default modulation, carrier, and payload limits",
    ],
    engineeringNote:
      "Preferences are persisted locally in browser storage (web) or QSettings (desktop).",
  },
];

export const DEFAULT_MODULE_KEY: ModuleKey = "dashboard";

export function findModule(key: string): ModuleDefinition {
  return (
    MODULE_DEFINITIONS.find((mod) => mod.key === key) ?? MODULE_DEFINITIONS[0]
  );
}
