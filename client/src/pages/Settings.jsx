
import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  UserRound,
  ShieldCheck,
  Bell,
  Plug,
  Database,
  Info,
  Activity,
  LogOut,
  Save,
  Mail,
  User,
  KeyRound,
  Download,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Settings as SettingsIcon,
  SlidersHorizontal,
  Eye,
  EyeOff,
  ExternalLink
} from "lucide-react";

import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import DashboardLayout from "../layouts/DashboardLayout";

const sections = [
  { id: "account", label: "Account", icon: UserRound },
  { id: "security", label: "Security", icon: ShieldCheck },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "workspace", label: "Workspace", icon: SlidersHorizontal },
  { id: "developer", label: "API & Developer", icon: Plug },
  { id: "data", label: "Data Management", icon: Database },
  { id: "about", label: "About", icon: Info }
];

const defaultNotifications = {
  incidentAlerts: true,
  criticalAlerts: true,
  resolvedIncidents: false,
  productUpdates: false
};

const defaultWorkspace = {
  defaultEnvironment: "all",
  defaultDateRange: "7d",
  timezone: "Asia/Kolkata",
  defaultLogLevel: "ALL"
};

const inputClass =
  "w-full rounded-lg border border-border bg-canvas px-3 py-2.5 text-sm text-primary outline-none transition focus:border-accent";

const buttonClass =
  "inline-flex items-center justify-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-sm font-medium text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50";

function SectionCard({ title, description, children }) {
  return (
    <section className="rounded-xl border border-border bg-surface p-5 sm:p-6">
      <div className="mb-6">
        <h2 className="text-base font-semibold text-primary">{title}</h2>
        <p className="mt-1 text-sm text-secondary">{description}</p>
      </div>
      {children}
    </section>
  );
}

function Field({ label, children, hint }) {
  return (
    <div>
      <label className="mb-2 block text-sm font-medium text-secondary">
        {label}
      </label>
      {children}
      {hint && <p className="mt-1.5 text-xs text-muted">{hint}</p>}
    </div>
  );
}

function Notice({ type = "success", children }) {
  const styles =
    type === "error"
      ? "border-red-500/20 bg-red-500/5 text-red-400"
      : type === "info"
      ? "border-blue-500/20 bg-blue-500/5 text-blue-400"
      : "border-green-500/20 bg-green-500/5 text-green-400";

  const Icon = type === "error" ? AlertTriangle : CheckCircle2;

  return (
    <div className={`flex items-start gap-2 rounded-lg border p-3 text-sm ${styles}`}>
      <Icon size={17} className="mt-0.5 shrink-0" />
      <span>{children}</span>
    </div>
  );
}

