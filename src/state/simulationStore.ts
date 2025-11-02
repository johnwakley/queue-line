import { create } from "zustand";
import {
  SimulationConfig,
  SimulationMessage,
  SimulationMetricsPoint,
  SimulationScenario,
  SimulationTotals
} from "./simulationTypes";
import { getScenarioConfig } from "./scenarioDefinitions";

const TICK_INTERVAL_MS = 1000;
const HISTORY_LIMIT = 240;
const MAX_COMPLETED_MESSAGES = 120;

type SimulationStatus = "paused" | "running";

type SimulationStore = {
  scenario: SimulationScenario;
  status: SimulationStatus;
  clockMs: number;
  tickIntervalMs: number;
  config: SimulationConfig;
  messages: SimulationMessage[];
  metricsHistory: SimulationMetricsPoint[];
  totals: SimulationTotals;
  oldestMessageAgeMs: number;
  nextPollMs: number;
  start: () => void;
  pause: () => void;
  reset: () => void;
  updateConfig: (config: Partial<SimulationConfig>) => void;
  setScenario: (scenario: SimulationScenario) => void;
  advance: (deltaMs?: number) => void;
};

const emptyTotals = (): SimulationTotals => ({
  produced: 0,
  processed: 0,
  deadLettered: 0,
  requeued: 0,
  emptyPolls: 0
});

const buildScenarioState = (scenario: SimulationScenario) => ({
  clockMs: 0,
  config: getScenarioConfig(scenario),
  messages: [] as SimulationMessage[],
  metricsHistory: [] as SimulationMetricsPoint[],
  totals: emptyTotals(),
  oldestMessageAgeMs: 0,
  nextPollMs: 0
});

let idCounter = 0;
let sequenceCounter = 0;

const generateId = (): string => {
  idCounter += 1;
  return `msg-${idCounter}`;
};

const nextSequence = (): number => {
  sequenceCounter += 1;
  return sequenceCounter;
};

const resetCounters = () => {
  idCounter = 0;
  sequenceCounter = 0;
};

const samplePoisson = (lambda: number): number => {
  if (lambda <= 0) {
    return 0;
  }

  const limit = Math.exp(-lambda);
  let k = 0;
  let p = 1;

  while (p > limit) {
    k += 1;
    p *= Math.random();
  }

  return k - 1;
};

const sampleProcessingTime = (average: number, jitter: number): number => {
  const min = Math.max(200, average - jitter);
  const max = average + jitter;
  return Math.trunc(min + Math.random() * (max - min));
};

const computeOldestAge = (messages: SimulationMessage[], now: number): number => {
  if (!messages.length) {
    return 0;
  }

  const oldest = messages.reduce((acc, msg) => {
    if (msg.state === "deleted" || msg.state === "dead-letter") {
      return acc;
    }
    return Math.min(acc, msg.createdAtMs);
  }, Number.POSITIVE_INFINITY);

  if (!Number.isFinite(oldest)) {
    return 0;
  }

  return now - oldest;
};

