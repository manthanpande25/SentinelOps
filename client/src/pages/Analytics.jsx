
import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  Clock,
  FileText,
  RefreshCw,
  Server,
  TrendingUp,
} from "lucide-react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";

import api from "../services/api";
import DashboardLayout from "../layouts/DashboardLayout";

const COLORS = [
  "#818cf8",
  "#60a5fa",
  "#f59e0b",
  "#f87171",
  "#34d399",
];

const chartTooltipStyle = {
  backgroundColor: "#111827",
  border: "1px solid #374151",
  borderRadius: "10px",
  color: "#f9fafb",
};

const formatNumber = (value = 0) =>
  new Intl.NumberFormat("en-IN").format(value);

const formatDate = (date) => {
  if (!date) return "";
  return new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
  });
};

function StatCard({ title, value, subtitle, icon: Icon, accent }) {
  return (
    <div className="rounded-xl border border-border bg-surface p-5 transition hover:border-accent/40">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-secondary">{title}</p>

        <div className={`rounded-lg p-2 ${accent}`}>
          <Icon size={18} />
        </div>
      </div>

      <h2 className="mt-4 text-2xl font-semibold text-primary">
        {value}
      </h2>

      <p className="mt-1 text-xs text-muted">{subtitle}</p>
    </div>
  );
}

function ChartCard({ title, subtitle, children, className = "" }) {
  return (
    <section
      className={`min-w-0 rounded-xl border border-border bg-surface p-5 ${className}`}
    >
      <div className="mb-5">
        <h3 className="font-semibold text-primary">{title}</h3>
        <p className="mt-1 text-xs text-secondary">{subtitle}</p>
      </div>

      {children}
    </section>
  );
}

function EmptyChart() {
  return (
    <div className="flex h-[260px] flex-col items-center justify-center gap-2 text-center">
      <Activity size={25} className="text-muted" />
      <p className="text-sm text-secondary">No data available</p>
      <p className="text-xs text-muted">
        Try selecting another date range or environment.
      </p>
    </div>
  );
}

