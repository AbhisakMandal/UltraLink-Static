/**
 * Exact manifest of every real Markdown & schematic file present in hardware-design/
 * and synced to public/hardware-design/. Zero dead links.
 */

export type DocStatusLabel =
  | "VERIFIED FROM DATASHEET"
  | "CALCULATED"
  | "PROPOSED"
  | "REQUIRES CONFIRMATION"
  | "APPROVED FOR SIMULATION"
  | "NOT APPROVED FOR POWER-UP"
  | "PHYSICALLY TESTED";

export interface HardwareDocEntry {
  id: string;
  title: string;
  shortLabel: string;
  section: "master" | "tx" | "rx" | "system" | "simulation" | "shared";
  /** Relative path under hardware-design/ (and public/hardware-design/docs/) */
  relPath: string;
  revision: string;
  date: string;
  statuses: DocStatusLabel[];
  untestedWarning: boolean;
}

const DOC_BASE = `${import.meta.env.BASE_URL}hardware-design/docs/`;

export function docUrl(entry: HardwareDocEntry): string {
  return `${DOC_BASE}${entry.relPath}`;
}

export const HARDWARE_DOCS: HardwareDocEntry[] = [
  {
    id: "master",
    title: "UltraLink Hardware Design Master",
    shortLabel: "Master Spec",
    section: "master",
    relPath: "ULTRALINK_HARDWARE_DESIGN_MASTER.md",
    revision: "REV 1.1 / 1.0",
    date: "2026-12-20",
    statuses: ["APPROVED FOR SIMULATION", "NOT APPROVED FOR POWER-UP", "REQUIRES CONFIRMATION"],
    untestedWarning: true,
  },
  // ---- TX ----
  {
    id: "tx-bom",
    title: "Transmitter Bill of Materials",
    shortLabel: "BOM",
    section: "tx",
    relPath: "transmitter/transmitter_bom.md",
    revision: "REV 1.1",
    date: "2026-12-20",
    statuses: ["VERIFIED FROM DATASHEET", "PROPOSED", "REQUIRES CONFIRMATION", "NOT APPROVED FOR POWER-UP"],
    untestedWarning: true,
  },
  {
    id: "tx-pins",
    title: "Transmitter Pin Mapping",
    shortLabel: "Pin Mapping",
    section: "tx",
    relPath: "transmitter/transmitter_pin_mapping.md",
    revision: "REV 1.1",
    date: "2026-12-20",
    statuses: ["CALCULATED", "APPROVED FOR SIMULATION", "NOT APPROVED FOR POWER-UP"],
    untestedWarning: true,
  },
  {
    id: "tx-notes",
    title: "Transmitter Design Notes",
    shortLabel: "Design Notes",
    section: "tx",
    relPath: "transmitter/transmitter_design_notes.md",
    revision: "REV 1.1",
    date: "2026-12-20",
    statuses: ["CALCULATED", "APPROVED FOR SIMULATION", "REQUIRES CONFIRMATION"],
    untestedWarning: true,
  },
  {
    id: "tx-review",
    title: "Transmitter Engineering Review",
    shortLabel: "Engineering Review",
    section: "tx",
    relPath: "transmitter/transmitter_design_review.md",
    revision: "REV 1.1",
    date: "2026-12-20",
    statuses: ["APPROVED FOR SIMULATION", "NOT APPROVED FOR POWER-UP", "REQUIRES CONFIRMATION"],
    untestedWarning: true,
  },
  {
    id: "tx-revlog",
    title: "Transmitter Revision Log",
    shortLabel: "Revision Log",
    section: "tx",
    relPath: "transmitter/transmitter_revision_log.md",
    revision: "REV 1.1",
    date: "2026-12-20",
    statuses: ["APPROVED FOR SIMULATION", "NOT APPROVED FOR POWER-UP"],
    untestedWarning: true,
  },
  {
    id: "tx-validation",
    title: "Transmitter Validation & Test Plan",
    shortLabel: "Validation",
    section: "tx",
    relPath: "transmitter/transmitter_validation.md",
    revision: "REV 1.1",
    date: "2026-12-20",
    statuses: ["REQUIRES CONFIRMATION", "NOT APPROVED FOR POWER-UP"],
    untestedWarning: true,
  },
  // ---- RX ----
  {
    id: "rx-bom",
    title: "Receiver Bill of Materials",
    shortLabel: "BOM",
    section: "rx",
    relPath: "receiver/receiver_bom.md",
    revision: "REV 1.0",
    date: "2026-12-20",
    statuses: ["VERIFIED FROM DATASHEET", "CALCULATED", "PROPOSED", "REQUIRES CONFIRMATION"],
    untestedWarning: true,
  },
  {
    id: "rx-pins",
    title: "Receiver Pin Mapping",
    shortLabel: "Pin Mapping",
    section: "rx",
    relPath: "receiver/receiver_pin_mapping.md",
    revision: "REV 1.0",
    date: "2026-12-20",
    statuses: ["APPROVED FOR SIMULATION", "NOT APPROVED FOR POWER-UP"],
    untestedWarning: true,
  },
  {
    id: "rx-notes",
    title: "Receiver Design Notes",
    shortLabel: "Design Notes",
    section: "rx",
    relPath: "receiver/receiver_design_notes.md",
    revision: "REV 1.0",
    date: "2026-12-20",
    statuses: ["CALCULATED", "APPROVED FOR SIMULATION", "REQUIRES CONFIRMATION"],
    untestedWarning: true,
  },
  {
    id: "rx-review",
    title: "Receiver Engineering Review",
    shortLabel: "Engineering Review",
    section: "rx",
    relPath: "receiver/receiver_design_review.md",
    revision: "REV 1.0",
    date: "2026-12-20",
    statuses: ["APPROVED FOR SIMULATION", "NOT APPROVED FOR POWER-UP"],
    untestedWarning: true,
  },
  {
    id: "rx-revlog",
    title: "Receiver Revision Log",
    shortLabel: "Revision Log",
    section: "rx",
    relPath: "receiver/receiver_revision_log.md",
    revision: "REV 1.0",
    date: "2026-12-20",
    statuses: ["APPROVED FOR SIMULATION", "NOT APPROVED FOR POWER-UP"],
    untestedWarning: true,
  },
  {
    id: "rx-validation",
    title: "Receiver Validation & Test Plan",
    shortLabel: "Validation",
    section: "rx",
    relPath: "receiver/receiver_validation.md",
    revision: "REV 1.0",
    date: "2026-12-20",
    statuses: ["REQUIRES CONFIRMATION", "NOT APPROVED FOR POWER-UP"],
    untestedWarning: true,
  },
  // ---- SYSTEM ----
  {
    id: "sys-arch",
    title: "System Architecture",
    shortLabel: "Architecture",
    section: "system",
    relPath: "system/system_architecture.md",
    revision: "REV 1.0",
    date: "2026-12-20",
    statuses: ["APPROVED FOR SIMULATION", "NOT APPROVED FOR POWER-UP"],
    untestedWarning: true,
  },
  {
    id: "sys-flow",
    title: "System Signal Flow",
    shortLabel: "Signal Flow",
    section: "system",
    relPath: "system/system_signal_flow.md",
    revision: "REV 1.0",
    date: "2026-12-20",
    statuses: ["CALCULATED", "APPROVED FOR SIMULATION"],
    untestedWarning: true,
  },
  {
    id: "sys-bom",
    title: "Consolidated System BOM",
    shortLabel: "System BOM",
    section: "system",
    relPath: "system/system_bom.md",
    revision: "REV 1.0",
    date: "2026-12-20",
    statuses: ["VERIFIED FROM DATASHEET", "PROPOSED", "REQUIRES CONFIRMATION"],
    untestedWarning: true,
  },
  {
    id: "sys-validation",
    title: "System Validation Status",
    shortLabel: "Validation",
    section: "system",
    relPath: "system/system_validation.md",
    revision: "REV 1.0",
    date: "2026-12-20",
    statuses: ["NOT APPROVED FOR POWER-UP", "REQUIRES CONFIRMATION"],
    untestedWarning: true,
  },
  // ---- SIMULATION ----
  {
    id: "sim-model",
    title: "Simulation Model Architecture",
    shortLabel: "Model",
    section: "simulation",
    relPath: "simulation/simulation_model.md",
    revision: "REV 1.0",
    date: "2026-12-20",
    statuses: ["APPROVED FOR SIMULATION"],
    untestedWarning: true,
  },
  {
    id: "sim-equations",
    title: "Simulation Equations",
    shortLabel: "Equations",
    section: "simulation",
    relPath: "simulation/simulation_equations.md",
    revision: "REV 1.0",
    date: "2026-12-20",
    statuses: ["CALCULATED", "APPROVED FOR SIMULATION"],
    untestedWarning: false,
  },
  {
    id: "sim-limits",
    title: "Simulation Limitations",
    shortLabel: "Limitations",
    section: "simulation",
    relPath: "simulation/simulation_limitations.md",
    revision: "REV 1.0",
    date: "2026-12-20",
    statuses: ["REQUIRES CONFIRMATION"],
    untestedWarning: true,
  },
  {
    id: "sim-validation",
    title: "Simulation Validation Criteria",
    shortLabel: "Validation",
    section: "simulation",
    relPath: "simulation/simulation_validation.md",
    revision: "REV 1.0",
    date: "2026-12-20",
    statuses: ["APPROVED FOR SIMULATION"],
    untestedWarning: false,
  },
  // ---- SHARED ----
  {
    id: "shared-ref",
    title: "Verified Component Datasheet Reference",
    shortLabel: "Component Ref",
    section: "shared",
    relPath: "shared/component_reference.md",
    revision: "REV 1.0",
    date: "2026-12-20",
    statuses: ["VERIFIED FROM DATASHEET", "REQUIRES CONFIRMATION"],
    untestedWarning: false,
  },
];

export function docsBySection(section: HardwareDocEntry["section"]): HardwareDocEntry[] {
  return HARDWARE_DOCS.filter((d) => d.section === section);
}
