export type ModuleKey =
  | "dashboard"
  | "live-messaging"
  | "transmitter"
  | "receiver"
  | "message-history"
  | "packet-analyzer"
  | "signal-analyzer"
  | "error-analysis"
  | "performance-monitor"
  | "experiment-lab"
  | "data-logger"
  | "hardware-config"
  | "documentation"
  | "settings";

export interface ModuleDefinition {
  key: ModuleKey;
  title: string;
  category: "Overview" | "Communication" | "Analysis" | "System";
  summary: string;
  targetPhase: number;
  implemented: boolean;
  apiPrefix: string;
  plannedCapabilities: string[];
  engineeringNote: string;
}