function AnalyticsContent() {
  const navigate = useNavigate();

  const [range, setRange] = useState("7d");
  const [environment, setEnvironment] = useState("");
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchAnalytics = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/analytics", {
        params: {
          range,
          ...(environment ? { environment } : {}),
        },
      });

      // Backend returns overview and chart data directly.
      setAnalytics(response.data);
    } catch (err) {
      console.error("Analytics fetch error:", err);

      setError(
        err.response?.data?.message ||
        "Unable to load analytics. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, [range, environment]);

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  const overview = analytics?.overview || {};
  const logLevels = analytics?.logLevels || {};
  const logVolume = analytics?.logVolume || [];
  const environmentBreakdown = analytics?.environmentBreakdown || [];
  const topFailingServices = analytics?.topFailingServices || [];
  const incidentTrends = analytics?.incidentTrends || [];

  const levelData = [
    { name: "DEBUG", value: logLevels.DEBUG || 0 },
    { name: "INFO", value: logLevels.INFO || 0 },
    { name: "WARN", value: logLevels.WARN || 0 },
    { name: "ERROR", value: logLevels.ERROR || 0 },
    { name: "FATAL", value: logLevels.FATAL || 0 },
  ].filter((item) => item.value > 0);

  const hasData = Boolean(analytics);

  if (loading && !hasData) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center gap-3 text-secondary">
        <RefreshCw size={19} className="animate-spin" />
        <span className="text-sm">Loading analytics...</span>
      </div>
    );
  }

  if (error && !hasData) {
    return (
      <div className="rounded-xl border border-border bg-surface p-8 text-center">
        <AlertTriangle size={30} className="mx-auto text-red-400" />

        <h2 className="mt-3 font-semibold text-primary">
          Analytics unavailable
        </h2>

        <p className="mt-2 text-sm text-secondary">{error}</p>

        <button
          onClick={fetchAnalytics}
          className="mt-5 inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white hover:opacity-90"
        >
          <RefreshCw size={15} />
          Try again
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-[1600px] space-y-6">

      {/* Page Header */}
      <div className="flex flex-col gap-4">
        <button
          onClick={() => navigate("/dashboard")}
          className="inline-flex w-fit items-center gap-2 text-sm text-secondary transition hover:text-primary"
        >
          <ArrowLeft size={16} />
          Back to Dashboard
        </button>

        <div className="flex flex-col justify-between gap-4 xl:flex-row xl:items-end">
          <div>
            <div className="flex items-center gap-2">
              <div className="rounded-lg bg-accent/10 p-2 text-accent">
                <Activity size={20} />
              </div>

              <h1 className="text-2xl font-semibold text-primary">
                Analytics
              </h1>
            </div>

            <p className="mt-2 text-sm text-secondary">
              Monitor application activity, errors and incident trends.
            </p>
          </div>

          {/* Filters */}
          <div className="flex flex-wrap items-center gap-3">
            <select
              value={environment}
              onChange={(e) => setEnvironment(e.target.value)}
              className="min-w-[165px] rounded-lg border border-border bg-surface px-3 py-2.5 text-sm text-primary outline-none transition hover:bg-surface-hover focus:border-accent"
              style={{ colorScheme: "dark" }}
            >
              <option value="">All environments</option>
              <option value="development">Development</option>
              <option value="staging">Staging</option>
              <option value="production">Production</option>
            </select>

            <select
              value={range}
              onChange={(e) => setRange(e.target.value)}
              className="min-w-[140px] rounded-lg border border-border bg-surface px-3 py-2.5 text-sm text-primary outline-none transition hover:bg-surface-hover focus:border-accent"
              style={{ colorScheme: "dark" }}
            >
              <option value="7d">Last 7 days</option>
              <option value="30d">Last 30 days</option>
              <option value="90d">Last 90 days</option>
            </select>

            <button
              onClick={fetchAnalytics}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-lg border border-border bg-surface px-4 py-2.5 text-sm text-primary transition hover:bg-surface-hover disabled:cursor-not-allowed disabled:opacity-50"
            >
              <RefreshCw
                size={15}
                className={loading ? "animate-spin" : ""}
              />
              Refresh
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-500/20 bg-red-500/5 px-4 py-3 text-sm text-red-400">
          {error}
        </div>
      )}

      {/* Overview Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 2xl:grid-cols-4">
        <StatCard
          title="Total Logs"
          value={formatNumber(overview.totalLogs)}
          subtitle="Logs received in selected period"
          icon={FileText}
          accent="bg-blue-500/10 text-blue-400"
        />

        <StatCard
          title="Error Logs"
          value={formatNumber(overview.totalErrors)}
          subtitle="ERROR and FATAL events"
          icon={AlertTriangle}
          accent="bg-red-500/10 text-red-400"
        />

        <StatCard
          title="Error Rate"
          value={`${Number(overview.errorRate || 0).toFixed(2)}%`}
          subtitle="Percentage of error logs"
          icon={TrendingUp}
          accent="bg-amber-500/10 text-amber-400"
        />

        <StatCard
          title="New Incidents"
          value={formatNumber(overview.totalIncidents)}
          subtitle="First detected in selected period"
          icon={Activity}
          accent="bg-purple-500/10 text-purple-400"
        />
      </div>

      {/* Log Volume and Incident Trends */}
      <div className="grid grid-cols-1 gap-5 2xl:grid-cols-2">
        <ChartCard
          title="Log Volume"
          subtitle="Daily logs compared with error activity"
        >
          {logVolume.length > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <LineChart
                data={logVolume}
                margin={{ top: 8, right: 12, left: -15, bottom: 0 }}
              >
                <CartesianGrid
                  stroke="currentColor"
                  opacity={0.08}
                  vertical={false}
                />

                <XAxis
                  dataKey="date"
                  tickFormatter={formatDate}
                  stroke="#6b7280"
                  tick={{ fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />

                <YAxis
                  stroke="#6b7280"
                  tick={{ fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  allowDecimals={false}
                />

                <Tooltip
                  labelFormatter={formatDate}
                  contentStyle={chartTooltipStyle}
                />

                <Legend
                  wrapperStyle={{ fontSize: "12px", paddingTop: "12px" }}
                />

                <Line
                  type="monotone"
                  dataKey="total"
                  name="Total Logs"
                  stroke="#818cf8"
                  strokeWidth={2.5}
                  dot={false}
                  activeDot={{ r: 5 }}
                />

                <Line
                  type="monotone"
                  dataKey="errors"
                  name="Errors"
                  stroke="#f87171"
                  strokeWidth={2.5}
                  dot={false}
                  activeDot={{ r: 5 }}
                />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <EmptyChart />
          )}
        </ChartCard>

        <ChartCard
          title="Incident Trends"
          subtitle="New incidents detected over time"
        >
          {incidentTrends.length > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart
                data={incidentTrends}
                margin={{ top: 8, right: 12, left: -15, bottom: 0 }}
              >
                <CartesianGrid
                  stroke="currentColor"
                  opacity={0.08}
                  vertical={false}
                />

                <XAxis
                  dataKey="date"
                  tickFormatter={formatDate}
                  stroke="#6b7280"
                  tick={{ fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />

                <YAxis
                  stroke="#6b7280"
                  tick={{ fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  allowDecimals={false}
                />

                <Tooltip
                  labelFormatter={formatDate}
                  contentStyle={chartTooltipStyle}
                />

                <Bar
                  dataKey="count"
                  name="Incidents"
                  fill="#818cf8"
                  radius={[5, 5, 0, 0]}
                  maxBarSize={45}
                />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <EmptyChart />
          )}
        </ChartCard>
      </div>

      {/* Log Levels and Environments */}
      <div className="grid grid-cols-1 gap-5 2xl:grid-cols-2">
        <ChartCard
          title="Log Level Distribution"
          subtitle="Breakdown of received log severity"
        >
          {levelData.length > 0 ? (
            <div className="grid grid-cols-1 items-center gap-4 md:grid-cols-2">
              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie
                    data={levelData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={65}
                    outerRadius={95}
                    paddingAngle={3}
                  >
                    {levelData.map((entry, index) => (
                      <Cell
                        key={entry.name}
                        fill={COLORS[index % COLORS.length]}
                      />
                    ))}
                  </Pie>

                  <Tooltip contentStyle={chartTooltipStyle} />
                </PieChart>
              </ResponsiveContainer>

              <div className="space-y-4">
                {levelData.map((item, index) => (
                  <div
                    key={item.name}
                    className="flex items-center justify-between text-sm"
                  >
                    <div className="flex items-center gap-2 text-secondary">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{
                          backgroundColor: COLORS[index % COLORS.length],
                        }}
                      />
                      {item.name}
                    </div>

                    <span className="font-medium text-primary">
                      {formatNumber(item.value)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <EmptyChart />
          )}
        </ChartCard>

        <ChartCard
          title="Environment Breakdown"
          subtitle="Log distribution across environments"
        >
          {environmentBreakdown.length > 0 ? (
            <div className="space-y-6 pt-2">
              {environmentBreakdown.map((item) => {
                const percentage =
                  overview.totalLogs > 0
                    ? (item.count / overview.totalLogs) * 100
                    : 0;

                const label =
                  item.environment === "legacy"
                    ? "Legacy"
                    : item.environment;

                return (
                  <div key={item.environment}>
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-sm capitalize text-primary">
                        {label}
                      </span>

                      <span className="text-sm text-secondary">
                        {formatNumber(item.count)}{" "}
                        <span className="text-muted">
                          ({percentage.toFixed(1)}%)
                        </span>
                      </span>
                    </div>

                    <div className="h-2 overflow-hidden rounded-full bg-surface-hover">
                      <div
                        className="h-full rounded-full bg-accent transition-all duration-500"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <EmptyChart />
          )}
        </ChartCard>
      </div>

      {/* Top Failing Services */}
      <ChartCard
        title="Top Failing Services"
        subtitle="Services generating the highest number of error logs"
      >
        {topFailingServices.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[500px] text-left text-sm">
              <thead>
                <tr className="border-b border-border text-xs uppercase text-muted">
                  <th className="pb-4 font-medium">Service</th>
                  <th className="pb-4 font-medium">Error Logs</th>
                  <th className="pb-4 font-medium">Ranking</th>
                </tr>
              </thead>

              <tbody>
                {topFailingServices.map((service, index) => (
                  <tr
                    key={service.serviceId}
                    className="border-b border-border/60 last:border-0 transition hover:bg-surface-hover"
                  >
                    <td className="py-4">
                      <div className="flex items-center gap-3">
                        <div className="rounded-lg bg-accent/10 p-2 text-accent">
                          <Server size={17} />
                        </div>

                        <span className="font-medium text-primary">
                          {service.serviceName || "Unknown Service"}
                        </span>
                      </div>
                    </td>

                    <td className="py-4 font-medium text-red-400">
                      {formatNumber(service.errorCount)}
                    </td>

                    <td className="py-4">
                      <span className="rounded-md border border-border px-2.5 py-1 text-xs text-secondary">
                        #{index + 1}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyChart />
        )}
      </ChartCard>

      {/* Footer */}
      <div className="flex flex-wrap items-center gap-2 border-t border-border pt-4 text-xs text-muted">
        <Clock size={14} />
        Analytics are based on ingested logs and incidents for the selected period.
      </div>

    </div>
  );
}

export default function Analytics() {
  return (
    <DashboardLayout>
      <div className="min-h-full bg-canvas p-4 text-primary sm:p-6">
        <AnalyticsContent />
      </div>
    </DashboardLayout>
  );
}
