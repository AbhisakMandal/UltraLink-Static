import { Layout } from "./components/Layout";
import { useNavigation } from "./hooks/useNavigation";
import { useSystemStatus } from "./hooks/useSystemStatus";
import { useTheme } from "./hooks/useTheme";
import { ComponentReferencePage } from "./pages/ComponentReferencePage";
import { DashboardPage } from "./pages/DashboardPage";
import { DataLoggerPage } from "./pages/DataLoggerPage";
import { DocumentationPage } from "./pages/DocumentationPage";
import { EngineeringNotesPage } from "./pages/EngineeringNotesPage";
import { ErrorAnalysisPage } from "./pages/ErrorAnalysisPage";
import { ExperimentLabPage } from "./pages/ExperimentLabPage";
import { HardwareCircuitPage } from "./pages/HardwareCircuitPage";
import { HardwareConfigPage } from "./pages/HardwareConfigPage";
import { HardwareOverviewPage } from "./pages/HardwareOverviewPage";
import { HardwareSimulationPage } from "./pages/HardwareSimulationPage";
import { LiveMessagingPage } from "./pages/LiveMessagingPage";
import { MessageHistoryPage } from "./pages/MessageHistoryPage";
import { PacketAnalyzerPage } from "./pages/PacketAnalyzerPage";
import { PerformanceMonitorPage } from "./pages/PerformanceMonitorPage";
import { ReceiverPage } from "./pages/ReceiverPage";
import { SettingsPage } from "./pages/SettingsPage";
import { SignalAnalyzerPage } from "./pages/SignalAnalyzerPage";
import { TransmitterPage } from "./pages/TransmitterPage";
import { findModule } from "./services/moduleRegistry";

export function App() {
  const { activeKey, navigate } = useNavigation();
  const { snapshot, refresh } = useSystemStatus();
  const { theme, setTheme, toggleTheme } = useTheme();
  const activeModule = findModule(activeKey);

  return (
    <Layout
      activeModule={activeModule}
      snapshot={snapshot}
      theme={theme}
      onToggleTheme={toggleTheme}
      onNavigate={navigate}
      onRefresh={() => void refresh()}
    >
      {activeKey === "dashboard" ? (
        <DashboardPage snapshot={snapshot} onNavigate={navigate} />
      ) : activeKey === "live-messaging" ? (
        <LiveMessagingPage snapshot={snapshot} />
      ) : activeKey === "transmitter" ? (
        <TransmitterPage snapshot={snapshot} />
      ) : activeKey === "receiver" ? (
        <ReceiverPage />
      ) : activeKey === "message-history" ? (
        <MessageHistoryPage snapshot={snapshot} />
      ) : activeKey === "signal-analyzer" ? (
        <SignalAnalyzerPage snapshot={snapshot} />
      ) : activeKey === "packet-analyzer" ? (
        <PacketAnalyzerPage snapshot={snapshot} />
      ) : activeKey === "error-analysis" ? (
        <ErrorAnalysisPage snapshot={snapshot} />
      ) : activeKey === "performance-monitor" ? (
        <PerformanceMonitorPage snapshot={snapshot} />
      ) : activeKey === "experiment-lab" ? (
        <ExperimentLabPage snapshot={snapshot} />
      ) : activeKey === "data-logger" ? (
        <DataLoggerPage snapshot={snapshot} />
      ) : activeKey === "hw-overview" ? (
        <HardwareOverviewPage onNavigate={navigate} />
      ) : activeKey === "tx-circuit" ? (
        <HardwareCircuitPage circuitId="tx" onNavigate={navigate} />
      ) : activeKey === "rx-circuit" ? (
        <HardwareCircuitPage circuitId="rx" onNavigate={navigate} />
      ) : activeKey === "system-circuit" ? (
        <HardwareCircuitPage circuitId="system" onNavigate={navigate} />
      ) : activeKey === "hw-simulation" ? (
        <HardwareSimulationPage />
      ) : activeKey === "hw-components" ? (
        <ComponentReferencePage />
      ) : activeKey === "hw-notes" ? (
        <EngineeringNotesPage />
      ) : activeKey === "hardware-config" ? (
        <HardwareConfigPage snapshot={snapshot} />
      ) : activeKey === "documentation" ? (
        <DocumentationPage />
      ) : (
        <SettingsPage snapshot={snapshot} theme={theme} onSetTheme={setTheme} />
      )}
    </Layout>
  );
}

export default App;
