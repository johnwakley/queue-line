import {
  ScenarioDefinition,
  SimulationConfig,
  SimulationScenario
} from "./simulationTypes";

export const BASE_CONFIG: SimulationConfig = {
  arrivalRatePerMinute: 30,
  consumerCount: 3,
  averageProcessingMs: 4500,
  processingJitterMs: 1500,
  visibilityTimeoutMs: 10000,
  maxReceiveCount: 4,
  longPollingWaitMs: 10000,
  fifoGroupCount: 3,
  failureProbability: 0
};

export const SCENARIO_DEFINITIONS: Record<
  SimulationScenario,
  ScenarioDefinition
> = {
  standard: {
    id: "standard",
    label: "Standard Queue",
    description:
      "High-throughput queue with at-least-once delivery and best-effort ordering.",
    highlight:
      "Focus on scaling throughput and matching producer/consumer rates."
  },
  fifo: {
    id: "fifo",
    label: "FIFO Queue",
    description:
      "Exactly-once processing with message groups that enforce ordered delivery.",
    configOverrides: {
      consumerCount: 2,
      arrivalRatePerMinute: 20,
      fifoGroupCount: 4,
      processingJitterMs: 600
    },
    highlight:
      "Only one message per group may be in flight at a time, preserving strict ordering."
  },
  "long-polling": {
    id: "long-polling",
    label: "Long Polling",
    description:
      "Consumers wait for up to 20 seconds for work, reducing empty responses and cost.",
    configOverrides: {
      consumerCount: 3,
      arrivalRatePerMinute: 18,
      longPollingWaitMs: 20000
    },
    highlight:
      "When the queue is empty, consumers wait longer before repolling, eliminating most empty receives."
  },
  "dead-letter": {
    id: "dead-letter",
    label: "Dead-Letter Handling",
    description:
      "Messages that keep failing roll into a dead-letter queue for inspection.",
    configOverrides: {
      consumerCount: 2,
      averageProcessingMs: 6500,
      processingJitterMs: 2500,
      visibilityTimeoutMs: 5000,
      maxReceiveCount: 3,
      failureProbability: 0.7
    },
    highlight:
      "A high failure rate and short visibility timeout drive messages into the DLQ for analysis."
  }
};

export const getScenarioConfig = (
  scenario: SimulationScenario
): SimulationConfig => ({
  ...BASE_CONFIG,
  ...(SCENARIO_DEFINITIONS[scenario].configOverrides ?? {})
});