function PreferenceRow({ title, description, checked, onChange }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-border py-4 last:border-0 last:pb-0">
      <div>
        <p className="text-sm font-medium text-primary">{title}</p>
        <p className="mt-1 text-xs text-secondary">{description}</p>
      </div>

      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative h-6 w-11 shrink-0 rounded-full transition ${
          checked ? "bg-accent" : "bg-surface-hover"
        }`}
      >
        <span
          className={`absolute top-1 h-4 w-4 rounded-full bg-white transition-all ${
            checked ? "left-6" : "left-1"
          }`}
        />
      </button>
    </div>
  );
}

function SettingsContent() {
  const navigate = useNavigate();
  const { user, updateUser, logout } = useAuth();

  const [activeSection, setActiveSection] = useState("account");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);

  const [profile, setProfile] = useState({
    name: user?.name || "",
    email: user?.email || ""
  });

  const [notifications, setNotifications] = useState(defaultNotifications);
  const [workspace, setWorkspace] = useState(defaultWorkspace);

  const [passwords, setPasswords] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: ""
  });

  const [showPasswords, setShowPasswords] = useState(false);

  const [exporting, setExporting] = useState(false);

  const loadSettings = useCallback(async () => {
    try {
      setLoading(true);
      setMessage(null);

      const response = await api.get("/settings");
      const data = response.data;

      setProfile({
        name: data.user?.name || user?.name || "",
        email: data.user?.email || user?.email || ""
      });

      setNotifications({
        ...defaultNotifications,
        ...(data.notifications || {})
      });

      setWorkspace({
        ...defaultWorkspace,
        ...(data.workspace || {})
      });
    } catch (error) {
      console.error("Settings loading error:", error);

      setMessage({
        type: "error",
        text: error.response?.data?.message || "Unable to load settings."
      });
    } finally {
      setLoading(false);
    }
  }, [user?.name, user?.email]);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  const handleProfileSave = async (event) => {
    event.preventDefault();

    try {
      setSaving(true);
      setMessage(null);

      const response = await api.put("/settings/profile", {
        name: profile.name,
        email: profile.email
      });

      updateUser(response.data.user);

      setProfile({
        name: response.data.user.name,
        email: response.data.user.email
      });

      setMessage({
        type: "success",
        text: "Profile updated successfully."
      });
    } catch (error) {
      setMessage({
        type: "error",
        text: error.response?.data?.message || "Unable to update profile."
      });
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordChange = async (event) => {
    event.preventDefault();

    try {
      setSaving(true);
      setMessage(null);

      await api.put("/settings/password", passwords);

      setPasswords({
        currentPassword: "",
        newPassword: "",
        confirmPassword: ""
      });

      setMessage({
        type: "success",
        text: "Password changed. Please sign in again."
      });

      setTimeout(() => {
        logout();
        navigate("/login", { replace: true });
      }, 1800);
    } catch (error) {
      setMessage({
        type: "error",
        text: error.response?.data?.message || "Unable to change password."
      });
    } finally {
      setSaving(false);
    }
  };

  const handleNotificationsSave = async () => {
    try {
      setSaving(true);
      setMessage(null);

      await api.put("/settings/notifications", notifications);

      setMessage({
        type: "success",
        text: "Notification preferences saved successfully."
      });
    } catch (error) {
      setMessage({
        type: "error",
        text: error.response?.data?.message || "Unable to save notifications."
      });
    } finally {
      setSaving(false);
    }
  };

  const handleWorkspaceSave = async () => {
    try {
      setSaving(true);
      setMessage(null);

      const response = await api.put("/settings/workspace", workspace);

      setWorkspace({
        ...defaultWorkspace,
        ...response.data.workspace
      });

      setMessage({
        type: "success",
        text: "Workspace preferences saved successfully."
      });
    } catch (error) {
      setMessage({
        type: "error",
        text: error.response?.data?.message || "Unable to save workspace."
      });
    } finally {
      setSaving(false);
    }
  };

  const handleExport = async () => {
    try {
      setExporting(true);
      setMessage(null);

      const response = await api.get("/settings/export");

      const blob = new Blob(
        [JSON.stringify(response.data.data, null, 2)],
        { type: "application/json" }
      );

      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = url;
      link.download = "sentinelops-account-export.json";
      document.body.appendChild(link);
      link.click();
      link.remove();

      window.URL.revokeObjectURL(url);

      setMessage({
        type: "success",
        text: "Account data exported successfully."
      });
    } catch (error) {
      setMessage({
        type: "error",
        text: error.response?.data?.message || "Unable to export data."
      });
    } finally {
      setExporting(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  const initials = (user?.name || "User")
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const activeItem = sections.find((item) => item.id === activeSection);

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center gap-3 text-secondary">
        <RefreshCw size={18} className="animate-spin" />
        Loading settings...
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-[1500px] space-y-6">

      {/* Header */}
      <div>
        <button
          onClick={() => navigate("/dashboard")}
          className="mb-4 text-sm text-secondary transition hover:text-primary"
        >
          ← Back to Dashboard
        </button>

        <div className="flex items-center gap-3">
          <div className="rounded-lg bg-accent/10 p-2.5 text-accent">
            <SettingsIcon size={22} />
          </div>

          <div>
            <h1 className="text-2xl font-semibold text-primary">Settings</h1>
            <p className="mt-1 text-sm text-secondary">
              Manage your account, security and workspace preferences.
            </p>
          </div>
        </div>
      </div>

      {/* Layout */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[245px_minmax(0,1fr)]">

        {/* Settings Navigation */}
        <aside className="h-fit rounded-xl border border-border bg-surface p-3">
          <p className="px-3 pb-3 pt-2 text-xs font-semibold uppercase tracking-wider text-muted">
            Settings Menu
          </p>

          <div className="space-y-1">
            {sections.map((section) => {
              const Icon = section.icon;
              const active = activeSection === section.id;

              return (
                <button
                  key={section.id}
                  onClick={() => {
                    setActiveSection(section.id);
                    setMessage(null);
                  }}
                  className={`flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left text-sm transition ${
                    active
                      ? "bg-accent/10 font-medium text-accent"
                      : "text-secondary hover:bg-surface-hover hover:text-primary"
                  }`}
                >
                  <Icon size={17} />
                  {section.label}
                </button>
              );
            })}
          </div>

          <div className="my-3 border-t border-border" />

          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-sm text-red-400 transition hover:bg-red-500/10"
          >
            <LogOut size={17} />
            Sign out
          </button>
        </aside>

        {/* Content */}
        <main className="min-w-0 space-y-5">

          {message && (
            <Notice type={message.type}>
              {message.text}
            </Notice>
          )}

          {/* ACCOUNT */}
          {activeSection === "account" && (
            <>
              <SectionCard
                title="Profile Information"
                description="Update your personal account information."
              >
                <div className="mb-7 flex items-center gap-4">
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-accent/10 text-xl font-semibold text-accent">
                    {initials}
                  </div>

                  <div>
                    <h3 className="font-semibold text-primary">
                      {user?.name}
                    </h3>
                    <p className="mt-1 text-sm text-secondary">
                      {user?.email}
                    </p>
                  </div>
                </div>

                <form onSubmit={handleProfileSave} className="space-y-5">
                  <Field label="Full Name">
                    <div className="relative">
                      <User
                        size={16}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-muted"
                      />
                      <input
                        className={`${inputClass} pl-10`}
                        value={profile.name}
                        maxLength={80}
                        required
                        onChange={(e) =>
                          setProfile((p) => ({
                            ...p,
                            name: e.target.value
                          }))
                        }
                      />
                    </div>
                  </Field>

                  <Field label="Email Address">
                    <div className="relative">
                      <Mail
                        size={16}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-muted"
                      />
                      <input
                        type="email"
                        className={`${inputClass} pl-10`}
                        value={profile.email}
                        required
                        onChange={(e) =>
                          setProfile((p) => ({
                            ...p,
                            email: e.target.value
                          }))
                        }
                      />
                    </div>
                  </Field>

                  <button disabled={saving} className={buttonClass}>
                    <Save size={16} />
                    {saving ? "Saving..." : "Save Profile"}
                  </button>
                </form>
              </SectionCard>

              <SectionCard
                title="Account Information"
                description="Information associated with your account."
              >
                <div className="space-y-4">
                  <div>
                    <p className="text-xs text-muted">Account ID</p>
                    <p className="mt-1 break-all font-mono text-sm text-primary">
                      {user?.id || "Unavailable"}
                    </p>
                  </div>

                  <div className="border-t border-border pt-4">
                    <p className="text-xs text-muted">Email</p>
                    <p className="mt-1 text-sm text-primary">
                      {user?.email}
                    </p>
                  </div>
                </div>
              </SectionCard>
            </>
          )}

          {/* SECURITY */}
          {activeSection === "security" && (
            <>
              <SectionCard
                title="Change Password"
                description="Update your password to protect your SentinelOps account."
              >
                <form onSubmit={handlePasswordChange} className="space-y-5">
                  {[
                    ["currentPassword", "Current Password"],
                    ["newPassword", "New Password"],
                    ["confirmPassword", "Confirm New Password"]
                  ].map(([key, label]) => (
                    <Field key={key} label={label}>
                      <div className="relative">
                        <KeyRound
                          size={16}
                          className="absolute left-3 top-1/2 -translate-y-1/2 text-muted"
                        />

                        <input
                          type={showPasswords ? "text" : "password"}
                          className={`${inputClass} pl-10 pr-11`}
                          value={passwords[key]}
                          required
                          minLength={key === "currentPassword" ? undefined : 8}
                          onChange={(e) =>
                            setPasswords((p) => ({
                              ...p,
                              [key]: e.target.value
                            }))
                          }
                        />

                        <button
                          type="button"
                          onClick={() => setShowPasswords((v) => !v)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-primary"
                        >
                          {showPasswords ? (
                            <EyeOff size={17} />
                          ) : (
                            <Eye size={17} />
                          )}
                        </button>
                      </div>
                    </Field>
                  ))}

                  <p className="text-xs text-muted">
                    Your new password must contain at least 8 characters.
                  </p>

                  <button disabled={saving} className={buttonClass}>
                    <ShieldCheck size={16} />
                    {saving ? "Updating..." : "Change Password"}
                  </button>
                </form>
              </SectionCard>

              <SectionCard
                title="Session Management"
                description="Manage the current browser session."
              >
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div>
                    <p className="text-sm font-medium text-primary">
                      Current authenticated session
                    </p>
                    <p className="mt-1 text-xs text-secondary">
                      Sign out from this browser.
                    </p>
                  </div>

                  <button
                    onClick={handleLogout}
                    className="inline-flex items-center gap-2 rounded-lg border border-red-500/30 px-4 py-2.5 text-sm text-red-400 hover:bg-red-500/10"
                  >
                    <LogOut size={16} />
                    Sign out
                  </button>
                </div>

                <p className="mt-5 text-xs text-muted">
                  Global session revocation and two-factor authentication are
                  not implemented in this version.
                </p>
              </SectionCard>
            </>
          )}

          {/* NOTIFICATIONS */}
          {activeSection === "notifications" && (
            <SectionCard
              title="Notification Preferences"
              description="Configure your preferred incident notification settings."
            >
              <PreferenceRow
                title="Incident Alerts"
                description="Notifications for newly detected incidents."
                checked={notifications.incidentAlerts}
                onChange={(value) =>
                  setNotifications((p) => ({
                    ...p,
                    incidentAlerts: value
                  }))
                }
              />

              <PreferenceRow
                title="Critical Alerts"
                description="Notifications for critical severity incidents."
                checked={notifications.criticalAlerts}
                onChange={(value) =>
                  setNotifications((p) => ({
                    ...p,
                    criticalAlerts: value
                  }))
                }
              />

              <PreferenceRow
                title="Resolved Incidents"
                description="Notifications when an incident is resolved."
                checked={notifications.resolvedIncidents}
                onChange={(value) =>
                  setNotifications((p) => ({
                    ...p,
                    resolvedIncidents: value
                  }))
                }
              />

              <PreferenceRow
                title="Product Updates"
                description="Updates about new SentinelOps features."
                checked={notifications.productUpdates}
                onChange={(value) =>
                  setNotifications((p) => ({
                    ...p,
                    productUpdates: value
                  }))
                }
              />

              <div className="mt-6">
                <button
                  disabled={saving}
                  onClick={handleNotificationsSave}
                  className={buttonClass}
                >
                  <Save size={16} />
                  {saving ? "Saving..." : "Save Preferences"}
                </button>
              </div>

              <p className="mt-4 text-xs text-muted">
                These preferences are stored in your account. Email or push
                notification delivery requires a separate notification service.
              </p>
            </SectionCard>
          )}

          {/* WORKSPACE */}
          {activeSection === "workspace" && (
            <SectionCard
              title="Workspace Preferences"
              description="Customize the default behaviour of your monitoring workspace."
            >
              <div className="space-y-5">
                <Field label="Default Environment">
                  <select
                    className={inputClass}
                    style={{ colorScheme: "dark" }}
                    value={workspace.defaultEnvironment}
                    onChange={(e) =>
                      setWorkspace((p) => ({
                        ...p,
                        defaultEnvironment: e.target.value
                      }))
                    }
                  >
                    <option value="all">All Environments</option>
                    <option value="development">Development</option>
                    <option value="staging">Staging</option>
                    <option value="production">Production</option>
                  </select>
                </Field>

                <Field label="Default Analytics Date Range">
                  <select
                    className={inputClass}
                    style={{ colorScheme: "dark" }}
                    value={workspace.defaultDateRange}
                    onChange={(e) =>
                      setWorkspace((p) => ({
                        ...p,
                        defaultDateRange: e.target.value
                      }))
                    }
                  >
                    <option value="7d">Last 7 days</option>
                    <option value="30d">Last 30 days</option>
                    <option value="90d">Last 90 days</option>
                  </select>
                </Field>

                <Field label="Timezone">
                  <select
                    className={inputClass}
                    style={{ colorScheme: "dark" }}
                    value={workspace.timezone}
                    onChange={(e) =>
                      setWorkspace((p) => ({
                        ...p,
                        timezone: e.target.value
                      }))
                    }
                  >
                    <option value="Asia/Kolkata">India (Asia/Kolkata)</option>
                    <option value="UTC">UTC</option>
                    <option value="America/New_York">New York</option>
                    <option value="Europe/London">London</option>
                    <option value="Asia/Dubai">Dubai</option>
                    <option value="Asia/Singapore">Singapore</option>
                  </select>
                </Field>

                <Field label="Default Log Level">
                  <select
                    className={inputClass}
                    style={{ colorScheme: "dark" }}
                    value={workspace.defaultLogLevel}
                    onChange={(e) =>
                      setWorkspace((p) => ({
                        ...p,
                        defaultLogLevel: e.target.value
                      }))
                    }
                  >
                    <option value="ALL">All Levels</option>
                    <option value="DEBUG">DEBUG</option>
                    <option value="INFO">INFO</option>
                    <option value="WARN">WARN</option>
                    <option value="ERROR">ERROR</option>
                    <option value="FATAL">FATAL</option>
                  </select>
                </Field>

                <button
                  disabled={saving}
                  onClick={handleWorkspaceSave}
                  className={buttonClass}
                >
                  <Save size={16} />
                  {saving ? "Saving..." : "Save Workspace"}
                </button>
              </div>
            </SectionCard>
          )}

          {/* API & DEVELOPER */}
          {activeSection === "developer" && (
            <>
              <SectionCard
                title="API & Developer"
                description="Manage your application integrations and SDK setup."
              >
                <div className="rounded-lg border border-border bg-canvas p-4">
                  <div className="flex items-center gap-3">
                    <div className="rounded-lg bg-accent/10 p-3 text-accent">
                      <Plug size={21} />
                    </div>

                    <div>
                      <h3 className="font-medium text-primary">
                        Application Integrations
                      </h3>
                      <p className="mt-1 text-xs text-secondary">
                        Manage SDK connections, credentials and environments.
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={() => navigate("/applications")}
                    className={`${buttonClass} mt-5`}
                  >
                    Manage Applications
                    <ExternalLink size={15} />
                  </button>
                </div>
              </SectionCard>

              <SectionCard
                title="Node.js SDK"
                description="Official SentinelOps Node.js monitoring SDK."
              >
                <div className="rounded-lg border border-border bg-canvas p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="font-semibold text-primary">
                        sentinelops
                      </p>
                      <p className="mt-1 text-xs text-secondary">
                        Node.js SDK · npm package
                      </p>
                    </div>

                    <span className="rounded-md bg-green-500/10 px-2.5 py-1 text-xs text-green-400">
                      Node.js
                    </span>
                  </div>

                  <div className="mt-4 rounded-lg border border-border bg-surface p-3">
                    <code className="text-sm text-accent">
                      npm install sentinelops
                    </code>
                  </div>
                </div>
              </SectionCard>
            </>
          )}

          {/* DATA */}
          {activeSection === "data" && (
            <>
              <SectionCard
                title="Export Account Data"
                description="Download your account information and saved preferences."
              >
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div>
                    <p className="font-medium text-primary">
                      Account data export
                    </p>
                    <p className="mt-1 text-xs text-secondary">
                      Includes your profile, notification preferences and
                      workspace preferences.
                    </p>
                  </div>

                  <button
                    disabled={exporting}
                    onClick={handleExport}
                    className={buttonClass}
                  >
                    {exporting ? (
                      <RefreshCw size={16} className="animate-spin" />
                    ) : (
                      <Download size={16} />
                    )}
                    {exporting ? "Exporting..." : "Export JSON"}
                  </button>
                </div>
              </SectionCard>

              <SectionCard
                title="Data Management"
                description="Understand what is currently available."
              >
                <div className="flex items-start gap-3">
                  <Info size={19} className="mt-0.5 text-blue-400" />
                  <div>
                    <p className="text-sm font-medium text-primary">
                      Account export is available
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-secondary">
                      This version exports account information and
                      preferences. Log retention, monitoring-data export and
                      account deletion are not yet implemented.
                    </p>
                  </div>
                </div>
              </SectionCard>
            </>
          )}

          {/* ABOUT */}
          {activeSection === "about" && (
            <>
              <SectionCard
                title="About SentinelOps"
                description="Product information."
              >
                <div className="flex items-center gap-4">
                  <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-accent/10 text-accent">
                    <Activity size={28} />
                  </div>

                  <div>
                    <h3 className="text-lg font-semibold text-primary">
                      SentinelOps
                    </h3>
                    <p className="text-sm text-secondary">
                      Application Monitoring & Observability Platform
                    </p>
                  </div>
                </div>

                <div className="mt-6 space-y-4 border-t border-border pt-5">
                  <div className="flex justify-between gap-4 text-sm">
                    <span className="text-secondary">Product</span>
                    <span className="text-primary">SentinelOps</span>
                  </div>

                  <div className="flex justify-between gap-4 text-sm">
                    <span className="text-secondary">SDK</span>
                    <span className="text-primary">Node.js</span>
                  </div>

                  <div className="flex justify-between gap-4 text-sm">
                    <span className="text-secondary">Frontend</span>
                    <span className="text-primary">React + Vite</span>
                  </div>

                  <div className="flex justify-between gap-4 text-sm">
                    <span className="text-secondary">Backend</span>
                    <span className="text-primary">Node.js + Express</span>
                  </div>
                </div>
              </SectionCard>
            </>
          )}

        </main>
      </div>
    </div>
  );
}

export default function Settings() {
  return (
    <DashboardLayout>
      <div className="min-h-full bg-canvas p-4 text-primary sm:p-6">
        <SettingsContent />
      </div>
    </DashboardLayout>
  );
}
