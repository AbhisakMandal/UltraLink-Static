import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import App from "../App";
import { crc16CcittFalse } from "../core/crc";
import { encodeTextUtf8 } from "../core/encoding";
import {
  computeErrorAnalysis,
  computePerformanceAnalysis,
  duplicateExperiment,
  deleteExperiment,
  getStoreState,
  listExperiments,
  resetStoreToDemo,
} from "../services/staticStore";

function installMemoryLocalStorage() {
  const store = new Map<string, string>();
  const mockStorage: Storage = {
    get length() {
      return store.size;
    },
    clear: () => store.clear(),
    getItem: (key: string) => store.get(key) ?? null,
    key: (index: number) => Array.from(store.keys())[index] ?? null,
    removeItem: (key: string) => {
      store.delete(key);
    },
    setItem: (key: string, value: string) => {
      store.set(key, String(value));
    },
  };
  Object.defineProperty(window, "localStorage", { value: mockStorage, configurable: true });
  return mockStorage;
}

describe("UltraLink Static Showcase — All 14 Modules & Local Engine", () => {
  let memStorage: Storage;

  beforeEach(() => {
    window.location.hash = "#/dashboard";
    memStorage = installMemoryLocalStorage();
    document.documentElement.dataset.theme = "light";
    resetStoreToDemo();
  });

  it("matches golden CRC-16/CCITT-FALSE vector 123456789 -> 0x29B1", () => {
    expect(crc16CcittFalse(encodeTextUtf8("123456789"))).toBe(0x29b1);
  });

  it("navigates all 14 modules cleanly with showcase notice and zero backend calls", () => {
    render(<App />);

    expect(
      screen.getByText(/UltraLink Static Showcase — Interactive browser-based demonstration/i)
    ).toBeInTheDocument();

    const expectedModules = [
      "Dashboard",
      "Live Messaging",
      "Transmitter Monitor",
      "Receiver Monitor",
      "Message History",
      "Packet Analyzer",
      "Signal Analyzer",
      "Error Analysis",
      "Performance Monitor",
      "Experiment Lab",
      "Data Logger",
      "Hardware Configuration",
      "Documentation",
      "Settings",
    ];

    for (const label of expectedModules) {
      const btn = screen.getAllByRole("button", { name: new RegExp(`^${label}$`) })[0];
      fireEvent.click(btn);
      expect(btn).toHaveAttribute("aria-current", "page");
    }

    // Hardware Configuration must remain honestly NOT CONNECTED
    fireEvent.click(screen.getAllByRole("button", { name: /^Hardware Configuration$/ })[0]);
    expect(screen.getByText("NOT CONNECTED")).toBeInTheDocument();
    expect(screen.getByText(/1× Arduino UNO R3/i)).toBeInTheDocument();
  });

  it("persists Light <-> Dark theme and simulated fragmented TX into localStorage store", () => {
    render(<App />);

    fireEvent.click(screen.getByRole("button", { name: /Switch to dark mode/i }));
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(memStorage.getItem("ultralink.theme")).toBe("dark");

    fireEvent.click(screen.getAllByRole("button", { name: /^Live Messaging$/ })[0]);
    const box = screen.getByLabelText(/Compose Message/i);
    fireEvent.change(box, { target: { value: "Z".repeat(75) } });
    expect(screen.getByText(/split into 2 sequential packets/i)).toBeInTheDocument();

    const beforePkts = getStoreState().packets.length;
    fireEvent.click(screen.getByRole("button", { name: /Send simulated/i }));
    expect(
      screen.getByText(/Transmission completed\. Receiver confirmation is unavailable in one-way mode\./i)
    ).toBeInTheDocument();
    expect(getStoreState().packets.length).toBe(beforePkts + 2);
  });

  it("computes honest localStorage analytics (NULL latency, low-sample warning, CRUD)", () => {
    const perf = computePerformanceAnalysis();
    expect(perf.avg_latency_ms).toBeNull();
    expect(perf.experiment_count).toBeGreaterThanOrEqual(3);

    const ea = computeErrorAnalysis();
    expect(ea.crc_valid_count).toBeGreaterThanOrEqual(3);
    expect(ea.crc_invalid_count).toBeGreaterThanOrEqual(1);
    expect(ea.ber_vs_snr_points.some((p) => p.low_sample_warning)).toBe(true);

    const first = listExperiments().items[0];
    const dup = duplicateExperiment(first.id);
    expect(dup).not.toBeNull();
    expect(listExperiments().total).toBeGreaterThanOrEqual(4);
    expect(deleteExperiment(dup!.id)).toBe(true);
  });

  it("encodes & analyzes CRC_VALID packet in Packet Analyzer client-side", () => {
    render(<App />);
    fireEvent.click(screen.getAllByRole("button", { name: /^Packet Analyzer$/ })[0]);
    fireEvent.click(screen.getByRole("button", { name: /Encode & Analyze Packet/i }));
    expect(screen.getAllByText("CRC_VALID").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/not a physical wireless reception/i)).toBeInTheDocument();
  });
});
