import { AppShell } from "./components/AppShell";
import { ScenarioPicker } from "./components/ScenarioPicker";
import { QueueCanvas } from "./components/QueueCanvas";
import { ControlPanel } from "./components/ControlPanel";
import { MetricsPanel } from "./components/MetricsPanel";
import { StoryPanel } from "./components/StoryPanel";
import { useSimulationDriver } from "./hooks/useSimulationDriver";

const App = (): JSX.Element => {
  useSimulationDriver();

  return (
    <AppShell
      header={<ScenarioPicker />}
      main={<QueueCanvas />}
      sidebar={<ControlPanel />}
      footer={
        <>
          <MetricsPanel />
          <StoryPanel />
        </>
      }
    />
  );
};

export default App;
