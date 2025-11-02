import "./StoryPanel.css";
import { useMemo } from "react";
import { useSimulationStore } from "../state/simulationStore";
import { SCENARIO_DEFINITIONS } from "../state/scenarioDefinitions";

const formatSeconds = (milliseconds: number): string => {
  const seconds = milliseconds / 1000;
  if (seconds < 60) {
    return `${seconds.toFixed(0)} sec`;
  }
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = Math.floor(seconds % 60);
  return `${minutes}m ${remainingSeconds}s`;
};

export const StoryPanel = (): JSX.Element => {
  const status = useSimulationStore((state) => state.status);
  const config = useSimulationStore((state) => state.config);
  const metricsHistory = useSimulationStore((state) => state.metricsHistory);
  const oldestAgeMs = useSimulationStore((state) => state.oldestMessageAgeMs);
  const scenario = useSimulationStore((state) => state.scenario);
  const messages = useSimulationStore((state) => state.messages);
  const totals = useSimulationStore((state) => state.totals);

  const latestMetrics =
    metricsHistory.length > 0
      ? metricsHistory[metricsHistory.length - 1]
      : undefined;
  const scenarioDefinition = SCENARIO_DEFINITIONS[scenario];

  const story = useMemo(() => {
    if (!latestMetrics) {
      return [
        "Simulation warming up. Messages will begin flowing through your queue shortly."
      ];
    }

    const parts: string[] = [];

    parts.push(
      scenarioDefinition.highlight ?? scenarioDefinition.description
    );

    if (scenario === "fifo") {
      const inFlightGroups = new Set(
        messages
          .filter((msg) => msg.state === "in-flight" && msg.groupId)
          .map((msg) => msg.groupId as string)
      ).size;
      const waitingGroups = new Set(
        messages
          .filter((msg) => msg.state === "available" && msg.groupId)
          .map((msg) => msg.groupId as string)
      ).size;
      parts.push(
        `FIFO ordering holds ${inFlightGroups} group${
          inFlightGroups === 1 ? "" : "s"
        } in flight with ${waitingGroups} waiting. New groups stay queued until earlier ones finish.`
      );
    }

    if (scenario === "long-polling") {
      parts.push(
        `Long polling issued ${latestMetrics.pollAttempts} poll${
          latestMetrics.pollAttempts === 1 ? "" : "s"
        } this tick with ${latestMetrics.emptyPolls} empty receive${
          latestMetrics.emptyPolls === 1 ? "" : "s"
        }. Total empty receives so far: ${totals.emptyPolls}.`
      );
    }

    if (scenario === "dead-letter") {
      parts.push(
        `Messages marked “will timeout” purposely exceed the ${formatSeconds(
          config.visibilityTimeoutMs
        )} visibility window. After ${config.maxReceiveCount} attempts they move into the DLQ.`
      );
    }

    if (latestMetrics.arrivals > latestMetrics.completions) {
      parts.push(
        `Producers are outrunning consumers right now (${latestMetrics.arrivals} arrivals vs ${latestMetrics.completions} completions on the last tick), so the queue depth is growing to ${latestMetrics.queued}.`
      );
    } else if (latestMetrics.queued === 0 && latestMetrics.inFlight === 0) {
      parts.push(
        "Consumers have drained the queue—no messages are waiting or in flight."
      );
    } else {
      parts.push(
        `Consumers kept pace this tick (completed ${latestMetrics.completions} messages) and hold ${latestMetrics.inFlight} in flight.`
      );
    }

    if (latestMetrics.deadLettered > 0) {
      parts.push(
        `A total of ${latestMetrics.deadLettered} messages have been routed to the dead-letter queue after exceeding the max receive count of ${config.maxReceiveCount}.`
      );
    }

    if (oldestAgeMs > config.visibilityTimeoutMs * 1.5) {
      parts.push(
        `The oldest message has been waiting ${formatSeconds(oldestAgeMs)}, which suggests increasing consumer capacity or boosting visibility timeout (currently ${formatSeconds(config.visibilityTimeoutMs)}).`
      );
    } else {
      parts.push(
        `Oldest message age is ${formatSeconds(oldestAgeMs)}, comfortably within the visibility window of ${formatSeconds(config.visibilityTimeoutMs)}.`
      );
    }

    return parts;
  }, [
    config,
    latestMetrics,
    oldestAgeMs,
    scenario,
    scenarioDefinition,
    messages,
    totals.emptyPolls
  ]);

  return (
    <section className="story-panel">
      <h2>Guided Narrative</h2>
      <p className="story-panel__status">
        {status === "running"
          ? "Simulation is running live. Adjust parameters to explore behavior."
          : "Simulation paused. Adjust settings or resume to continue."}
      </p>
      <ul>
        {story.map((line, index) => (
          <li key={index}>{line}</li>
        ))}
      </ul>
    </section>
  );
};
