import "./ControlPanel.css";
import { ChangeEvent } from "react";
import { useSimulationStore } from "../state/simulationStore";
import { SCENARIO_DEFINITIONS } from "../state/scenarioDefinitions";

const formatNumber = (value: number): string => value.toString();

export const ControlPanel = (): JSX.Element => {
  const status = useSimulationStore((state) => state.status);
  const start = useSimulationStore((state) => state.start);
  const pause = useSimulationStore((state) => state.pause);
  const reset = useSimulationStore((state) => state.reset);
  const config = useSimulationStore((state) => state.config);
  const updateConfig = useSimulationStore((state) => state.updateConfig);
  const totals = useSimulationStore((state) => state.totals);
  const scenario = useSimulationStore((state) => state.scenario);

  const scenarioDefinition = SCENARIO_DEFINITIONS[scenario];

  const handleNumberChange =
    (key: keyof typeof config) =>
    (event: ChangeEvent<HTMLInputElement>) => {
      const numeric = Number.parseFloat(event.target.value);
      if (Number.isNaN(numeric)) {
        return;
      }
      updateConfig({ [key]: numeric });
    };

  return (
    <div className="control-panel">
      <div className="control-panel__header">
        <h2>Controls</h2>
        <span className={`control-panel__status control-panel__status--${status}`}>
          {status === "running" ? "Running" : "Paused"}
        </span>
      </div>
      <div className="control-panel__scenario">
        <span>Scenario: {scenarioDefinition.label}</span>
        {scenarioDefinition.highlight && (
          <p>{scenarioDefinition.highlight}</p>
        )}
        {!scenarioDefinition.highlight && (
          <p>{scenarioDefinition.description}</p>
        )}
      </div>

      <div className="control-panel__actions">
        <button type="button" onClick={start} disabled={status === "running"}>
          Start
        </button>
        <button type="button" onClick={pause} disabled={status === "paused"}>
          Pause
        </button>
        <button type="button" onClick={reset}>
          Reset
        </button>
      </div>

      <div className="control-panel__group">
        <label htmlFor="arrivalRate">
          Producer arrival rate
          <span>{formatNumber(config.arrivalRatePerMinute)} msg/min</span>
        </label>
        <input
          id="arrivalRate"
          type="range"
          min={5}
          max={120}
          step={5}
          value={config.arrivalRatePerMinute}
          onChange={handleNumberChange("arrivalRatePerMinute")}
        />
      </div>

      <div className="control-panel__group">
        <label htmlFor="consumerCount">
          Consumers polling
          <span>{config.consumerCount}</span>
        </label>
        <input
          id="consumerCount"
          type="range"
          min={1}
          max={8}
          value={config.consumerCount}
          onChange={handleNumberChange("consumerCount")}
        />
      </div>

      <div className="control-panel__group">
        <label htmlFor="processingTime">
          Avg. processing time
          <span>{Math.round(config.averageProcessingMs / 1000)} sec</span>
        </label>
        <input
          id="processingTime"
          type="range"
          min={1000}
          max={12000}
          step={500}
          value={config.averageProcessingMs}
          onChange={handleNumberChange("averageProcessingMs")}
        />
      </div>

      <div className="control-panel__group">
        <label htmlFor="visibilityTimeout">
          Visibility timeout
          <span>{Math.round(config.visibilityTimeoutMs / 1000)} sec</span>
        </label>
        <input
          id="visibilityTimeout"
          type="range"
          min={2000}
          max={30000}
          step={1000}
          value={config.visibilityTimeoutMs}
          onChange={handleNumberChange("visibilityTimeoutMs")}
        />
      </div>

      <div className="control-panel__group control-panel__group--totals">
        <h3>Lifetime Totals</h3>
        <dl>
          <div>
            <dt>Produced</dt>
            <dd>{totals.produced}</dd>
          </div>
          <div>
            <dt>Processed</dt>
            <dd>{totals.processed}</dd>
          </div>
          <div>
            <dt>Dead-lettered</dt>
            <dd>{totals.deadLettered}</dd>
          </div>
          <div>
            <dt>Requeued</dt>
            <dd>{totals.requeued}</dd>
          </div>
          <div>
            <dt>Empty polls</dt>
            <dd>{totals.emptyPolls}</dd>
          </div>
        </dl>
      </div>
    </div>
  );
};
