import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  RefreshCw,
  Search,
  ShieldAlert,
  Clock,
  Activity,
  CheckCircle2,
  X,
  Sparkles,
  ChevronRight,
  ChevronDown,
  ExternalLink,
  Loader2,
  Bot,
  History,
} from "lucide-react";

import DashboardLayout from "../layouts/DashboardLayout";
import api from "../services/api";

const severityStyles = {
  LOW: "bg-slate-500/10 text-slate-400 border-slate-500/20",
  MEDIUM: "bg-warning/10 text-warning border-warning/20",
  HIGH: "bg-orange-500/10 text-orange-400 border-orange-500/20",
  CRITICAL: "bg-danger/10 text-danger border-danger/20",
};

const statusStyles = {
  OPEN: "bg-danger/10 text-danger border-danger/20",
  INVESTIGATING: "bg-warning/10 text-warning border-warning/20",
  RESOLVED: "bg-success/10 text-success border-success/20",
  IGNORED: "bg-slate-500/10 text-slate-400 border-slate-500/20",
};

const environments = ["development", "staging", "production"];

function formatDate(date) {
  if (!date) return "—";

  return new Date(date).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getName(value, fallback) {
  return typeof value === "object" && value !== null
    ? value.name || fallback
    : fallback;
}

function StatCard({ label, value, icon: Icon, color }) {
  return (
    <div className="rounded-xl border border-border bg-surface p-4">
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium text-secondary">{label}</p>
        <Icon size={17} className={color} />
      </div>
      <p className="mt-3 text-2xl font-semibold tracking-tight">{value}</p>
    </div>
  );
}

function Incidents() {
  const [incidents, setIncidents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [severity, setSeverity] = useState("");
  const [status, setStatus] = useState("");
  const [environment, setEnvironment] = useState("");

  const [selectedIncident, setSelectedIncident] = useState(null);
  const [incidentDetails, setIncidentDetails] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);

  const [investigation, setInvestigation] = useState(null);
  const [investigationHistory, setInvestigationHistory] = useState([]);
  const [investigating, setInvestigating] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(false);

  const fetchIncidents = useCallback(
    async (manual = false) => {
      if (manual) setRefreshing(true);
      else setLoading(true);

      try {
        setError("");

        const response = await api.get("/incidents");

        setIncidents(response.data.incidents || []);
      } catch (err) {
        console.error("Incidents fetch error:", err);
        setError(err.response?.data?.message || "Unable to load incidents.");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [environment],
  );

  useEffect(() => {
    fetchIncidents();
  }, [fetchIncidents]);

  const openIncident = async (incident) => {
    setSelectedIncident(incident);
    setIncidentDetails(null);
    setInvestigation(null);
    setInvestigationHistory([]);
    setDetailsLoading(true);
    setHistoryLoading(true);

    try {
      const [detailResponse, historyResponse] = await Promise.all([
        api.get(`/incidents/${incident._id}`),
        api.get(`/incidents/${incident._id}/investigations`),
      ]);

      setIncidentDetails(detailResponse.data.incident);
      setInvestigationHistory(historyResponse.data.investigations || []);
    } catch (err) {
      console.error("Incident details error:", err);
      setIncidentDetails(incident);
    } finally {
      setDetailsLoading(false);
      setHistoryLoading(false);
    }
  };

  const updateStatus = async (incidentId, newStatus) => {
    try {
      const response = await api.patch(`/incidents/${incidentId}/status`, {
        status: newStatus,
      });

      const updatedIncident = response.data.incident;

      setIncidents((previous) =>
        previous.map((item) =>
          item._id === incidentId ? { ...item, ...updatedIncident } : item,
        ),
      );

      setSelectedIncident((previous) =>
        previous?._id === incidentId
          ? { ...previous, ...updatedIncident }
          : previous,
      );

      setIncidentDetails((previous) =>
        previous?._id === incidentId
          ? { ...previous, ...updatedIncident }
          : previous,
      );
    } catch (err) {
      alert(err.response?.data?.message || "Unable to update incident status.");
    }
  };

  const runInvestigation = async () => {
    if (!selectedIncident) return;

    setInvestigating(true);
    setInvestigation(null);

    try {
      const response = await api.post(
        `/incidents/${selectedIncident._id}/investigate`,
      );

      setInvestigation(response.data.investigation);

      const historyResponse = await api.get(
        `/incidents/${selectedIncident._id}/investigations`,
      );

      setInvestigationHistory(historyResponse.data.investigations || []);
    } catch (err) {
      alert(err.response?.data?.message || "AI investigation failed.");
    } finally {
      setInvestigating(false);
    }
  };

const filteredIncidents = useMemo(() => {
  return incidents.filter((incident) => {
    const matchesEnvironment =
      !environment || incident.environment === environment;

    const matchesSeverity =
      !severity || incident.severity === severity;

    const matchesStatus =
      !status || incident.status === status;

    const matchesSearch =
      !search ||
      [
        incident.title,
        incident.errorType,
        getName(incident.applicationId, ""),
        getName(incident.serviceId, ""),
      ]
        .join(" ")
        .toLowerCase()
        .includes(search.toLowerCase());

    return (
      matchesEnvironment &&
      matchesSeverity &&
      matchesStatus &&
      matchesSearch
    );
  });
}, [incidents, environment, severity, status, search]);

  const stats = useMemo(
    () => ({
      open: incidents.filter((item) => item.status === "OPEN").length,
      investigating: incidents.filter((item) => item.status === "INVESTIGATING")
        .length,
      resolved: incidents.filter((item) => item.status === "RESOLVED").length,
      critical: incidents.filter((item) => item.severity === "CRITICAL").length,
    }),
    [incidents],
  );

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <section>
          <div className="mb-3 flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-success" />
            <span className="text-[11px] font-semibold uppercase tracking-[1.5px] text-secondary">
              Observability
            </span>
          </div>

          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <h1 className="text-2xl font-semibold tracking-tight">
                Incidents
              </h1>
              <p className="mt-2 text-sm text-secondary">
                Detect, investigate and resolve application errors.
              </p>
            </div>

            <button
              onClick={() => fetchIncidents(true)}
              disabled={loading || refreshing}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-border bg-surface px-4 text-xs font-medium transition hover:bg-surface-hover disabled:opacity-50"
            >
              <RefreshCw
                size={14}
                className={refreshing ? "animate-spin" : ""}
              />
              Refresh
            </button>
          </div>
        </section>

        <section className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          <StatCard
            label="Open incidents"
            value={stats.open}
            icon={AlertTriangle}
            color="text-danger"
          />
          <StatCard
            label="Investigating"
            value={stats.investigating}
            icon={Activity}
            color="text-warning"
          />
          <StatCard
            label="Resolved"
            value={stats.resolved}
            icon={CheckCircle2}
            color="text-success"
          />
          <StatCard
            label="Critical incidents"
            value={stats.critical}
            icon={ShieldAlert}
            color="text-danger"
          />
        </section>

        <section className="rounded-xl border border-border bg-surface p-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <div className="relative flex-1">
              <Search
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-muted"
              />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search incidents..."
                className="h-10 w-full rounded-lg border border-border bg-canvas pl-10 pr-4 text-sm outline-none placeholder:text-muted focus:border-accent"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              <select
                value={environment}
                onChange={(e) => setEnvironment(e.target.value)}
                className="h-10 rounded-lg border border-border bg-canvas px-3 text-xs outline-none focus:border-accent"
              >
                <option value="">All environments</option>
                {environments.map((item) => (
                  <option key={item} value={item}>
                    {item.charAt(0).toUpperCase() + item.slice(1)}
                  </option>
                ))}
              </select>

              <select
                value={severity}
                onChange={(e) => setSeverity(e.target.value)}
                className="h-10 rounded-lg border border-border bg-canvas px-3 text-xs outline-none focus:border-accent"
              >
                <option value="">All severities</option>
                {["LOW", "MEDIUM", "HIGH", "CRITICAL"].map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>

              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="h-10 rounded-lg border border-border bg-canvas px-3 text-xs outline-none focus:border-accent"
              >
                <option value="">All statuses</option>
                {["OPEN", "INVESTIGATING", "RESOLVED", "IGNORED"].map(
                  (item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ),
                )}
              </select>
            </div>
          </div>

          <div className="mt-4 border-t border-border pt-3">
            <span className="text-[11px] text-muted">
              Showing {filteredIncidents.length} of {incidents.length} incidents
            </span>
          </div>
        </section>

        <section className="overflow-hidden rounded-xl border border-border bg-surface">
          <div className="flex items-center justify-between border-b border-border px-5 py-4">
            <div>
              <h2 className="text-sm font-semibold">Incident activity</h2>
              <p className="mt-1 text-xs text-muted">
                Errors detected across your applications
              </p>
            </div>
            <AlertTriangle size={18} className="text-accent" />
          </div>

          {error ? (
            <div className="p-10 text-center">
              <AlertTriangle className="mx-auto text-danger" size={24} />
              <p className="mt-3 text-sm">{error}</p>
              <button
                onClick={() => fetchIncidents(true)}
                className="mt-3 text-xs font-semibold text-accent hover:underline"
              >
                Try again
              </button>
            </div>
          ) : loading ? (
            <div className="space-y-3 p-5">
              {[1, 2, 3, 4].map((item) => (
                <div
                  key={item}
                  className="h-16 animate-pulse rounded-lg bg-surface-hover"
                />
              ))}
            </div>
          ) : filteredIncidents.length === 0 ? (
            <div className="px-5 py-16 text-center">
              <CheckCircle2 size={26} className="mx-auto text-success" />
              <p className="mt-3 text-sm font-medium">No incidents found</p>
              <p className="mt-1 text-xs text-muted">
                Try changing your filters or search.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1050px] text-left">
                <thead>
                  <tr className="border-b border-border bg-canvas/40">
                    {[
                      "Incident",
                      "Application / Service",
                      "Environment",
                      "Severity",
                      "Status",
                      "Occurrences",
                      "Last seen",
                      "Details",
                    ].map((heading) => (
                      <th
                        key={heading}
                        className="px-4 py-3 text-[10px] font-semibold uppercase tracking-wider text-muted"
                      >
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody className="divide-y divide-border">
                  {filteredIncidents.map((incident) => (
                    <tr
                      key={incident._id}
                      className="transition hover:bg-surface-hover/60"
                    >
                      <td className="max-w-[260px] px-4 py-4">
                        <p className="truncate text-xs font-semibold">
                          {incident.title || incident.errorType}
                        </p>
                        <p className="mt-1 text-[10px] text-muted">
                          {incident.errorType}
                        </p>
                      </td>

                      <td className="px-4 py-4">
                        <p className="text-xs font-medium">
                          {getName(
                            incident.applicationId,
                            "Unknown Application",
                          )}
                        </p>
                        <p className="mt-1 text-[10px] text-muted">
                          {getName(incident.serviceId, "Unknown Service")}
                        </p>
                      </td>

                      <td className="px-4 py-4">
                        <span className="rounded-md border border-border bg-canvas px-2 py-1 text-[10px] font-medium text-secondary">
                          {incident.environment || "Legacy"}
                        </span>
                      </td>

                      <td className="px-4 py-4">
                        <span
                          className={`rounded-md border px-2 py-1 text-[10px] font-semibold ${severityStyles[incident.severity] || ""}`}
                        >
                          {incident.severity}
                        </span>
                      </td>

                      <td className="px-4 py-4">
                        <span
                          className={`rounded-md border px-2 py-1 text-[10px] font-semibold ${statusStyles[incident.status] || ""}`}
                        >
                          {incident.status}
                        </span>
                      </td>

                      <td className="px-4 py-4 text-xs tabular-nums">
                        {incident.occurrenceCount}
                      </td>

                      <td className="whitespace-nowrap px-4 py-4 text-[11px] text-secondary">
                        {formatDate(incident.lastSeen)}
                      </td>

                      <td className="px-4 py-4">
                        <button
                          onClick={() => openIncident(incident)}
                          className="inline-flex items-center gap-1 rounded-md border border-border px-3 py-1.5 text-[10px] font-medium text-secondary transition hover:border-accent hover:text-accent"
                        >
                          View <ChevronRight size={12} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      {selectedIncident && (
        <div className="fixed inset-0 z-[100] flex justify-end bg-black/60">
          <div className="h-full w-full max-w-2xl overflow-y-auto border-l border-border bg-canvas shadow-2xl">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-border bg-canvas/95 px-5 py-4 backdrop-blur">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-accent">
                  Incident details
                </p>
                <h2 className="mt-1 text-sm font-semibold">
                  Investigation workspace
                </h2>
              </div>
              <button
                onClick={() => {
                  setSelectedIncident(null);
                  setIncidentDetails(null);
                }}
                className="rounded-lg p-2 text-secondary hover:bg-surface-hover"
              >
                <X size={18} />
              </button>
            </div>

            {detailsLoading ? (
              <div className="flex justify-center p-12">
                <Loader2 className="animate-spin text-accent" />
              </div>
            ) : (
              <div className="space-y-6 p-5">
                <div>
                  <div className="flex flex-wrap gap-2">
                    <span
                      className={`rounded-md border px-2 py-1 text-[10px] font-semibold ${severityStyles[incidentDetails?.severity || selectedIncident.severity]}`}
                    >
                      {incidentDetails?.severity || selectedIncident.severity}
                    </span>
                    <span
                      className={`rounded-md border px-2 py-1 text-[10px] font-semibold ${statusStyles[incidentDetails?.status || selectedIncident.status]}`}
                    >
                      {incidentDetails?.status || selectedIncident.status}
                    </span>
                  </div>

                  <h3 className="mt-4 text-lg font-semibold leading-snug">
                    {incidentDetails?.title || selectedIncident.title}
                  </h3>
                  <p className="mt-2 text-xs text-secondary">
                    {incidentDetails?.errorType || selectedIncident.errorType}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-lg border border-border bg-surface p-3">
                    <p className="text-[10px] text-muted">Application</p>
                    <p className="mt-2 text-xs font-medium">
                      {getName(
                        incidentDetails?.applicationId ||
                          selectedIncident.applicationId,
                        "Unknown Application",
                      )}
                    </p>
                  </div>
                  <div className="rounded-lg border border-border bg-surface p-3">
                    <p className="text-[10px] text-muted">Service</p>
                    <p className="mt-2 text-xs font-medium">
                      {getName(
                        incidentDetails?.serviceId ||
                          selectedIncident.serviceId,
                        "Unknown Service",
                      )}
                    </p>
                  </div>
                  <div className="rounded-lg border border-border bg-surface p-3">
                    <p className="text-[10px] text-muted">Environment</p>
                    <p className="mt-2 text-xs font-medium">
                      {incidentDetails?.environment ||
                        selectedIncident.environment ||
                        "Legacy"}
                    </p>
                  </div>
                  <div className="rounded-lg border border-border bg-surface p-3">
                    <p className="text-[10px] text-muted">Occurrences</p>
                    <p className="mt-2 text-xs font-medium">
                      {incidentDetails?.occurrenceCount ||
                        selectedIncident.occurrenceCount}
                    </p>
                  </div>
                </div>

                <div className="rounded-xl border border-border bg-surface p-4">
                  <h4 className="text-xs font-semibold">Timeline</h4>
                  <div className="mt-4 space-y-3">
                    <div className="flex items-start gap-3">
                      <Clock size={15} className="mt-0.5 text-muted" />
                      <div>
                        <p className="text-xs font-medium">First seen</p>
                        <p className="mt-1 text-[11px] text-muted">
                          {formatDate(
                            incidentDetails?.firstSeen ||
                              selectedIncident.firstSeen,
                          )}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <Activity size={15} className="mt-0.5 text-muted" />
                      <div>
                        <p className="text-xs font-medium">Last seen</p>
                        <p className="mt-1 text-[11px] text-muted">
                          {formatDate(
                            incidentDetails?.lastSeen ||
                              selectedIncident.lastSeen,
                          )}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="rounded-xl border border-border bg-surface p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <h4 className="text-xs font-semibold">Manage status</h4>
                      <p className="mt-1 text-[10px] text-muted">
                        Update the current incident state.
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2">
                    {["OPEN", "INVESTIGATING", "RESOLVED", "IGNORED"].map(
                      (item) => (
                        <button
                          key={item}
                          disabled={
                            (incidentDetails?.status ||
                              selectedIncident.status) === item
                          }
                          onClick={() =>
                            updateStatus(selectedIncident._id, item)
                          }
                          className="rounded-lg border border-border px-3 py-2 text-[10px] font-semibold transition hover:border-accent hover:text-accent disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          {item}
                        </button>
                      ),
                    )}
                  </div>
                </div>

                <div className="rounded-xl border border-accent/20 bg-accent/5 p-4">
                  <div className="flex items-center gap-2">
                    <Sparkles size={17} className="text-accent" />
                    <h4 className="text-xs font-semibold">AI Investigation</h4>
                  </div>
                  <p className="mt-2 text-[11px] text-secondary">
                    Analyze this incident and generate possible causes and
                    recommendations.
                  </p>

                  <button
                    onClick={runInvestigation}
                    disabled={investigating}
                    className="mt-4 inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-xs font-semibold text-white transition hover:opacity-90 disabled:opacity-50"
                  >
                    {investigating ? (
                      <Loader2 size={14} className="animate-spin" />
                    ) : (
                      <Bot size={14} />
                    )}
                    {investigating
                      ? "Investigating..."
                      : "Run AI investigation"}
                  </button>

                  {/* Latest AI Investigation Result */}
                  {investigation && (
                    <div className="mt-5 space-y-5">
                      {/* Summary */}
                      <div className="rounded-xl border border-slate-800 bg-[#111d2c] p-5">
                        <div className="mb-3 flex items-center justify-between">
                          <h3 className="text-sm font-semibold text-white">
                            Investigation Summary
                          </h3>

                          <span className="rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-400">
                            {investigation.status || "Completed"}
                          </span>
                        </div>

                        <p className="text-sm leading-7 text-slate-300">
                          {investigation.summary || "No summary available."}
                        </p>

                        <div className="mt-4 flex flex-wrap gap-4 border-t border-slate-800 pt-4 text-xs text-slate-400">
                          <span>
                            Model:{" "}
                            <span className="text-slate-200">
                              {investigation.model || "AI Model"}
                            </span>
                          </span>

                          <span>
                            Processing time:{" "}
                            <span className="text-slate-200">
                              {investigation.processingTime
                                ? `${(investigation.processingTime / 1000).toFixed(2)}s`
                                : "—"}
                            </span>
                          </span>
                        </div>
                      </div>

                      {/* Possible Causes */}
                      <div className="rounded-xl border border-slate-800 bg-[#111d2c] p-5">
                        <div className="mb-4">
                          <h3 className="text-sm font-semibold text-white">
                            Possible Root Causes
                          </h3>
                          <p className="mt-1 text-xs text-slate-500">
                            AI-generated hypotheses based on the available
                            incident data.
                          </p>
                        </div>

                        {investigation.possibleCauses?.length > 0 ? (
                          <div className="space-y-4">
                            {investigation.possibleCauses.map((item, index) => {
                              const confidence = Math.min(
                                100,
                                Math.max(0, Number(item.confidence) || 0),
                              );

                              return (
                                <div
                                  key={item._id || index}
                                  className="rounded-lg border border-slate-800 bg-[#0c1522] p-4"
                                >
                                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                                    <div className="flex gap-3">
                                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-blue-500/10 text-xs font-semibold text-blue-400">
                                        {index + 1}
                                      </span>

                                      <div>
                                        <h4 className="text-sm font-medium text-slate-200">
                                          {item.cause || "Unknown cause"}
                                        </h4>

                                        <p className="mt-2 text-sm leading-6 text-slate-400">
                                          {item.explanation ||
                                            "No explanation provided."}
                                        </p>
                                      </div>
                                    </div>

                                    <span className="shrink-0 rounded-md bg-blue-500/10 px-2.5 py-1 text-xs font-semibold text-blue-400">
                                      {confidence}% confidence
                                    </span>
                                  </div>

                                  <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-slate-800">
                                    <div
                                      className="h-full rounded-full bg-blue-500 transition-all"
                                      style={{ width: `${confidence}%` }}
                                    />
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        ) : (
                          <p className="text-sm text-slate-500">
                            No possible causes were returned.
                          </p>
                        )}
                      </div>

                      {/* Recommendations */}
                      <div className="rounded-xl border border-slate-800 bg-[#111d2c] p-5">
                        <div className="mb-4">
                          <h3 className="text-sm font-semibold text-white">
                            Recommended Actions
                          </h3>
                          <p className="mt-1 text-xs text-slate-500">
                            Suggested next steps to help investigate this
                            incident.
                          </p>
                        </div>

                        {investigation.recommendations?.length > 0 ? (
                          <div className="space-y-3">
                            {investigation.recommendations.map(
                              (recommendation, index) => (
                                <div
                                  key={index}
                                  className="flex items-start gap-3 rounded-lg bg-[#0c1522] p-3"
                                >
                                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-400">
                                    ✓
                                  </span>

                                  <p className="text-sm leading-6 text-slate-300">
                                    {typeof recommendation === "string"
                                      ? recommendation
                                      : recommendation.action ||
                                        recommendation.description ||
                                        JSON.stringify(recommendation)}
                                  </p>
                                </div>
                              ),
                            )}
                          </div>
                        ) : (
                          <p className="text-sm text-slate-500">
                            No recommendations were returned by the AI.
                          </p>
                        )}
                      </div>

                      {/* Disclaimer */}
                      <div className="flex gap-3 rounded-lg border border-amber-500/20 bg-amber-500/5 p-4">
                        <span className="text-amber-400">ⓘ</span>
                        <p className="text-xs leading-5 text-slate-400">
                          AI findings are suggestions based on available logs.
                          Verify the suspected causes before applying changes to
                          your application.
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                {/* Investigation History */}
                <div className="space-y-4">
                  <div className="flex items-center gap-2">
                    <History size={18} className="text-blue-400" />
                    <h3 className="text-sm font-semibold text-white">
                      Investigation History
                    </h3>
                    <span className="rounded-full bg-slate-800 px-2 py-0.5 text-xs text-slate-400">
                      {investigationHistory.length}
                    </span>
                  </div>

                  {investigationHistory.length === 0 ? (
                    <div className="rounded-xl border border-slate-800 bg-[#111d2c] p-6 text-center">
                      <p className="text-sm text-slate-400">
                        No previous investigations found.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {investigationHistory.map((item, index) => (
                        <details
                          key={item._id || index}
                          className="group overflow-hidden rounded-xl border border-slate-800 bg-[#111d2c]"
                        >
                          {/* History Header */}
                          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-4 hover:bg-slate-800/30">
                            <div className="flex items-center gap-3">
                              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-500/10 text-blue-400">
                                <History size={17} />
                              </div>

                              <div>
                                <p className="text-sm font-medium text-slate-200">
                                  Investigation #
                                  {investigationHistory.length - index}
                                </p>

                                <p className="mt-1 text-xs text-slate-500">
                                  {item.createdAt
                                    ? new Date(item.createdAt).toLocaleString(
                                        "en-IN",
                                        {
                                          day: "2-digit",
                                          month: "short",
                                          year: "numeric",
                                          hour: "2-digit",
                                          minute: "2-digit",
                                        },
                                      )
                                    : "Date unavailable"}
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center gap-3">
                              <span className="rounded-full bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-400">
                                {item.status || "Completed"}
                              </span>

                              <ChevronDown
                                size={17}
                                className="text-slate-400 transition-transform group-open:rotate-180"
                              />
                            </div>
                          </summary>

                          {/* History Details */}
                          <div className="space-y-5 border-t border-slate-800 p-4">
                            {/* Summary */}
                            <div>
                              <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                                Investigation Summary
                              </h4>

                              <p className="text-sm leading-6 text-slate-300">
                                {item.summary || "No summary available."}
                              </p>
                            </div>

                            {/* Possible Causes */}
                            <div>
                              <h4 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
                                Possible Causes
                              </h4>

                              {item.possibleCauses?.length > 0 ? (
                                <div className="space-y-3">
                                  {item.possibleCauses.map(
                                    (cause, causeIndex) => {
                                      const confidence = Math.min(
                                        100,
                                        Math.max(
                                          0,
                                          Number(cause.confidence) || 0,
                                        ),
                                      );

                                      return (
                                        <div
                                          key={cause._id || causeIndex}
                                          className="rounded-lg border border-slate-800 bg-[#0c1522] p-4"
                                        >
                                          <div className="flex flex-wrap items-start justify-between gap-2">
                                            <p className="text-sm font-medium text-slate-200">
                                              {causeIndex + 1}. {cause.cause}
                                            </p>

                                            <span className="text-xs font-semibold text-blue-400">
                                              {confidence}% confidence
                                            </span>
                                          </div>

                                          <p className="mt-2 text-sm leading-6 text-slate-400">
                                            {cause.explanation}
                                          </p>

                                          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-800">
                                            <div
                                              className="h-full rounded-full bg-blue-500"
                                              style={{
                                                width: `${confidence}%`,
                                              }}
                                            />
                                          </div>
                                        </div>
                                      );
                                    },
                                  )}
                                </div>
                              ) : (
                                <p className="text-sm text-slate-500">
                                  No possible causes available.
                                </p>
                              )}
                            </div>

                            {/* Recommendations */}
                            <div>
                              <h4 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
                                Recommended Actions
                              </h4>

                              {item.recommendations?.length > 0 ? (
                                <div className="space-y-2">
                                  {item.recommendations.map(
                                    (recommendation, i) => (
                                      <div
                                        key={i}
                                        className="flex items-start gap-3 rounded-lg bg-[#0c1522] p-3"
                                      >
                                        <CheckCircle2
                                          size={16}
                                          className="mt-0.5 shrink-0 text-emerald-400"
                                        />

                                        <p className="text-sm text-slate-300">
                                          {typeof recommendation === "string"
                                            ? recommendation
                                            : recommendation.action ||
                                              recommendation.description ||
                                              JSON.stringify(recommendation)}
                                        </p>
                                      </div>
                                    ),
                                  )}
                                </div>
                              ) : (
                                <p className="text-sm text-slate-500">
                                  No recommendations available.
                                </p>
                              )}
                            </div>

                            {/* Metadata */}
                            <div className="flex flex-wrap gap-4 border-t border-slate-800 pt-4 text-xs text-slate-500">
                              <span>Model: {item.model || "Unknown"}</span>

                              <span>
                                Processing:{" "}
                                {item.processingTime
                                  ? `${(item.processingTime / 1000).toFixed(2)}s`
                                  : "—"}
                              </span>
                            </div>
                          </div>
                        </details>
                      ))}
                    </div>
                  )}
                </div>

                <div className="rounded-xl border border-border bg-surface p-4">
                  <h4 className="text-xs font-semibold">Related logs</h4>
                  {detailsLoading ? (
                    <p className="mt-3 text-xs text-muted">Loading logs...</p>
                  ) : (incidentDetails?.relatedLogIds || []).length === 0 ? (
                    <p className="mt-3 text-xs text-muted">
                      No related logs available.
                    </p>
                  ) : (
                    <div className="mt-3 space-y-2">
                      {incidentDetails.relatedLogIds.map((log, index) => (
                        <div
                          key={log._id || index}
                          className="rounded-lg border border-border bg-canvas p-3"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[10px] font-semibold text-danger">
                              {log.level || "LOG"}
                            </span>
                            <span className="text-[10px] text-muted">
                              {formatDate(log.timestamp)}
                            </span>
                          </div>
                          <p className="mt-2 break-words text-xs text-secondary">
                            {log.message || "No message"}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}

export default Incidents;
