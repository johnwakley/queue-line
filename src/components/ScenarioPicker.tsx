import "./ScenarioPicker.css";
import { useMemo } from "react";
import { useSimulationStore } from "../state/simulationStore";
import { SCENARIO_DEFINITIONS } from "../state/scenarioDefinitions";

type ScenarioOption = {
  id: "standard" | "fifo" | "long-polling" | "dead-letter";
  label: string;
  description: string;
  highlight?: string;
};

export const ScenarioPicker = (): JSX.Element => {
  const activeScenario = useSimulationStore((state) => state.scenario);
  const setScenario = useSimulationStore((state) => state.setScenario);

  const scenarioOptions: ScenarioOption[] = useMemo(
    () =>
      Object.values(SCENARIO_DEFINITIONS).map((definition) => ({
        id: definition.id,
        label: definition.label,
        description: definition.description,
        highlight: definition.highlight
      })),
    []
  );

  const handleSelect = (scenario: ScenarioOption) => {
    if (scenario.id === activeScenario) {
      return;
    }
    setScenario(scenario.id);
  };

  return (
    <div className="scenario-picker">
      <div className="scenario-picker__heading">
        <h1>AWS SQS Visualizer</h1>
        <p>Explore how producers, queues, and consumers interact in SQS.</p>
      </div>
      <div className="scenario-picker__options">
        {scenarioOptions.map((scenario) => {
          const isActive = activeScenario === scenario.id;
          return (
            <button
              key={scenario.id}
              className="scenario-picker__option"
              type="button"
              data-active={isActive}
              onClick={() => handleSelect(scenario)}
            >
              <span className="scenario-picker__label">{scenario.label}</span>
              <span className="scenario-picker__description">
                {scenario.description}
              </span>
              {scenario.highlight && (
                <span className="scenario-picker__highlight">
                  {scenario.highlight}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};
