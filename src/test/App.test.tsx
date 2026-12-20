import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import App from "../App";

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

describe("UltraLink Editorial Redesign (Light Default + Dark Charcoal)", () => {
  let memStorage: Storage;

  beforeEach(() => {
    window.location.hash = "#/dashboard";
    memStorage = installMemoryLocalStorage();
    document.documentElement.dataset.theme = "light";
    vi.restoreAllMocks();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(new Error("offline in standalone test"))
    );
  });

  it("renders lowercase ultralink wordmark, Welcome to UltraLink hero, and one-way flow", async () => {
    render(<App />);

    expect(screen.getByLabelText("ultralink")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /Welcome to UltraLink/i })).toBeInTheDocument();
    expect(screen.getByText(/ultrasonic text communication workspace/i)).toBeInTheDocument();
    expect(screen.getByText("One-Way Communication Path")).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText("Standalone sim")).toBeInTheDocument();
    });
  });

  it("exposes all 14 navigation modules, toggles Light <-> Dark with persistence, and fragments >64 B", async () => {
    render(<App />);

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
      expect(screen.getAllByRole("button", { name: new RegExp(label) }).length).toBeGreaterThan(0);
    }

    // Default light -> toggle dark -> persist
    fireEvent.click(screen.getByRole("button", { name: /Switch to dark mode/i }));
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(memStorage.getItem("ultralink.theme")).toBe("dark");

    fireEvent.click(screen.getByRole("button", { name: /Switch to light mode/i }));
    expect(document.documentElement.dataset.theme).toBe("light");

    // Sidebar collapse & expand
    fireEvent.click(screen.getByRole("button", { name: /Collapse sidebar/i }));
    expect(screen.getByRole("button", { name: /Expand sidebar/i })).toBeInTheDocument();

    // Live Messaging > 64 B fragmentation check
    fireEvent.click(screen.getAllByRole("button", { name: /^Live Messaging$/i })[0]);
    expect(window.location.hash).toBe("#/live-messaging");
    const box = screen.getByLabelText(/Compose Message/i);
    fireEvent.change(box, { target: { value: "A".repeat(70) } });
    expect(screen.getByText(/split into 2 sequential packets/i)).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText("Standalone sim")).toBeInTheDocument();
    });
  });
});
