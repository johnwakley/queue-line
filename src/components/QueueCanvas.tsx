import "./QueueCanvas.css";
import { useMemo } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { SimulationMessage, SimulationScenario } from "../state/simulationTypes";
import { useSimulationStore } from "../state/simulationStore";

const laneOrder: Array<{
  id: "available" | "in-flight" | "deleted" | "dead-letter";
  label: string;
  accent: string;
  description: string;
}> = [
  {
    id: "available",
    label: "Queue",
    accent: "#2563eb",
    description: "Messages waiting for consumers."
  },
  {
    id: "in-flight",
    label: "In Flight",
    accent: "#f97316",
    description: "Currently being processed."
  },
  {
    id: "deleted",
    label: "Processed",
    accent: "#10b981",
    description: "Successfully deleted after processing."
  },
  {
    id: "dead-letter",
    label: "Dead-Letter Queue",
    accent: "#dc2626",
    description: "Exceeded max receive count."
  }
];

const formatSeconds = (milliseconds: number): string => {
  return `${Math.max(0, Math.floor(milliseconds / 1000))}s`;
};

const MessageBadge = ({
  message,
  accent,
  now,
  scenario
}: {
  message: SimulationMessage;
  accent: string;
  now: number;
  scenario: SimulationScenario;
}): JSX.Element => {
  const age = now - message.createdAtMs;
  const completion =
    message.state === "in-flight" && message.processingTimeMs > 0
      ? Math.min(
          1,
          1 - message.remainingProcessingMs / message.processingTimeMs
        )
      : message.state === "deleted"
        ? 1
        : 0;

  return (
    <motion.div
      layout
      initial={{ scale: 0.8, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      exit={{ scale: 0.6, opacity: 0 }}
      transition={{ duration: 0.3 }}
      className="queue-canvas__badge"
      data-state={message.state}
    >
      <span className="queue-canvas__badge-indicator" style={{ background: accent }} />
      <div className="queue-canvas__badge-meta">
        <strong>{message.id}</strong>
        <span>
          {formatSeconds(age)} · #{message.sequence}
        </span>
      </div>
      {message.state === "in-flight" && (
        <div className="queue-canvas__progress">
          <div
            className="queue-canvas__progress-bar"
            style={{ width: `${Math.round(completion * 100)}%`, background: accent }}
          />
        </div>
      )}
      {(() => {
        const tags: Array<{ label: string; variant?: string }> = [];

        if (message.state === "available") {
          tags.push({ label: "ready" });
        }

        if (message.state === "dead-letter") {
          tags.push({ label: "DLQ", variant: "danger" });
        }

        if (message.deliveryCount > 1) {
          tags.push({
            label: `retry ${message.deliveryCount}`,
            variant: "warning"
          });
        }

        if (message.groupId) {
          tags.push({ label: message.groupId, variant: "group" });
        }

        if (scenario === "dead-letter" && message.shouldTimeout) {
          tags.push({ label: "will timeout", variant: "danger" });
        }

        if (!tags.length) {
          return null;
        }

        return (
          <div className="queue-canvas__badge-tags">
            {tags.map((tag) => (
              <span
                key={`${message.id}-${tag.label}`}
                className={`queue-canvas__meta-tag${
                  tag.variant ? ` queue-canvas__meta-tag--${tag.variant}` : ""
                }`}
              >
                {tag.label}
              </span>
            ))}
          </div>
        );
      })()}
    </motion.div>
  );
};

export const QueueCanvas = (): JSX.Element => {
  const clockMs = useSimulationStore((state) => state.clockMs);
  const messages = useSimulationStore((state) => state.messages);
  const scenario = useSimulationStore((state) => state.scenario);

  const grouped = useMemo(() => {
    const lanes: Record<string, SimulationMessage[]> = {
      available: [],
      "in-flight": [],
      deleted: [],
      "dead-letter": []
    };

    for (const message of messages) {
      lanes[message.state]?.push(message);
    }

    return lanes;
  }, [messages]);

  const decoratedLanes = useMemo(() => {
    return laneOrder.map((lane) => {
      if (scenario === "fifo" && lane.id === "available") {
        return {
          ...lane,
          description: "FIFO groups wait their turn; only one per group is polled."
        };
      }
      if (scenario === "long-polling" && lane.id === "available") {
        return {
          ...lane,
          description: "Consumers wait up to 20s, reducing empty receives when idle."
        };
      }
      if (scenario === "dead-letter" && lane.id === "dead-letter") {
        return {
          ...lane,
          description: "Failed repeatedly; inspect and replay when downstream is ready."
        };
      }
      return lane;
    });
  }, [scenario]);

  return (
    <div className="queue-canvas">
      {decoratedLanes.map((lane) => {
        const laneMessages = grouped[lane.id].slice(0, 18);
        return (
          <section key={lane.id} className="queue-canvas__lane">
            <header style={{ borderColor: lane.accent }}>
              <h3>{lane.label}</h3>
              <span>{lane.description}</span>
              <strong>{grouped[lane.id].length}</strong>
            </header>
            <div className="queue-canvas__lane-body">
              <AnimatePresence initial={false}>
                {laneMessages.length === 0 ? (
                  <motion.div
                    className="queue-canvas__empty"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                  >
                    <span>Empty</span>
                  </motion.div>
                ) : (
                  laneMessages.map((message) => (
                    <MessageBadge
                      key={message.id}
                      message={message}
                      accent={lane.accent}
                      now={clockMs}
                      scenario={scenario}
                    />
                  ))
                )}
              </AnimatePresence>
            </div>
          </section>
        );
      })}
    </div>
  );
};
