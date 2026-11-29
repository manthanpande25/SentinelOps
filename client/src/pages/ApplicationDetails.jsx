import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Box,
  Check,
  ChevronDown,
  Code2,
  Copy,
  Globe,
  KeyRound,
  Layers3,
  Loader2,
  Plus,
  RefreshCw,
  Server,
  Settings,
  ShieldCheck,
  Trash2,
  Terminal,
  X,
  Activity,
AlertTriangle,
FileText,
Clock,
} from "lucide-react";

import DashboardLayout from "../layouts/DashboardLayout";
import api from "../services/api";

const integrationTypes = [
  {
    value: "NODE_SDK",
    label: "Node.js",
    description: "Node.js backend applications",
  },
  {
    value: "BROWSER_SDK",
    label: "JavaScript / React",
    description: "Browser applications and React websites",
  },
  {
    value: "OPENTELEMETRY",
    label: "OpenTelemetry",
    description: "OpenTelemetry-compatible services",
  },
  {
    value: "HTTP_API",
    label: "HTTP API",
    description: "Custom HTTP integrations",
  },
];

const environments = ["development", "staging", "production"];

const getErrorMessage = (error, fallback) =>
  error.response?.data?.message || error.message || fallback;

const ApplicationDetails = () => {
  const { id } = useParams();

  const [application, setApplication] = useState(null);
  const [services, setServices] = useState([]);

  const [selectedServiceId, setSelectedServiceId] = useState("");

  const [integrationsByService, setIntegrationsByService] = useState({});

const integrations = integrationsByService[selectedServiceId] || [];

  const [loading, setLoading] = useState(true);
  const [loadingIntegrations, setLoadingIntegrations] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  // Application workspace data
const [selectedEnvironment, setSelectedEnvironment] = useState("all");
const [selectedRange, setSelectedRange] = useState("7d");

const [analytics, setAnalytics] = useState(null);
const [recentLogs, setRecentLogs] = useState([]);
const [incidents, setIncidents] = useState([]);

const [workspaceDataLoading, setWorkspaceDataLoading] = useState(false);

  const [activeTab, setActiveTab] = useState("services");

  const [showServiceForm, setShowServiceForm] = useState(false);
  const [showIntegrationForm, setShowIntegrationForm] = useState(false);
  const [credential, setCredential] = useState(null);
  const [selectedSetupIntegrationId, setSelectedSetupIntegrationId] =
    useState("");

  const [serviceForm, setServiceForm] = useState({
    name: "",
    technology: "Node.js",
    description: "",
  });

  const [integrationForm, setIntegrationForm] = useState({
    name: "",
    type: "NODE_SDK",
    environment: "development",
    allowedOrigins: "",
  });

  const selectedService = useMemo(
    () => services.find((service) => service._id === selectedServiceId),
    [services, selectedServiceId],
  );

  const selectedIntegrationType = integrationTypes.find(
    (item) => item.value === integrationForm.type,
  );

  const fetchApplication = async () => {
    const response = await api.get(`/applications/${id}`);
    setApplication(response.data.application);
  };

  const fetchServices = async () => {
    const response = await api.get(`/services/${id}`);
    const serviceList = response.data.services || [];

    setServices(serviceList);

    setSelectedServiceId((current) => {
      if (current && serviceList.some((service) => service._id === current)) {
        return current;
      }

      return serviceList[0]?._id || "";
    });
  };

const fetchIntegrations = async (serviceId) => {
  if (!serviceId) return;

  try {
    setLoadingIntegrations(
      !Object.prototype.hasOwnProperty.call(
        integrationsByService,
        serviceId,
      ),
    );

    const response = await api.get(`/integrations/${id}/${serviceId}`);

    setIntegrationsByService((current) => ({
      ...current,
      [serviceId]: response.data.integrations || [],
    }));
  } catch (err) {
    setError(getErrorMessage(err, "Failed to load connections."));
  } finally {
    setLoadingIntegrations(false);
  }
};



const fetchApplicationData = async () => {
  try {
    setWorkspaceDataLoading(true);

    const params = {
      applicationId: id,
      ...(selectedEnvironment !== "all"
        ? { environment: selectedEnvironment }
        : {}),
    };

    const results = await Promise.allSettled([
      api.get("/analytics", {
        params: {
          ...params,
          range: selectedRange,
        },
      }),

      api.get("/logs", {
        params: {
          ...params,
          limit: 6,
          page: 1,
        },
      }),

      api.get("/incidents", {
        params,
      }),
    ]);

    const [analyticsResult, logsResult, incidentsResult] = results;

    if (analyticsResult.status === "fulfilled") {
      setAnalytics(analyticsResult.value.data);
    } else {
      console.error(
        "Application analytics error:",
        analyticsResult.reason
      );
    }

    if (logsResult.status === "fulfilled") {
      setRecentLogs(logsResult.value.data.logs || []);
    } else {
      console.error(
        "Application logs error:",
        logsResult.reason
      );
    }

    if (incidentsResult.status === "fulfilled") {
      setIncidents(
        incidentsResult.value.data.incidents || []
      );
    } else {
      console.error(
        "Application incidents error:",
        incidentsResult.reason
      );
    }
  } catch (err) {
    console.error("Application workspace error:", err);

    setError(
      getErrorMessage(
        err,
        "Failed to load application monitoring data."
      )
    );
  } finally {
    setWorkspaceDataLoading(false);
  }
};


  const loadWorkspace = async () => {
    try {
      setLoading(true);
      setError("");

      await Promise.all([fetchApplication(), fetchServices()]);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to load application."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadWorkspace();
  }, [id]);


  useEffect(() => {
  fetchApplicationData();
}, [id, selectedEnvironment, selectedRange]);

  useEffect(() => {
    fetchIntegrations(selectedServiceId);
  }, [id, selectedServiceId]);

  const handleCreateService = async (event) => {
    event.preventDefault();

    if (!serviceForm.name.trim() || !serviceForm.technology.trim()) {
      setError("Service name and technology are required.");
      return;
    }

    try {
      setSaving(true);
      setError("");

      const response = await api.post(`/services/${id}`, {
        name: serviceForm.name.trim(),
        technology: serviceForm.technology.trim(),
        description: serviceForm.description.trim(),
      });

      const newService = response.data.service;

      setServices((current) => [newService, ...current]);
      setSelectedServiceId(newService._id);

      setServiceForm({
        name: "",
        technology: "Node.js",
        description: "",
      });

      setShowServiceForm(false);
      setNotice("Service created successfully.");
    } catch (err) {
      setError(getErrorMessage(err, "Failed to create service."));
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteService = async (service) => {
    const confirmed = window.confirm(
      `Delete service "${service.name}"? This may also affect its integrations and associated data.`,
    );

    if (!confirmed) return;

    try {
      setSaving(true);
      setError("");

      await api.delete(`/services/${id}/${service._id}`);

      const remaining = services.filter((item) => item._id !== service._id);

      setServices(remaining);
      setSelectedServiceId(remaining[0]?._id || "");

      setNotice("Service deleted successfully.");
    } catch (err) {
      setError(getErrorMessage(err, "Failed to delete service."));
    } finally {
      setSaving(false);
    }
  };

  const handleCreateIntegration = async (event) => {
    event.preventDefault();

    if (!selectedServiceId) {
      setError("Select a service first.");
      return;
    }

    const allowedOrigins =
      integrationForm.type === "BROWSER_SDK"
        ? integrationForm.allowedOrigins
            .split("\n")
            .map((origin) => origin.trim())
            .filter(Boolean)
        : [];

    if (integrationForm.type === "BROWSER_SDK" && allowedOrigins.length === 0) {
      setError("Add at least one allowed browser origin.");
      return;
    }

    try {
      setSaving(true);
      setError("");

      const response = await api.post(
        `/integrations/${id}/${selectedServiceId}`,
        {
          name: integrationForm.name.trim(),
          type: integrationForm.type,
          environment: integrationForm.environment,
          allowedOrigins,
        },
      );

      console.log("Integration response fields:", {
        keys: Object.keys(response.data),
        credentialPresent: Boolean(response.data.credential),
        integrationKeys: Object.keys(response.data.integration || {}),
      });

      const createdIntegration = response.data.integration;
      setSelectedSetupIntegrationId(createdIntegration._id);

      setIntegrationsByService((current) => ({
  ...current,
  [selectedServiceId]: [
    createdIntegration,
    ...(current[selectedServiceId] || []),
  ],
}));

      if (response.data.credential || createdIntegration.publicKey) {
        setCredential({
          integration: createdIntegration,
          value: response.data.credential || createdIntegration.publicKey,
          isPublic: createdIntegration.type === "BROWSER_SDK",
        });
      }

      setIntegrationForm({
        name: "",
        type: "NODE_SDK",
        environment: "development",
        allowedOrigins: "",
      });

      setShowIntegrationForm(false);
      setNotice("Integration created successfully.");
    } catch (err) {
      setError(getErrorMessage(err, "Failed to create integration."));
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteIntegration = async (integration) => {
    const confirmed = window.confirm(
      `Delete integration "${integration.name}"?`,
    );

    if (!confirmed) return;

    try {
      setSaving(true);
      setError("");

      await api.delete(
        `/integrations/${id}/${selectedServiceId}/${integration._id}`,
      );

     setIntegrationsByService((current) => ({
  ...current,
  [selectedServiceId]: (current[selectedServiceId] || []).filter(
    (item) => item._id !== integration._id,
  ),
}));
      setNotice("Integration deleted successfully.");
    } catch (err) {
      setError(getErrorMessage(err, "Failed to delete integration."));
    } finally {
      setSaving(false);
    }
  };

  const copyText = async (value) => {
    try {
      await navigator.clipboard.writeText(value);
      setNotice("Copied to clipboard.");
    } catch {
      setError("Unable to access clipboard. Copy the text manually.");
    }
  };

  const getIntegrationSetup = (integration) => {
    const currentCredential =
      credential?.integration?._id === integration._id
        ? credential.value
        : null;

    const installCommand =
      integration.type === "NODE_SDK"
        ? "npm install sentinelops"
        : integration.type === "BROWSER_SDK"
          ? "Browser SDK installation instructions will be provided with the JavaScript SDK."
          : integration.type === "OPENTELEMETRY"
            ? "OpenTelemetry exporter configuration required."
            : "Use the SentinelOps HTTP ingestion API.";

    const envVariable = currentCredential
      ? `SENTINELOPS_API_KEY=${currentCredential}`
      : "SENTINELOPS_API_KEY=YOUR_INTEGRATION_KEY";

    const code =
      integration.type === "NODE_SDK"
        ? `import SentinelOps from "sentinelops";

SentinelOps.init({
  apiKey: process.env.SENTINELOPS_API_KEY,
});

SentinelOps.logger.info("Application started");`
        : integration.type === "BROWSER_SDK"
          ? "// JavaScript browser SDK integration coming soon."
          : integration.type === "OPENTELEMETRY"
            ? "// Configure your OpenTelemetry exporter."
            : "// POST /api/v1/logs/ingest";

    const completeSetup = [
      installCommand,
      "",
      "# Add this to your .env file",
      envVariable,
      "",
      code,
    ].join("\n");

    return {
      installCommand,
      envVariable,
      code,
      completeSetup,
      hasCredential: Boolean(currentCredential),
    };
  };

  const getInstallInstructions = (integration) => {
    switch (integration.type) {
      case "NODE_SDK":
        return [
          "npm install sentinelops",
          "",
          'import SentinelOps from "sentinelops";',
          "",
          "SentinelOps.init({",
          "  apiKey: process.env.SENTINELOPS_API_KEY,",
          "});",
          "",
          'SentinelOps.logger.info("Application started");',
        ].join("\n");

      case "BROWSER_SDK":
        return [
          "// Browser SDK integration",
          "// Use the public key for browser integrations.",
          `const publicKey = "${integration.publicKey || "YOUR_PUBLIC_KEY"}";`,
          "",
          "// Browser SDK implementation is the next SDK milestone.",
        ].join("\n");

      case "OPENTELEMETRY":
        return [
          "// OpenTelemetry integration",
          "// Configure your OpenTelemetry exporter",
          "// to send telemetry to your SentinelOps endpoint.",
          "// Full exporter instructions will be added later.",
        ].join("\n");

      case "HTTP_API":
        return [
          "POST /api/v1/logs/ingest",
          "",
          "Headers:",
          "Content-Type: application/json",
          "x-api-key: YOUR_INTEGRATION_KEY",
        ].join("\n");

      default:
        return "Integration instructions are not available.";
    }
  };

  const tabs = [
  { id: "overview", label: "Overview", icon: Box },
  { id: "services", label: "Services", icon: Layers3 },
  { id: "logs", label: "Logs", icon: FileText },
  { id: "incidents", label: "Incidents", icon: AlertTriangle },
  { id: "setup", label: "SDK Setup", icon: Code2 },
];

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex min-h-[60vh] items-center justify-center bg-[#080D18] text-slate-400">
          <Loader2 className="mr-3 animate-spin" size={20} />
          Loading application workspace...
        </div>
      </DashboardLayout>
    );
  }

  if (error && !application) {
    return (
      <DashboardLayout>
        <div className="p-8 text-red-400">{error}</div>
      </DashboardLayout>
    );
  }

  if (!application) return null;

  return (
    <DashboardLayout>
      <div className="min-h-screen space-y-6 bg-[#080D18] p-5 text-white md:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Link
            to="/applications"
            className="inline-flex items-center gap-2 text-sm text-slate-400 transition hover:text-white"
          >
            <ArrowLeft size={16} />
            Applications
          </Link>

          <button
            onClick={loadWorkspace}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-sm text-slate-300 hover:bg-slate-800"
          >
            <RefreshCw size={15} />
            Refresh
          </button>
        </div>

        <section className="flex flex-col justify-between gap-5 rounded-2xl border border-slate-800 bg-[#101827] p-6 sm:flex-row sm:items-center">
          <div className="flex items-center gap-4">
            <div className="rounded-xl border border-blue-500/20 bg-blue-500/10 p-4">
              <Box size={28} className="text-blue-400" />
            </div>

            <div>
              <h1 className="text-2xl font-semibold tracking-tight">
                {application.name}
              </h1>

              <p className="mt-1 text-sm text-slate-400">
                Application workspace
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <span
              className={`rounded-full px-3 py-1.5 text-xs font-medium ${
                application.isActive
                  ? "bg-emerald-500/10 text-emerald-400"
                  : "bg-slate-700 text-slate-400"
              }`}
            >
              {application.isActive ? "Active" : "Inactive"}
            </span>

            <span className="rounded-full border border-slate-700 px-3 py-1.5 text-xs capitalize text-slate-400">
              {application.environment || "Environment not set"}
            </span>
          </div>
        </section>

        {error && (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-300">
            {error}
            <button onClick={() => setError("")}>
              <X size={16} />
            </button>
          </div>
        )}

        {notice && (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-500/20 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">
            <span className="flex items-center gap-2">
              <Check size={16} />
              {notice}
            </span>
            <button onClick={() => setNotice("")}>
              <X size={16} />
            </button>
          </div>
        )}

        <div className="flex gap-2 overflow-x-auto border-b border-slate-800">
          {tabs.map((tab) => {
            const Icon = tab.icon;

            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex shrink-0 items-center gap-2 border-b-2 px-4 py-3 text-sm font-medium transition ${
                  activeTab === tab.id
                    ? "border-blue-500 text-blue-400"
                    : "border-transparent text-slate-400 hover:text-white"
                }`}
              >
                <Icon size={16} />
                {tab.label}
              </button>
            );
          })}
        </div>




{activeTab === "overview" && (
  <section className="space-y-6">
    {/* Filters */}
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2 className="text-lg font-semibold">Application Overview</h2>
        <p className="mt-1 text-sm text-slate-400">
          Monitoring summary for {application.name}
        </p>
      </div>

      <div className="flex flex-wrap gap-3">
        <select
          value={selectedEnvironment}
          onChange={(event) => setSelectedEnvironment(event.target.value)}
          className="rounded-lg border border-slate-700 bg-[#101827] px-3 py-2 text-sm text-slate-300"
        >
          <option value="all">All environments</option>
          {environments.map((environment) => (
            <option key={environment} value={environment}>
              {environment}
            </option>
          ))}
        </select>

        <select
          value={selectedRange}
          onChange={(event) => setSelectedRange(event.target.value)}
          className="rounded-lg border border-slate-700 bg-[#101827] px-3 py-2 text-sm text-slate-300"
        >
          <option value="24h">Last 24 hours</option>
          <option value="7d">Last 7 days</option>
          <option value="30d">Last 30 days</option>
        </select>

        <button
          onClick={fetchApplicationData}
          disabled={workspaceDataLoading}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-sm text-slate-300 hover:bg-slate-800"
        >
          <RefreshCw
            size={15}
            className={workspaceDataLoading ? "animate-spin" : ""}
          />
          Refresh
        </button>
      </div>
    </div>

    {/* Metrics */}
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {[
        {
          label: "Total Logs",
          value: analytics?.overview?.totalLogs ?? 0,
          icon: FileText,
          color: "text-blue-400",
        },
        {
          label: "Total Errors",
          value: analytics?.overview?.totalErrors ?? 0,
          icon: AlertTriangle,
          color: "text-red-400",
        },
        {
          label: "Error Rate",
          value: `${analytics?.overview?.errorRate ?? 0}%`,
          icon: Activity,
          color: "text-amber-400",
        },
        {
          label: "Total Incidents",
          value: analytics?.overview?.totalIncidents ?? incidents.length,
          icon: ShieldCheck,
          color: "text-purple-400",
        },
      ].map((metric) => {
        const Icon = metric.icon;

        return (
          <div
            key={metric.label}
            className="rounded-xl border border-slate-800 bg-[#101827] p-5"
          >
            <div className="flex items-center justify-between">
              <p className="text-sm text-slate-400">{metric.label}</p>
              <Icon size={19} className={metric.color} />
            </div>

            <p className="mt-4 text-3xl font-semibold">
              {metric.value}
            </p>
          </div>
        );
      })}
    </div>

    {/* Recent Activity */}
    <div className="grid gap-5 xl:grid-cols-2">
      <div className="overflow-hidden rounded-xl border border-slate-800 bg-[#101827]">
        <div className="flex items-center justify-between border-b border-slate-800 p-5">
          <h3 className="font-semibold">Recent Logs</h3>
          <button
            onClick={() => setActiveTab("logs")}
            className="text-sm text-blue-400 hover:text-blue-300"
          >
            View all
          </button>
        </div>

        {recentLogs.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-400">
            No logs received yet.
          </p>
        ) : (
          <div className="divide-y divide-slate-800">
            {recentLogs.slice(0, 5).map((log) => (
              <div key={log._id} className="space-y-2 p-4">
                <div className="flex items-center justify-between gap-3">
                  <span className={`text-xs font-semibold ${
                    ["ERROR", "FATAL"].includes(log.level)
                      ? "text-red-400"
                      : log.level === "WARN"
                        ? "text-amber-400"
                        : "text-blue-400"
                  }`}>
                    {log.level || "INFO"}
                  </span>

                  <span className="text-xs text-slate-500">
                    {log.timestamp
                      ? new Date(log.timestamp).toLocaleString()
                      : "Time unavailable"}
                  </span>
                </div>

                <p className="break-words text-sm text-slate-300">
                  {log.message || "No message"}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-800 bg-[#101827]">
        <div className="flex items-center justify-between border-b border-slate-800 p-5">
          <h3 className="font-semibold">Recent Incidents</h3>
          <button
            onClick={() => setActiveTab("incidents")}
            className="text-sm text-blue-400 hover:text-blue-300"
          >
            View all
          </button>
        </div>

        {incidents.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-400">
            No incidents detected.
          </p>
        ) : (
          <div className="divide-y divide-slate-800">
            {incidents.slice(0, 5).map((incident) => (
              <div key={incident._id} className="space-y-2 p-4">
                <div className="flex items-center justify-between gap-3">
                  <p className="truncate text-sm font-medium">
                    {incident.title || "Untitled incident"}
                  </p>
                  <span className="shrink-0 text-xs text-amber-400">
                    {incident.severity || "UNKNOWN"}
                  </span>
                </div>

                <p className="text-xs capitalize text-slate-500">
                  {incident.status || "open"} · {incident.environment || "unknown"}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>

    {/* Application Information */}
    <div className="rounded-xl border border-slate-800 bg-[#101827] p-5">
      <h3 className="font-semibold">Application Information</h3>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div>
          <p className="text-xs text-slate-500">Application Name</p>
          <p className="mt-1 text-sm">{application.name}</p>
        </div>

        <div>
          <p className="text-xs text-slate-500">Status</p>
          <p className="mt-1 text-sm">
            {application.isActive ? "Active" : "Inactive"}
          </p>
        </div>

        <div>
          <p className="text-xs text-slate-500">Services</p>
          <p className="mt-1 text-sm">{services.length}</p>
        </div>

        <div>
          <p className="text-xs text-slate-500">Integrations</p>
          <p className="mt-1 text-sm">
            {Object.values(integrationsByService).flat().length}
          </p>
        </div>
      </div>
    </div>
  </section>
)}


{activeTab === "logs" && (
  <section className="space-y-5">
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h2 className="text-lg font-semibold">Application Logs</h2>
        <p className="mt-1 text-sm text-slate-400">
          Recent log events received from this application.
        </p>
      </div>

      <div className="flex flex-wrap gap-3">
        <select
          value={selectedEnvironment}
          onChange={(event) => setSelectedEnvironment(event.target.value)}
          className="rounded-lg border border-slate-700 bg-[#101827] px-3 py-2 text-sm text-slate-300"
        >
          <option value="all">All environments</option>
          {environments.map((environment) => (
            <option key={environment} value={environment}>
              {environment}
            </option>
          ))}
        </select>

        <button
          onClick={fetchApplicationData}
          disabled={workspaceDataLoading}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-sm text-slate-300 hover:bg-slate-800 disabled:opacity-50"
        >
          <RefreshCw
            size={15}
            className={workspaceDataLoading ? "animate-spin" : ""}
          />
          Refresh
        </button>
      </div>
    </div>

    <div className="overflow-hidden rounded-xl border border-slate-800 bg-[#101827]">
      {recentLogs.length === 0 ? (
        <div className="p-10 text-center">
          <FileText size={30} className="mx-auto text-slate-500" />
          <h3 className="mt-3 font-medium">No logs found</h3>
          <p className="mt-1 text-sm text-slate-400">
            Send logs from an integration or change the environment filter.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-slate-800">
          {recentLogs.map((log) => (
            <div key={log._id} className="space-y-3 p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-md px-2 py-1 text-xs font-medium ${
                      ["ERROR", "FATAL"].includes(log.level)
                        ? "bg-red-500/10 text-red-400"
                        : log.level === "WARN"
                          ? "bg-amber-500/10 text-amber-400"
                          : "bg-slate-700/60 text-slate-300"
                    }`}
                  >
                    {log.level || "INFO"}
                  </span>

                  <span className="rounded-md bg-slate-800 px-2 py-1 text-xs capitalize text-slate-400">
                    {log.environment || "unknown"}
                  </span>
                </div>

                <span className="text-xs text-slate-500">
                  {log.timestamp
                    ? new Date(log.timestamp).toLocaleString()
                    : "Time unavailable"}
                </span>
              </div>

              <p className="break-words text-sm leading-6 text-slate-200">
                {log.message || "No log message"}
              </p>

              {log.serviceId?.name && (
                <p className="text-xs text-slate-500">
                  Service: {log.serviceId.name}
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>

    <p className="text-xs text-slate-500">
      Showing the latest 6 logs returned by the application logs endpoint.
    </p>
  </section>
)}


{activeTab === "incidents" && (
  <section className="space-y-5">
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h2 className="text-lg font-semibold">Application Incidents</h2>
        <p className="mt-1 text-sm text-slate-400">
          Incidents detected from this application's error logs.
        </p>
      </div>

      <div className="flex flex-wrap gap-3">
        <select
          value={selectedEnvironment}
          onChange={(event) => setSelectedEnvironment(event.target.value)}
          className="rounded-lg border border-slate-700 bg-[#101827] px-3 py-2 text-sm text-slate-300"
        >
          <option value="all">All environments</option>
          {environments.map((environment) => (
            <option key={environment} value={environment}>
              {environment}
            </option>
          ))}
        </select>

        <button
          onClick={fetchApplicationData}
          disabled={workspaceDataLoading}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-sm text-slate-300 hover:bg-slate-800 disabled:opacity-50"
        >
          <RefreshCw
            size={15}
            className={workspaceDataLoading ? "animate-spin" : ""}
          />
          Refresh
        </button>
      </div>
    </div>

    {incidents.length === 0 ? (
      <div className="rounded-xl border border-dashed border-slate-700 bg-[#101827] p-12 text-center">
        <ShieldCheck size={32} className="mx-auto text-slate-500" />
        <h3 className="mt-3 font-semibold">No incidents found</h3>
        <p className="mt-1 text-sm text-slate-400">
          Incidents will appear here when errors are detected.
        </p>
      </div>
    ) : (
      <div className="space-y-3">
        {incidents.map((incident) => (
          <div
            key={incident._id}
            className="rounded-xl border border-slate-800 bg-[#101827] p-5"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <h3 className="break-words font-semibold">
                  {incident.title || "Untitled incident"}
                </h3>

                <p className="mt-2 text-xs text-slate-500">
                  {incident.occurrenceCount ?? 1} occurrence(s)
                  {" · "}
                  {incident.environment || "unknown"} environment
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <span
                  className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                    incident.severity === "CRITICAL"
                      ? "bg-red-500/10 text-red-400"
                      : incident.severity === "HIGH"
                        ? "bg-orange-500/10 text-orange-400"
                        : "bg-amber-500/10 text-amber-400"
                  }`}
                >
                  {incident.severity || "UNSPECIFIED"}
                </span>

                <span className="rounded-full bg-slate-700/60 px-2.5 py-1 text-xs capitalize text-slate-300">
                  {incident.status || "open"}
                </span>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-xs text-slate-500">
              <span>
                Last seen:{" "}
                {incident.lastSeen
                  ? new Date(incident.lastSeen).toLocaleString()
                  : "—"}
              </span>

              {incident.serviceId?.name && (
                <span>Service: {incident.serviceId.name}</span>
              )}
            </div>
          </div>
        ))}
      </div>
    )}
  </section>
)}
        {activeTab === "services" && (
          <section className="space-y-5">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <h2 className="text-lg font-semibold">
                  Services & Integrations
                </h2>
                <p className="mt-1 text-sm text-slate-400">
                  Manage the services running inside this application.
                </p>
              </div>

              <button
                onClick={() => setShowServiceForm(true)}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium transition hover:bg-blue-500"
              >
                <Plus size={17} />
                Add Service
              </button>
            </div>

            {services.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-700 bg-[#101827] px-6 py-16 text-center">
                <Layers3 size={34} className="mx-auto text-slate-500" />
                <h3 className="mt-4 font-semibold">No services yet</h3>
                <p className="mt-2 text-sm text-slate-400">
                  Create your first service to start configuring integrations.
                </p>
                <button
                  onClick={() => setShowServiceForm(true)}
                  className="mt-5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium hover:bg-blue-500"
                >
                  Create Service
                </button>
              </div>
            ) : (
              <div className="grid gap-5 lg:grid-cols-[280px_minmax(0,1fr)]">
                <div className="space-y-2">
                  {services.map((service) => (
                    <button
                      key={service._id}
                      onClick={() => setSelectedServiceId(service._id)}
                      className={`w-full rounded-xl border p-4 text-left transition ${
                        selectedServiceId === service._id
                          ? "border-blue-500/50 bg-blue-500/10"
                          : "border-slate-800 bg-[#101827] hover:border-slate-600"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate font-medium">
                          {service.name}
                        </span>
                        <span
                          className={`h-2 w-2 shrink-0 rounded-full ${
                            service.isActive ? "bg-emerald-400" : "bg-slate-500"
                          }`}
                        />
                      </div>
                      <p className="mt-2 text-xs text-slate-400">
                        {service.technology}
                      </p>
                    </button>
                  ))}
                </div>

                {selectedService && (
                  <div className="min-w-0 space-y-5">
                    <div className="flex flex-wrap items-start justify-between gap-4 rounded-xl border border-slate-800 bg-[#101827] p-5">
                      <div>
                        <h3 className="text-lg font-semibold">
                          {selectedService.name}
                        </h3>
                        <p className="mt-1 text-sm text-slate-400">
                          {selectedService.technology}
                        </p>
                        {selectedService.description && (
                          <p className="mt-3 text-sm text-slate-500">
                            {selectedService.description}
                          </p>
                        )}
                      </div>

                      <button
                        onClick={() => handleDeleteService(selectedService)}
                        disabled={saving}
                        className="inline-flex items-center gap-2 rounded-lg border border-red-500/20 px-3 py-2 text-xs text-red-400 hover:bg-red-500/10 disabled:opacity-50"
                      >
                        <Trash2 size={14} />
                        Delete Service
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h3 className="font-semibold">Integrations</h3>
                        <p className="mt-1 text-xs text-slate-400">
                          Connect monitoring SDKs and telemetry sources.
                        </p>
                      </div>

                      <button
                        onClick={() => setShowIntegrationForm(true)}
                        className="inline-flex items-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-sm text-slate-200 hover:bg-slate-800"
                      >
                        <Plus size={15} />
                        Add Integration
                      </button>
                    </div>

                    {loadingIntegrations ? (
                      <div className="flex items-center justify-center rounded-xl border border-slate-800 bg-[#101827] p-10 text-sm text-slate-400">
                        <Loader2 size={17} className="mr-2 animate-spin" />
                        Loading integrations...
                      </div>
                    ) : integrations.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-slate-700 bg-[#101827] p-10 text-center">
                        <Globe size={30} className="mx-auto text-slate-500" />
                        <p className="mt-3 font-medium">
                          No integrations connected
                        </p>
                        <p className="mt-1 text-sm text-slate-400">
                          Add an integration to start sending telemetry.
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {integrations.map((integration) => (
                          <div
                            key={integration._id}
                            className="rounded-xl border border-slate-800 bg-[#101827] p-5"
                          >
                            <div className="flex flex-wrap items-start justify-between gap-3">
                              <div>
                                <h4 className="font-medium">
                                  {integration.name}
                                </h4>
                                <p className="mt-1 text-xs text-slate-400">
                                  {integrationTypes.find(
                                    (item) => item.value === integration.type,
                                  )?.label || integration.type}
                                  {" · "}
                                  <span className="capitalize">
                                    {integration.environment}
                                  </span>
                                </p>
                              </div>

                              <div className="flex items-center gap-3">
                                <span
                                  className={`rounded-full px-2.5 py-1 text-xs ${
                                    integration.isActive
                                      ? "bg-emerald-500/10 text-emerald-400"
                                      : "bg-slate-700 text-slate-400"
                                  }`}
                                >
                                  {integration.isActive ? "Active" : "Inactive"}
                                </span>

                                <button
                                  onClick={() =>
                                    handleDeleteIntegration(integration)
                                  }
                                  disabled={saving}
                                  title="Delete integration"
                                  className="rounded-lg p-2 text-slate-500 hover:bg-red-500/10 hover:text-red-400"
                                >
                                  <Trash2 size={16} />
                                </button>
                              </div>
                            </div>

                            <div className="mt-4 flex flex-wrap gap-2">
                              {integration.allowedOrigins?.map((origin) => (
                                <span
                                  key={origin}
                                  className="rounded-md bg-slate-800 px-2 py-1 text-xs text-slate-300"
                                >
                                  {origin}
                                </span>
                              ))}
                            </div>

                            <button
                              onClick={() => {
                                setSelectedSetupIntegrationId(integration._id);
                                setActiveTab("setup");
                              }}
                              className="mt-4 inline-flex items-center gap-2 text-sm text-blue-400 hover:text-blue-300"
                            >
                              <Code2 size={15} />
                              View setup instructions
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </section>
        )}

        {activeTab === "setup" && (
          <section className="space-y-6">
            <div>
              <h2 className="text-lg font-semibold">SDK Setup</h2>
              <p className="mt-1 text-sm text-slate-400">
                Configure your integration and connect your application to
                SentinelOps.
              </p>
            </div>

            {integrations.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-700 bg-[#101827] p-12 text-center">
                <Terminal size={30} className="mx-auto text-slate-500" />
                <p className="mt-3 font-medium">No integrations configured</p>
                <p className="mt-1 text-sm text-slate-400">
                  Create an integration to get started.
                </p>
                <button
                  onClick={() => setActiveTab("services")}
                  className="mt-4 text-sm text-blue-400 hover:text-blue-300"
                >
                  Go to Services
                </button>
              </div>
            ) : (
              integrations.map((integration) => {
                const setup = getIntegrationSetup(integration);

                return (
                  <div
                    key={integration._id}
                    className="overflow-hidden rounded-xl border border-slate-800 bg-[#101827]"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 p-5">
                      <div>
                        <h3 className="font-semibold">{integration.name}</h3>
                        <p className="mt-1 text-xs text-slate-400">
                          {integration.type} · {integration.environment}
                        </p>
                      </div>

                      <span className="rounded-full bg-emerald-500/10 px-3 py-1 text-xs text-emerald-400">
                        {integration.isActive ? "Active" : "Inactive"}
                      </span>
                    </div>

                    <div className="space-y-5 p-5">
                      {/* Installation */}
                      <div>
                        <div className="mb-2 flex items-center justify-between">
                          <label className="text-sm font-medium text-slate-300">
                            01. Installation
                          </label>

                          <button
                            onClick={() => copyText(setup.installCommand)}
                            className="flex items-center gap-2 text-xs text-blue-400 hover:text-blue-300"
                          >
                            <Copy size={14} />
                            Copy
                          </button>
                        </div>

                        <pre className="overflow-x-auto rounded-lg border border-slate-800 bg-[#080D18] p-4 text-sm text-blue-200">
                          {setup.installCommand}
                        </pre>
                      </div>

                      {/* Environment variable */}
                      <div>
                        <div className="mb-2 flex items-center justify-between">
                          <label className="text-sm font-medium text-slate-300">
                            02. Environment configuration
                          </label>

                          <button
                            onClick={() => copyText(setup.envVariable)}
                            className="flex items-center gap-2 text-xs text-blue-400 hover:text-blue-300"
                          >
                            <Copy size={14} />
                            Copy
                          </button>
                        </div>

                        <pre className="overflow-x-auto rounded-lg border border-slate-800 bg-[#080D18] p-4 text-sm text-emerald-300">
                          {setup.envVariable}
                        </pre>

                        {!setup.hasCredential &&
                          integration.type === "NODE_SDK" && (
                            <p className="mt-2 text-xs text-amber-400">
                              The private credential is only available
                              immediately after integration creation. If you did
                              not save it, create a new integration credential.
                            </p>
                          )}
                      </div>

                      {/* Initialization */}
                      <div>
                        <div className="mb-2 flex items-center justify-between">
                          <label className="text-sm font-medium text-slate-300">
                            03. Initialize SentinelOps
                          </label>

                          <button
                            onClick={() => copyText(setup.code)}
                            className="flex items-center gap-2 text-xs text-blue-400 hover:text-blue-300"
                          >
                            <Copy size={14} />
                            Copy
                          </button>
                        </div>

                        <pre className="overflow-x-auto rounded-lg border border-slate-800 bg-[#080D18] p-4 text-sm leading-7 text-blue-200">
                          <code>{setup.code}</code>
                        </pre>
                      </div>

                      {/* Complete setup */}
                      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-5">
                        <div>
                          <p className="text-sm font-medium">
                            Complete installation
                          </p>
                          <p className="mt-1 text-xs text-slate-500">
                            Copy all setup instructions together.
                          </p>
                        </div>

                        <button
                          onClick={() => copyText(setup.completeSetup)}
                          className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium hover:bg-blue-500"
                        >
                          <Copy size={15} />
                          Copy complete setup
                        </button>
                      </div>
                      {/* Integration credential */}
                      {credential?.value &&
                        credential.integration?._id === integration._id &&
                        selectedSetupIntegrationId === integration._id && (
                          <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-5">
                            <div className="flex items-center gap-2 text-amber-300">
                              <KeyRound size={18} />
                              <h3 className="font-semibold">
                                New integration credential
                              </h3>
                            </div>

                            <p className="mt-2 text-sm text-slate-400">
                              Save this credential securely. It cannot be
                              retrieved after this creation session.
                            </p>

                            <div className="mt-4 flex flex-wrap items-center gap-2">
                              <code className="min-w-0 flex-1 break-all rounded-lg bg-[#080D18] p-3 text-xs text-amber-200">
                                {credential.value}
                              </code>

                              <button
                                onClick={() => copyText(credential.value)}
                                title="Copy credential"
                                className="rounded-lg border border-amber-500/30 p-3 text-amber-300 hover:bg-amber-500/10"
                              >
                                <Copy size={16} />
                              </button>
                            </div>
                          </div>
                        )}
                    </div>
                  </div>
                );
              })
            )}
          </section>
        )}
      </div>

      {showServiceForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <form
            onSubmit={handleCreateService}
            className="w-full max-w-lg space-y-5 rounded-2xl border border-slate-700 bg-[#101827] p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Create Service</h2>
              <button type="button" onClick={() => setShowServiceForm(false)}>
                <X size={20} className="text-slate-400" />
              </button>
            </div>

            <div>
              <label className="mb-2 block text-sm text-slate-300">
                Service name
              </label>
              <input
                required
                maxLength={100}
                value={serviceForm.name}
                onChange={(event) =>
                  setServiceForm({
                    ...serviceForm,
                    name: event.target.value,
                  })
                }
                placeholder="e.g. Authentication API"
                className="w-full rounded-lg border border-slate-700 bg-[#080D18] px-4 py-3 text-sm outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm text-slate-300">
                Technology
              </label>
              <select
                value={serviceForm.technology}
                onChange={(event) =>
                  setServiceForm({
                    ...serviceForm,
                    technology: event.target.value,
                  })
                }
                className="w-full rounded-lg border border-slate-700 bg-[#080D18] px-4 py-3 text-sm outline-none focus:border-blue-500"
              >
                {[
                  "Node.js",
                  "Express.js",
                  "React",
                  "JavaScript",
                  "Python",
                  "Django",
                  "Flask",
                  "Java",
                  "Spring Boot",
                  "Other",
                ].map((technology) => (
                  <option key={technology} value={technology}>
                    {technology}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm text-slate-300">
                Description (optional)
              </label>
              <textarea
                maxLength={500}
                rows={3}
                value={serviceForm.description}
                onChange={(event) =>
                  setServiceForm({
                    ...serviceForm,
                    description: event.target.value,
                  })
                }
                placeholder="What does this service do?"
                className="w-full resize-none rounded-lg border border-slate-700 bg-[#080D18] px-4 py-3 text-sm outline-none focus:border-blue-500"
              />
            </div>

            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowServiceForm(false)}
                className="rounded-lg border border-slate-700 px-4 py-2.5 text-sm text-slate-300 hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                disabled={saving}
                className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium hover:bg-blue-500 disabled:opacity-50"
              >
                {saving ? "Creating..." : "Create Service"}
              </button>
            </div>
          </form>
        </div>
      )}

      {showIntegrationForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/70 p-4">
          <form
            onSubmit={handleCreateIntegration}
            className="my-8 w-full max-w-lg space-y-5 rounded-2xl border border-slate-700 bg-[#101827] p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Create Integration</h2>
              <button
                type="button"
                onClick={() => setShowIntegrationForm(false)}
              >
                <X size={20} className="text-slate-400" />
              </button>
            </div>

            <div>
              <label className="mb-2 block text-sm text-slate-300">
                Integration name
              </label>
              <input
                required
                maxLength={100}
                value={integrationForm.name}
                onChange={(event) =>
                  setIntegrationForm({
                    ...integrationForm,
                    name: event.target.value,
                  })
                }
                placeholder="e.g. Production Node API"
                className="w-full rounded-lg border border-slate-700 bg-[#080D18] px-4 py-3 text-sm outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm text-slate-300">
                Integration type
              </label>
              <select
                value={integrationForm.type}
                onChange={(event) =>
                  setIntegrationForm({
                    ...integrationForm,
                    type: event.target.value,
                  })
                }
                className="w-full rounded-lg border border-slate-700 bg-[#080D18] px-4 py-3 text-sm outline-none focus:border-blue-500"
              >
                {integrationTypes.map((type) => (
                  <option key={type.value} value={type.value}>
                    {type.label}
                  </option>
                ))}
              </select>
              <p className="mt-2 text-xs text-slate-500">
                {selectedIntegrationType?.description}
              </p>
            </div>

            <div>
              <label className="mb-2 block text-sm text-slate-300">
                Environment
              </label>
              <select
                value={integrationForm.environment}
                onChange={(event) =>
                  setIntegrationForm({
                    ...integrationForm,
                    environment: event.target.value,
                  })
                }
                className="w-full rounded-lg border border-slate-700 bg-[#080D18] px-4 py-3 text-sm outline-none focus:border-blue-500"
              >
                {environments.map((environment) => (
                  <option key={environment} value={environment}>
                    {environment.charAt(0).toUpperCase() + environment.slice(1)}
                  </option>
                ))}
              </select>
            </div>

            {integrationForm.type === "BROWSER_SDK" && (
              <div>
                <label className="mb-2 block text-sm text-slate-300">
                  Allowed origins
                </label>
                <textarea
                  required
                  rows={3}
                  value={integrationForm.allowedOrigins}
                  onChange={(event) =>
                    setIntegrationForm({
                      ...integrationForm,
                      allowedOrigins: event.target.value,
                    })
                  }
                  placeholder={"https://example.com\nhttp://localhost:5173"}
                  className="w-full resize-none rounded-lg border border-slate-700 bg-[#080D18] px-4 py-3 text-sm outline-none focus:border-blue-500"
                />
                <p className="mt-2 text-xs text-slate-500">
                  Enter one origin per line. Do not include paths.
                </p>
              </div>
            )}

            <div className="rounded-lg border border-blue-500/20 bg-blue-500/5 p-3 text-xs leading-5 text-slate-400">
              Server-side integrations receive a private credential that is
              shown only once. Browser integrations receive a public key and
              require allowed origins.
            </div>

            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowIntegrationForm(false)}
                className="rounded-lg border border-slate-700 px-4 py-2.5 text-sm text-slate-300 hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                disabled={saving}
                className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium hover:bg-blue-500 disabled:opacity-50"
              >
                {saving ? "Creating..." : "Create Integration"}
              </button>
            </div>
          </form>
        </div>
      )}
    </DashboardLayout>
  );
};

export default ApplicationDetails;