export const useSimulationStore = create<SimulationStore>((set, get) => {
  const initialScenario: SimulationScenario = "standard";
  const initialState = buildScenarioState(initialScenario);

  return {
    scenario: initialScenario,
    status: "running",
    tickIntervalMs: TICK_INTERVAL_MS,
    ...initialState,
    start: () => set({ status: "running" }),
    pause: () => set({ status: "paused" }),
    reset: () => {
      resetCounters();
      set((state) => ({
        status: "paused",
        ...buildScenarioState(state.scenario)
      }));
    },
    updateConfig: (config) =>
      set((state) => ({
        config: { ...state.config, ...config }
      })),
    setScenario: (scenario) => {
      resetCounters();
      set({
        scenario,
        status: "paused",
        ...buildScenarioState(scenario)
      });
    },
    advance: (deltaMs = TICK_INTERVAL_MS) => {
      const { scenario, config } = get();

      set((state) => {
        const clockMs = state.clockMs + deltaMs;
        const lambda = (config.arrivalRatePerMinute / 60000) * deltaMs;
        const arrivals = samplePoisson(lambda);

        let nextPollMs = Math.max(0, state.nextPollMs - deltaMs);

        let messages = state.messages.map((msg) => ({ ...msg }));
        let completions = 0;
        let requeues = 0;
        let deadLetteredThisTick = 0;

        for (const message of messages) {
          if (message.state !== "in-flight") {
            continue;
          }

          message.elapsedInFlightMs += deltaMs;
          message.remainingProcessingMs -= deltaMs;

          if (message.remainingProcessingMs <= 0) {
            message.state = "deleted";
            message.lastStateChangeMs = clockMs;
            message.remainingProcessingMs = 0;
            completions += 1;
            continue;
          }

          if (message.elapsedInFlightMs >= config.visibilityTimeoutMs) {
            if (message.deliveryCount >= config.maxReceiveCount) {
              message.state = "dead-letter";
              message.lastStateChangeMs = clockMs;
              message.remainingProcessingMs = 0;
              deadLetteredThisTick += 1;
            } else {
              message.state = "available";
              message.lastStateChangeMs = clockMs;
              message.remainingProcessingMs = 0;
              message.elapsedInFlightMs = 0;
              requeues += 1;
            }
          }
        }

        const availableMessages = messages.filter(
          (message) => message.state === "available"
        );
        const inFlightMessages = messages.filter(
          (message) => message.state === "in-flight"
        );

        if (scenario === "fifo") {
          availableMessages.sort((a, b) => a.sequence - b.sequence);
        } else {
          availableMessages.sort((a, b) => a.lastStateChangeMs - b.lastStateChangeMs);
        }

        const queueHasMessages = availableMessages.length > 0;
        if (scenario === "long-polling" && queueHasMessages) {
          nextPollMs = 0;
        }

        const maxPotentialPolls = Math.min(
          config.consumerCount,
          Math.max(0, config.consumerCount - inFlightMessages.length)
        );

        let pollAttempts = 0;
        let plannedDispatch = 0;

        if (scenario === "long-polling") {
          if (nextPollMs > 0 && !queueHasMessages) {
            pollAttempts = 0;
            plannedDispatch = 0;
          } else if (maxPotentialPolls > 0) {
            pollAttempts = maxPotentialPolls;
            plannedDispatch = Math.min(maxPotentialPolls, availableMessages.length);
            nextPollMs = config.longPollingWaitMs;
          }

          if (pollAttempts === 0 && !queueHasMessages) {
            nextPollMs = Math.max(nextPollMs, config.longPollingWaitMs);
          }
        } else {
          pollAttempts = maxPotentialPolls;
          plannedDispatch = Math.min(maxPotentialPolls, availableMessages.length);
        }

        const activeGroups =
          scenario === "fifo"
            ? new Set(
                inFlightMessages
                  .filter((msg) => msg.groupId)
                  .map((msg) => msg.groupId as string)
              )
            : null;

        let deliveries = 0;

        for (let i = 0; i < plannedDispatch; i += 1) {
          let nextIndex = 0;

          if (scenario === "fifo" && activeGroups) {
            nextIndex = availableMessages.findIndex((msg) => {
              if (!msg.groupId) {
                return true;
              }
              return !activeGroups.has(msg.groupId);
            });

            if (nextIndex === -1) {
              break;
            }
          }

          const [next] = availableMessages.splice(nextIndex, 1);

          if (scenario === "fifo" && next.groupId && activeGroups) {
            activeGroups.add(next.groupId);
          }

          next.state = "in-flight";
          next.deliveryCount += 1;
          next.processingTimeMs = sampleProcessingTime(
            config.averageProcessingMs,
            config.processingJitterMs
          );

          if (scenario === "dead-letter" && next.shouldTimeout) {
            next.processingTimeMs = config.visibilityTimeoutMs + deltaMs * 3;
          }

          next.remainingProcessingMs = next.processingTimeMs;
          next.elapsedInFlightMs = 0;
          next.lastStateChangeMs = clockMs;
          deliveries += 1;
        }

        for (let i = 0; i < arrivals; i += 1) {
          const sequence = nextSequence();
          const groupId =
            scenario === "fifo"
              ? `Group ${((sequence - 1) % Math.max(1, config.fifoGroupCount)) + 1}`
              : undefined;

          messages.push({
            id: generateId(),
            sequence,
            state: "available",
            deliveryCount: 0,
            processingTimeMs: 0,
            remainingProcessingMs: 0,
            createdAtMs: clockMs,
            lastStateChangeMs: clockMs,
            elapsedInFlightMs: 0,
            groupId,
            shouldTimeout:
              scenario === "dead-letter"
                ? Math.random() < config.failureProbability
                : undefined
          });
        }

        const activeMessages = messages.filter(
          (msg) => msg.state === "available" || msg.state === "in-flight"
        );
        const completedMessages = messages.filter(
          (msg) => msg.state === "deleted" || msg.state === "dead-letter"
        );
        const retainedCompleted = completedMessages.slice(-MAX_COMPLETED_MESSAGES);
        messages = [...activeMessages, ...retainedCompleted];

        const queued = messages.filter((msg) => msg.state === "available").length;
        const inFlight = messages.filter((msg) => msg.state === "in-flight").length;

        const processedTotal = state.totals.processed + completions;
        const deadLetteredTotal = state.totals.deadLettered + deadLetteredThisTick;
        const producedTotal = state.totals.produced + arrivals;
        const emptyPolls = Math.max(0, pollAttempts - deliveries);
        const emptyPollsTotal = state.totals.emptyPolls + emptyPolls;

        const metricsPoint: SimulationMetricsPoint = {
          clockMs,
          queued,
          inFlight,
          processed: processedTotal,
          deadLettered: deadLetteredTotal,
          arrivals,
          completions,
          requeues,
          pollAttempts,
          emptyPolls
        };

        const metricsHistory = [...state.metricsHistory, metricsPoint].slice(
          -HISTORY_LIMIT
        );

        const totals: SimulationTotals = {
          produced: producedTotal,
          processed: processedTotal,
          deadLettered: deadLetteredTotal,
          requeued: state.totals.requeued + requeues,
          emptyPolls: emptyPollsTotal
        };

        const oldestAgeMs = computeOldestAge(messages, clockMs);

        return {
          ...state,
          clockMs,
          messages,
          metricsHistory,
          totals,
          oldestMessageAgeMs: oldestAgeMs,
          nextPollMs
        };
      });
    }
  };
});
