export type SimulationScenario = "standard" | "fifo" | "long-polling" | "dead-letter";

export type MessageState = "available" | "in-flight" | "deleted" | "dead-letter";

export type SimulationMessage = {
  id: string;
  sequence: number;
  state: MessageState;
  deliveryCount: number;
  processingTimeMs: number;
  remainingProcessingMs: number;
  createdAtMs: number;
  lastStateChangeMs: number;
  elapsedInFlightMs: number;
  groupId?: string;
  shouldTimeout?: boolean;
};

export type SimulationConfig = {
  arrivalRatePerMinute: number;
  consumerCount: number;
  averageProcessingMs: number;
  processingJitterMs: number;
  visibilityTimeoutMs: number;
  maxReceiveCount: number;
  longPollingWaitMs: number;
  fifoGroupCount: number;
  failureProbability: number;
};

export type SimulationMetricsPoint = {
  clockMs: number;
  queued: number;
  inFlight: number;
  processed: number;
  deadLettered: number;
  arrivals: number;
  completions: number;
  requeues: number;
  pollAttempts: number;
  emptyPolls: number;
};

export type SimulationTotals = {
  produced: number;
  processed: number;
  deadLettered: number;
  requeued: number;
  emptyPolls: number;
};

export type ScenarioDefinition = {
  id: SimulationScenario;
  label: string;
  description: string;
  configOverrides?: Partial<SimulationConfig>;
  highlight?: string;
};
