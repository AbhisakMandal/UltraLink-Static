import { type ReactNode, useState } from "react";
import type { ThemeMode } from "../hooks/useTheme";
import { SHOWCASE_NOTICE } from "../services/staticProtocol";
import type { ModuleDefinition, ModuleKey } from "../types/navigation";
import type { SystemSnapshot } from "../types/system";
import { Sidebar } from "./Sidebar";
import { TopBar } from "./TopBar";

interface LayoutProps {
  activeModule: ModuleDefinition;
  snapshot: SystemSnapshot;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onNavigate: (key: ModuleKey) => void;
  onRefresh: () => void;
  children: ReactNode;
}

export function Layout({
  activeModule,
  snapshot,
  theme,
  onToggleTheme,
  onNavigate,
  onRefresh,
  children,
}: LayoutProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div className="flex min-h-screen bg-ul-canvas text-[var(--ul-text-primary)]">
      <Sidebar
        activeKey={activeModule.key}
        onNavigate={onNavigate}
        collapsed={collapsed}
        onToggleCollapsed={() => setCollapsed((v) => !v)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar
          module={activeModule}
          snapshot={snapshot}
          theme={theme}
          onToggleTheme={onToggleTheme}
          onNavigate={onNavigate}
          onRefresh={onRefresh}
          onOpenMobileMenu={() => setMobileOpen(true)}
        />
        <div
          role="note"
          className="border-b border-ul-border/80 bg-ul-well/65 px-5 py-1.5 text-center text-[11px] font-medium text-[var(--ul-text-secondary)] lg:px-10"
        >
          <span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-ul-accent align-middle" />
          {SHOWCASE_NOTICE}
        </div>
        <main className="flex-1 overflow-y-auto px-5 pb-16 pt-4 sm:px-8 lg:px-12">
          <div key={activeModule.key} className="ul-animate-enter mx-auto max-w-[1160px]">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
