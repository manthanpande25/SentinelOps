import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Plus, Box, RefreshCw, X } from "lucide-react";
import DashboardLayout from "../layouts/DashboardLayout";
import api from "../services/api";

const Applications = () => {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [updatingId, setUpdatingId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(null);
  const [form, setForm] = useState({ name: "", description: "" });

  const fetchApplications = async () => {
    try {
      setLoading(true);
      setError("");
      const response = await api.get("/applications");
      setApplications(response.data.applications || []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load applications.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchApplications();
  }, []);

  const handleCreate = async (event) => {
    event.preventDefault();
    if (!form.name.trim()) return;

    try {
      setCreating(true);
      setError("");

      // Legacy defaults keep compatibility with the current backend model.
      await api.post("/applications", {
        name: form.name.trim(),
        description: form.description.trim(),
        technology: "General",
        environment: "development",
      });

      setForm({ name: "", description: "" });
      setShowCreateModal(false);
      await fetchApplications();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to create application.");
    } finally {
      setCreating(false);
    }
  };

  const handleToggleStatus = async (app) => {
    try {
      setUpdatingId(app._id);
      setError("");

      await api.put(`/applications/${app._id}`, {
        isActive: !app.isActive,
      });

      setApplications((current) =>
        current.map((item) =>
          item._id === app._id
            ? { ...item, isActive: !app.isActive }
            : item,
        ),
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Failed to update application status.",
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDeleteApplication = async (app) => {
    try {
      setDeletingId(app._id);
      setError("");

      await api.delete(`/applications/${app._id}`);

      setApplications((current) =>
        current.filter((item) => item._id !== app._id),
      );

      setShowDeleteConfirm(null);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete application.");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <DashboardLayout>
      <div className="min-h-screen space-y-8 bg-[#080D18] p-6 text-white md:p-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="mb-2 text-sm text-blue-400">
              WORKSPACE / APPLICATIONS
            </p>
            <h1 className="text-3xl font-semibold tracking-tight">
              Applications
            </h1>
            <p className="mt-2 text-sm text-slate-400">
              Organize the projects you want to monitor with SentinelOps.
            </p>
          </div>

          <div className="flex gap-3">
            <button
              onClick={fetchApplications}
              disabled={loading}
              className="flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900 px-4 py-2.5 text-sm transition hover:bg-slate-800 disabled:opacity-50"
            >
              <RefreshCw
                size={16}
                className={loading ? "animate-spin" : ""}
              />
              Refresh
            </button>

            <button
              onClick={() => {
                setError("");
                setShowCreateModal(true);
              }}
              className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium transition hover:bg-blue-500"
            >
              <Plus size={17} />
              Add Application
            </button>
          </div>
        </div>

        {error && (
          <div className="flex items-center justify-between rounded-lg border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-400">
            {error}
            <button onClick={() => setError("")}>
              <X size={16} />
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-800 bg-[#101827] p-5">
            <p className="text-sm text-slate-400">Total Applications</p>
            <h2 className="mt-3 text-3xl font-semibold">
              {applications.length}
            </h2>
          </div>

          <div className="rounded-xl border border-slate-800 bg-[#101827] p-5">
            <p className="text-sm text-slate-400">Active Applications</p>
            <h2 className="mt-3 text-3xl font-semibold text-emerald-400">
              {applications.filter((app) => app.isActive).length}
            </h2>
          </div>

          <div className="rounded-xl border border-slate-800 bg-[#101827] p-5">
            <p className="text-sm text-slate-400">Inactive Applications</p>
            <h2 className="mt-3 text-3xl font-semibold text-slate-400">
              {applications.filter((app) => !app.isActive).length}
            </h2>
          </div>
        </div>

        <section>
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-lg font-semibold">Registered Applications</h2>
            <span className="text-sm text-slate-500">
              {applications.length} total
            </span>
          </div>

          {loading ? (
            <div className="rounded-xl border border-slate-800 bg-[#101827] p-10 text-center text-slate-400">
              Loading applications...
            </div>
          ) : applications.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-700 bg-[#101827] px-6 py-16 text-center">
              <Box size={36} className="mx-auto text-slate-500" />
              <h3 className="mt-4 text-lg font-medium">
                No applications yet
              </h3>
              <p className="mt-2 text-sm text-slate-400">
                Create an application, then add a service and connect its SDK.
              </p>
              <button
                onClick={() => setShowCreateModal(true)}
                className="mt-5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium hover:bg-blue-500"
              >
                Create Application
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {applications.map((app) => (
                <article
                  key={app._id}
                  className="rounded-xl border border-slate-800 bg-[#101827] p-5 transition hover:border-slate-600"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="rounded-lg border border-slate-700 bg-slate-800 p-3">
                        <Box size={21} className="text-blue-400" />
                      </div>

                      <div>
                        <h3 className="font-semibold">{app.name}</h3>
                        <p className="mt-1 text-xs text-slate-500">
                          Application workspace
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-2">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-medium ${
                          app.isActive
                            ? "bg-emerald-500/10 text-emerald-400"
                            : "bg-slate-700/50 text-slate-400"
                        }`}
                      >
                        {app.isActive ? "Active" : "Inactive"}
                      </span>

                      <button
                        onClick={() => handleToggleStatus(app)}
                        disabled={updatingId === app._id}
                        className={`text-xs font-medium transition disabled:opacity-50 ${
                          app.isActive
                            ? "text-red-400 hover:text-red-300"
                            : "text-emerald-400 hover:text-emerald-300"
                        }`}
                      >
                        {updatingId === app._id
                          ? "Updating..."
                          : app.isActive
                            ? "Deactivate"
                            : "Activate"}
                      </button>
                    </div>
                  </div>

                  <div className="mt-6 flex items-center justify-between border-t border-slate-800 pt-4">
                    <p className="text-xs text-slate-500">
                      Created{" "}
                      {app.createdAt
                        ? new Date(app.createdAt).toLocaleDateString()
                        : "—"}
                    </p>

                    <button
                      onClick={() => setShowDeleteConfirm(app)}
                      disabled={deletingId === app._id}
                      className="text-sm font-medium text-red-400 transition hover:text-red-300 disabled:opacity-50"
                    >
                      Delete
                    </button>
                  </div>

                  <Link
                    to={`/applications/${app._id}`}
                    className="mt-5 flex w-full items-center justify-center gap-2 rounded-lg border border-blue-500/30 bg-blue-500/10 px-4 py-2.5 text-sm font-medium text-blue-400 transition hover:border-blue-500/50 hover:bg-blue-500/20 hover:text-blue-300"
                  >
                    Open Workspace <span>→</span>
                  </Link>
                </article>
              ))}
            </div>
          )}
        </section>

        {showCreateModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
            <form
              onSubmit={handleCreate}
              className="w-full max-w-lg rounded-2xl border border-slate-700 bg-[#101827] p-6 shadow-2xl"
            >
              <div className="mb-6 flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-semibold">
                    Create Application
                  </h2>
                  <p className="mt-1 text-sm text-slate-400">
                    Start by creating a project workspace.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="space-y-5">
                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-300">
                    Application name
                  </label>
                  <input
                    required
                    maxLength={100}
                    autoFocus
                    value={form.name}
                    onChange={(event) =>
                      setForm({ ...form, name: event.target.value })
                    }
                    placeholder="e.g. My SaaS Platform"
                    className="w-full rounded-lg border border-slate-700 bg-[#080D18] px-4 py-3 text-sm outline-none transition focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-300">
                    Description (optional)
                  </label>
                  <textarea
                    rows={3}
                    maxLength={500}
                    value={form.description}
                    onChange={(event) =>
                      setForm({ ...form, description: event.target.value })
                    }
                    placeholder="What does this application do?"
                    className="w-full resize-none rounded-lg border border-slate-700 bg-[#080D18] px-4 py-3 text-sm outline-none transition focus:border-blue-500"
                  />
                </div>
              </div>

              <div className="mt-7 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="rounded-lg border border-slate-700 px-4 py-2.5 text-sm text-slate-300 transition hover:bg-slate-800"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={creating || !form.name.trim()}
                  className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {creating ? "Creating..." : "Create Application"}
                </button>
              </div>
            </form>
          </div>
        )}

        {showDeleteConfirm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
            <div className="w-full max-w-md rounded-2xl border border-slate-700 bg-[#101827] p-6 shadow-2xl">
              <h2 className="text-lg font-semibold">Delete application?</h2>
              <p className="mt-2 text-sm leading-6 text-slate-400">
                Are you sure you want to delete{" "}
                <span className="font-medium text-white">
                  {showDeleteConfirm.name}
                </span>
                ? This action cannot be undone.
              </p>

              <div className="mt-6 flex justify-end gap-3">
                <button
                  onClick={() => setShowDeleteConfirm(null)}
                  className="rounded-lg border border-slate-700 px-4 py-2.5 text-sm text-slate-300 hover:bg-slate-800"
                >
                  Cancel
                </button>

                <button
                  onClick={() => handleDeleteApplication(showDeleteConfirm)}
                  disabled={deletingId === showDeleteConfirm._id}
                  className="rounded-lg bg-red-600 px-4 py-2.5 text-sm font-medium hover:bg-red-500 disabled:opacity-50"
                >
                  {deletingId === showDeleteConfirm._id
                    ? "Deleting..."
                    : "Delete Application"}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default Applications;