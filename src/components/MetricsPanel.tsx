import "./MetricsPanel.css";
import { useMemo } from "react";
import {
  Line,
  LineChart,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Area,
  AreaChart
} from "recharts";
import { useSimulationStore } from "../state/simulationStore";

export const MetricsPanel = (): JSX.Element => {
  const metricsHistory = useSimulationStore((state) => state.metricsHistory);

  const chartData = useMemo(() => {
    return metricsHistory.map((point) => ({
      time: Math.round(point.clockMs / 1000),
      queued: point.queued,
      inFlight: point.inFlight,
      processed: point.processed,
      deadLettered: point.deadLettered,
      arrivals: point.arrivals,
      completions: point.completions,
      requeues: point.requeues,
      pollAttempts: point.pollAttempts,
      emptyPolls: point.emptyPolls
    }));
  }, [metricsHistory]);

  return (
    <section className="metrics-panel">
      <div>
        <h2>Metrics Timeline</h2>
        <p>
          Track how queue depth, consumer efficiency, and total completions evolve over time.
        </p>
      </div>
      {chartData.length < 3 ? (
        <div className="metrics-panel__placeholder" role="img" aria-label="Charts placeholder">
          <span>Simulation running… gathering samples.</span>
        </div>
      ) : (
        <div className="metrics-panel__charts">
          <div className="metrics-panel__chart">
            <ResponsiveContainer width="100%" height={240}>
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="time" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="queued"
                  stroke="#2563eb"
                  strokeWidth={2}
                  dot={false}
                  name="Queued"
                />
                <Line
                  type="monotone"
                  dataKey="inFlight"
                  stroke="#f97316"
                  strokeWidth={2}
                  dot={false}
                  name="In Flight"
                />
              </LineChart>
            </ResponsiveContainer>
          </div>

          <div className="metrics-panel__chart">
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="time" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} allowDecimals={false} />
                <Tooltip />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="pollAttempts"
                  stroke="#1d4ed8"
                  strokeWidth={2}
                  dot={false}
                  name="Poll attempts"
                />
                <Line
                  type="monotone"
                  dataKey="emptyPolls"
                  stroke="#dc2626"
                  strokeWidth={2}
                  strokeDasharray="5 5"
                  dot={false}
                  name="Empty poll responses"
                />
              </LineChart>
            </ResponsiveContainer>
          </div>

          <div className="metrics-panel__chart">
            <ResponsiveContainer width="100%" height={240}>
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="processedGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.6} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="deadLetterGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#dc2626" stopOpacity={0.6} />
                    <stop offset="95%" stopColor="#dc2626" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="time" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Legend />
                <Area
                  type="monotone"
                  dataKey="processed"
                  stroke="#10b981"
                  fill="url(#processedGradient)"
                  name="Processed total"
                />
                <Area
                  type="monotone"
                  dataKey="deadLettered"
                  stroke="#dc2626"
                  fill="url(#deadLetterGradient)"
                  name="Dead-letter total"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </section>
  );
};
