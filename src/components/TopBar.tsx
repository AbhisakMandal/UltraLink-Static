import { Menu, Moon, RefreshCw, Settings, Sun } from "lucide-react";
import type { ThemeMode } from "../hooks/useTheme";
import type { ModuleDefinition, ModuleKey } from "../types/navigation";
import type { SystemSnapshot } from "../types/system";

interface TopBarProps {
  module: ModuleDefinition;
  snapshot: SystemSnapshot;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onNavigate: (key: ModuleKey) => void;
  onRefresh: () => void;
  onOpenMobileMenu: () => void;
}

export function TopBar({
  module,
  snapshot,
  theme,
  onToggleTheme,
  onNavigate,
  onRefresh,
  onOpenMobileMenu,
}: TopBarProps) {
  const backendOnline = snapshot.connectionState === "connected";
  const hwConnected = Boolean(snapshot.hardware?.connected && snapshot.hardware.device_identified);

  return (
    <header className="flex h-16 shrink-0 items-center justify-between gap-4 px-5 lg:px-10">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="rounded-full p-2 text-[var(--ul-text-secondary)] hover:bg-ul-wash lg:hidden"
        >
          <Menu className="h-4 w-4" strokeWidth={1.6} />
        </button>
        <div className="hidden items-center gap-2 text-[13px] text-[var(--ul-text-muted)] sm:flex">
          <span>{module.category}</span>
          <span>/</span>
          <span className="text-[var(--ul-text-primary)] font-normal">{module.title}</span>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <span className="hidden items-center gap-2 rounded-full border border-ul-border bg-ul-surface px-3 py-1.5 text-[12px] text-[var(--ul-text-secondary)] sm:inline-flex">
          <span
            className="h-1.5 w-1.5 rounded-full"
            style={{
              backgroundColor: backendOnline ? "var(--ul-ok)" : "var(--ul-warn)",
            }}
          />
          {backendOnline ? "Backend online" : "Standalone sim"}
        </span>

        <span className="hidden items-center gap-2 rounded-full border border-ul-border bg-ul-surface px-3 py-1.5 text-[12px] text-[var(--ul-text-secondary)] md:inline-flex">
          <span
            className="h-1.5 w-1.5 rounded-full"
            style={{
              backgroundColor: hwConnected ? "var(--ul-ok)" : "var(--ul-text-muted)",
            }}
          />
          {hwConnected ? "Device connected" : "No device"}
        </span>

        <span className="sr-only">SIMULATED</span>
        <span className="sr-only">{backendOnline ? "BACKEND ONLINE" : "STANDALONE SIM"}</span>

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
          title={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
          className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-ul-border bg-ul-surface text-[var(--ul-text-secondary)] transition-colors hover:bg-ul-wash hover:text-[var(--ul-text-primary)]"
        >
          {theme === "light" ? (
            <Moon className="h-[15px] w-[15px]" strokeWidth={1.6} />
          ) : (
            <Sun className="h-[15px] w-[15px]" strokeWidth={1.6} />
          )}
        </button>

        <button
          type="button"
          onClick={() => onNavigate("settings")}
          aria-label="Open settings"
          title="Settings"
          className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-ul-border bg-ul-surface text-[var(--ul-text-secondary)] transition-colors hover:bg-ul-wash hover:text-[var(--ul-text-primary)]"
        >
          <Settings className="h-[15px] w-[15px]" strokeWidth={1.6} />
        </button>

        <button
          type="button"
          onClick={onRefresh}
          aria-label="Refresh system status"
          title="Refresh status"
          className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-ul-border bg-ul-surface text-[var(--ul-text-secondary)] transition-colors hover:bg-ul-wash hover:text-[var(--ul-text-primary)]"
        >
          <RefreshCw
            className={`h-[14px] w-[14px] ${
              snapshot.connectionState === "checking" ? "animate-spin" : ""
            }`}
            strokeWidth={1.6}
          />
        </button>
      </div>
    </header>
  );
}
