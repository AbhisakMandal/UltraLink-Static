import type { ComponentType } from "react";
import {
  Activity,
  AlertCircle,
  BookOpen,
  CircuitBoard,
  Cpu,
  Database,
  FileCode2,
  FlaskConical,
  Gauge,
  History,
  Home,
  Layers,
  LayoutGrid,
  MessageSquare,
  Network,
  PanelLeftClose,
  PanelLeftOpen,
  Radio,
  Send,
  Settings,
  SlidersHorizontal,
  Table2,
  Waves,
  X,
} from "lucide-react";
import { MODULE_DEFINITIONS } from "../services/moduleRegistry";
import type { ModuleDefinition, ModuleKey } from "../types/navigation";
import { Logo } from "./Logo";

const ICON_MAP: Record<ModuleKey, ComponentType<{ className?: string; strokeWidth?: number | string }>> = {
  dashboard: Home,
  "live-messaging": MessageSquare,
  transmitter: Send,
  receiver: Radio,
  "message-history": History,
  "packet-analyzer": Layers,
  "signal-analyzer": Activity,
  "error-analysis": AlertCircle,
  "performance-monitor": Gauge,
  "experiment-lab": FlaskConical,
  "data-logger": Database,
  "hw-overview": LayoutGrid,
  "tx-circuit": CircuitBoard,
  "rx-circuit": Waves,
  "system-circuit": Network,
  "hw-simulation": SlidersHorizontal,
  "hw-components": Table2,
  "hw-notes": FileCode2,
  "hardware-config": Cpu,
  documentation: BookOpen,
  settings: Settings,
};

const CATEGORIES: Array<{ id: ModuleDefinition["category"]; label: string }> = [
  { id: "Overview", label: "Workspace" },
  { id: "Communication", label: "Messaging" },
  { id: "Analysis", label: "Analysis" },
  { id: "Hardware Design", label: "Hardware Design" },
  { id: "System", label: "System" },
];

interface SidebarProps {
  activeKey: ModuleKey;
  onNavigate: (key: ModuleKey) => void;
  collapsed: boolean;
  onToggleCollapsed: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({
  activeKey,
  onNavigate,
  collapsed,
  onToggleCollapsed,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const handleSelect = (key: ModuleKey) => {
    onNavigate(key);
    onCloseMobile();
  };

  const renderNav = (isCompact: boolean) => (
    <div className="flex h-full flex-col bg-ul-chrome">
      <div
        className={`flex h-16 items-center ${
          isCompact ? "justify-center px-2" : "justify-between px-6"
        }`}
      >
        <button
          type="button"
          onClick={() => handleSelect("dashboard")}
          className="focus:outline-none"
        >
          <Logo compact={isCompact} />
        </button>
        {!isCompact && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="rounded-full p-1.5 text-[var(--ul-text-secondary)] hover:bg-ul-wash lg:hidden"
          >
            <X className="h-4 w-4" strokeWidth={1.6} />
          </button>
        )}
      </div>

      <nav
        aria-label="Primary navigation"
        className="flex-1 space-y-5 overflow-y-auto px-3 pb-4 pt-2"
      >
        {CATEGORIES.map(({ id, label }) => {
          const items = MODULE_DEFINITIONS.filter((mod) => mod.category === id);
          return (
            <div key={id}>
              {!isCompact && (
                <div className="mb-1.5 px-3 text-[11px] font-normal text-[var(--ul-text-muted)]">
                  {label}
                </div>
              )}
              <ul className="space-y-0.5">
                {items.map((item) => {
                  const Icon = ICON_MAP[item.key];
                  const active = item.key === activeKey;
                  return (
                    <li key={item.key}>
                      <button
                        type="button"
                        onClick={() => handleSelect(item.key)}
                        title={item.title}
                        aria-label={item.title}
                        aria-current={active ? "page" : undefined}
                        className={`flex w-full items-center rounded-full px-3 py-2 text-left text-[13px] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ul-accent/40 ${
                          isCompact ? "justify-center" : "gap-2.5"
                        } ${
                          active
                            ? "bg-ul-pill font-medium text-[var(--ul-text-primary)]"
                            : "font-normal text-[var(--ul-text-secondary)] hover:bg-ul-wash hover:text-[var(--ul-text-primary)]"
                        }`}
                      >
                        <Icon
                          className={`h-[15px] w-[15px] shrink-0 ${
                            active ? "text-ul-accent" : "opacity-70"
                          }`}
                          strokeWidth={1.6}
                        />
                        {!isCompact && <span className="truncate">{item.title}</span>}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </nav>

      <div className="px-3 pb-4 pt-2">
        <button
          type="button"
          onClick={onToggleCollapsed}
          aria-label={isCompact ? "Expand sidebar" : "Collapse sidebar"}
          className={`hidden w-full items-center rounded-full px-3 py-2 text-[12px] text-[var(--ul-text-muted)] transition-colors hover:bg-ul-wash hover:text-[var(--ul-text-primary)] lg:flex ${
            isCompact ? "justify-center" : "gap-2"
          }`}
        >
          {isCompact ? (
            <PanelLeftOpen className="h-4 w-4" strokeWidth={1.5} />
          ) : (
            <>
              <PanelLeftClose className="h-4 w-4" strokeWidth={1.5} />
              <span>Collapse</span>
            </>
          )}
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside
        className={`hidden shrink-0 border-r border-ul-border/70 transition-[width] duration-200 lg:block ${
          collapsed ? "w-16" : "w-[224px]"
        }`}
      >
        {renderNav(collapsed)}
      </aside>
      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <button
            type="button"
            aria-label="Dismiss navigation backdrop"
            className="fixed inset-0 bg-black/30 backdrop-blur-[2px]"
            onClick={onCloseMobile}
          />
          <aside className="relative z-50 w-64 max-w-[85vw] border-r border-ul-border bg-ul-chrome shadow-soft">
            {renderNav(false)}
          </aside>
        </div>
      )}
    </>
  );
}
