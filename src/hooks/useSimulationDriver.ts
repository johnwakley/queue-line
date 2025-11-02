import { useEffect } from "react";
import { useSimulationStore } from "../state/simulationStore";

export const useSimulationDriver = (): void => {
  const status = useSimulationStore((state) => state.status);
  const tickIntervalMs = useSimulationStore((state) => state.tickIntervalMs);

  useEffect(() => {
    if (status !== "running") {
      return;
    }

    const interval = setInterval(() => {
      useSimulationStore.getState().advance();
    }, tickIntervalMs);

    return () => clearInterval(interval);
  }, [status, tickIntervalMs]);
};

