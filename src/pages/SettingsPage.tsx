import { useState } from "react";
import { Moon, RotateCcw, Sun } from "lucide-react";
import { PageHeader, Surface } from "../components/ui";
import type { ThemeMode } from "../hooks/useTheme";
import { STANDALONE_PROTOCOL_DEFAULTS } from "../services/staticProtocol";
import { resetStoreToDemo } from "../services/staticStore";
import type { SystemSnapshot } from "../types/system";
import { formatFrequency } from "../utils/format";

interface SettingsPageProps {
  snapshot: SystemSnapshot;
  theme: ThemeMode;
  onSetTheme: (mode: ThemeMode) => void;
}

export function SettingsPage({ snapshot, theme, onSetTheme }: SettingsPageProps) {
  const protocol = snapshot.config?.protocol ?? STANDALONE_PROTOCOL_DEFAULTS;
  const [resetNote, setResetNote] = useState<string | null>(null);

  const handleResetDemo = () => {
    resetStoreToDemo();
    setResetNote("Demo datasets reset to seeded deterministic SIMULATED defaults.");
  };

  return (
    <div className="mx-auto max-w-[880px] space-y-8 pt-4 sm:pt-7">
      <PageHeader
        eyebrow="Preferences"
        title="Settings"
        subtitle="Manage appearance, browser storage, and protocol defaults."
      />

      <Surface>
        <h2 className="text-[14px] font-medium text-[var(--ul-text-primary)]">Appearance</h2>
        <p className="mt-1 text-[13px] text-[var(--ul-text-secondary)]">
          Persists locally in your browser and updates every module immediately.
        </p>
        <div className="mt-5 grid max-w-lg gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => onSetTheme("light")}
            aria-pressed={theme === "light"}
            className={`flex items-center gap-3 rounded-2xl border p-4 text-left transition-colors ${
              theme === "light"
                ? "border-ul-accent bg-ul-pill text-[var(--ul-text-primary)]"
                : "border-ul-border bg-ul-canvas text-[var(--ul-text-secondary)] hover:bg-ul-wash"
            }`}
          >
            <Sun className="h-4 w-4 shrink-0 text-ul-accent" strokeWidth={1.6} />
            <div>
              <div className="text-[13px] font-medium">Light mode</div>
              <div className="text-[12px] text-[var(--ul-text-muted)]">Soft ivory canvas</div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onSetTheme("dark")}
            aria-pressed={theme === "dark"}
            className={`flex items-center gap-3 rounded-2xl border p-4 text-left transition-colors ${
              theme === "dark"
                ? "border-ul-accent bg-ul-pill text-[var(--ul-text-primary)]"
                : "border-ul-border bg-ul-canvas text-[var(--ul-text-secondary)] hover:bg-ul-wash"
            }`}
          >
            <Moon className="h-4 w-4 shrink-0 text-ul-accent" strokeWidth={1.6} />
            <div>
              <div className="text-[13px] font-medium">Dark mode</div>
              <div className="text-[12px] text-[var(--ul-text-muted)]">Deep charcoal surface</div>
            </div>
          </button>
        </div>
      </Surface>

      <Surface>
        <h2 className="text-[14px] font-medium text-[var(--ul-text-primary)]">
          Browser Showcase Data
        </h2>
        <p className="mt-1 text-[13px] text-[var(--ul-text-secondary)]">
          Clear your custom runs and packet entries and restore the seeded deterministic{" "}
          <span className="font-mono text-ul-accent">SIMULATED</span> demonstration dataset.
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleResetDemo}
            className="inline-flex items-center gap-2 rounded-full border border-ul-border bg-ul-canvas px-4 py-2 text-[13px] text-[var(--ul-text-primary)] hover:bg-ul-wash"
          >
            <RotateCcw className="h-3.5 w-3.5 text-ul-accent" strokeWidth={1.6} />
            Reset demonstration data
          </button>
          {resetNote && (
            <span className="text-[12px] text-[var(--ul-ok)]">{resetNote}</span>
          )}
        </div>
      </Surface>

      <Surface>
        <h2 className="text-[14px] font-medium text-[var(--ul-text-primary)]">
          Runtime &amp; Protocol Defaults
        </h2>
        <dl className="mt-5 grid gap-5 text-[13px] sm:grid-cols-2 lg:grid-cols-3">
          {[
            ["Runtime mode", "Static Browser Showcase"],
            ["Persistence", "localStorage (no server / SQLite)"],
            [
              "Hardware status",
              "Disconnected (hosted demo)",
            ],
            ["Nominal carrier", formatFrequency(protocol.carrier_frequency_hz)],
            [
              "Modulation",
              `${protocol.primary_modulation} (exp: ${protocol.experimental_modulations.join(", ")})`,
            ],
            ["Hardware payload cap", "64 B (UNO R3) · 1024 B (sim)"],
          ].map(([label, val]) => (
            <div key={label} className="border-t border-ul-border pt-3">
              <dt className="text-[12px] text-[var(--ul-text-muted)]">{label}</dt>
              <dd className="mt-1 break-all font-mono text-[12.5px] text-[var(--ul-text-primary)]">
                {val}
              </dd>
            </div>
          ))}
        </dl>
      </Surface>
    </div>
  );
}
