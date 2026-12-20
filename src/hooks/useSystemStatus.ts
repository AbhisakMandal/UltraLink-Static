import { useCallback, useState } from "react";
import { STANDALONE_PROTOCOL_DEFAULTS } from "../services/staticProtocol";
import type { SystemSnapshot } from "../types/system";
import { isWebSerialSupported } from "../utils/format";

function buildStaticSnapshot(): SystemSnapshot {
  return {
    connectionState: "standalone",
    apiBaseUrl: "browser://local-simulation",
    lastCheckedAt: new Date().toISOString(),
    health: null,
    info: {
      app_name: "UltraLink Static Showcase",
      app_subtitle: "Browser-based ultrasonic digital communication demonstration",
      version: "1.0.0-static",
      current_phase: 6,
      operating_mode: "simulation",
      data_label: "SIMULATED",
      python_version: "N/A (browser-only)",
      platform: "Static Web / GitHub Pages",
      hardware_mode_available: false,
      hardware_note: "Physical hardware communication is not connected in this hosted version.",
      timestamp_utc: new Date().toISOString(),
    },
    config: {
      operating_mode: "simulation",
      host: "browser",
      port: 0,
      log_level: "client",
      protocol: STANDALONE_PROTOCOL_DEFAULTS,
    },
    hardware: {
      connected: false,
      is_mock: false,
      hardware_mode_available: false,
      operating_mode: "simulation",
      device_identified: false,
      port: null,
      baud_rate: null,
      target_board: "1× Arduino UNO R3 (ATmega328P)",
      transducers: "TCT40-16R ultrasonic pair (~40 kHz)",
      comparator: "LM393 front-end comparator",
      pinout_status: "PROVISIONAL (NOT FINAL)",
      message: "Physical hardware is not connected in this static showcase.",
    },
    webSerialSupported: isWebSerialSupported(),
  };
}

export function useSystemStatus() {
  const [snapshot, setSnapshot] = useState<SystemSnapshot>(buildStaticSnapshot);

  const refresh = useCallback(() => {
    setSnapshot(buildStaticSnapshot());
  }, []);

  return { snapshot, refresh };
}
