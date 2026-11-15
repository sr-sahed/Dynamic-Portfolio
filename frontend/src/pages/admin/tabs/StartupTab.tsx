import React, { useEffect, useState } from "react";
import { Plus, Trash2, Edit2, Loader2, Rocket, ExternalLink, Globe, TrendingUp } from "lucide-react";
import { DeleteConfirmModal } from "../../../components/admin/DeleteConfirmModal";

interface StartupMetric {
  label: string;
  value: string;
}

interface StartupShowcase {
  id: string;
  name: string;
  tagline?: string;
  description?: string;
  website_url: string;
  logo_url?: string;
  badge_text?: string;
  metrics?: StartupMetric[];
  is_featured: boolean;
  sort_order: number;
}

export function StartupTab({ onSaved }: { onSaved?: () => void }) {
  const [startups, setStartups] = useState<StartupShowcase[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingStartup, setEditingStartup] = useState<Partial<StartupShowcase> | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Helper for metrics in modal
  const [metricLabel, setMetricLabel] = useState("");
  const [metricValue, setMetricValue] = useState("");

  const fetchStartups = async () => {
    try {
      const res = await fetch("/api/v1/admin/startup", { credentials: "include" });
      if (!res.ok) throw new Error("Failed to load startup showcases");
      const data = await res.json();
      setStartups(data);
      setLoading(false);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Error fetching startup items");
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStartups();
  }, []);

  const openNewModal = () => {
    setEditingStartup({
      name: "",
      tagline: "Autonomous Agent & Cloud Engineering Platform",
      description: "Building next-generation distributed systems and developer infrastructure.",
      website_url: "https://",
      badge_text: "Founder & CTO",
      metrics: [
        { label: "Active Nodes", value: "1,200+" },
        { label: "Uptime SLA", value: "99.99%" },
      ],
      is_featured: true,
      sort_order: startups.length,
    });
    setMetricLabel("");
    setMetricValue("");
    setIsModalOpen(true);
    setError(null);
  };

  const openEditModal = (startup: StartupShowcase) => {
    setEditingStartup({ ...startup, metrics: startup.metrics || [] });
    setMetricLabel("");
    setMetricValue("");
    setIsModalOpen(true);
    setError(null);
  };

  const handleAddMetric = () => {
    if (!metricLabel.trim() || !metricValue.trim() || !editingStartup) return;
    const currentMetrics = editingStartup.metrics || [];
    setEditingStartup({
      ...editingStartup,
      metrics: [...currentMetrics, { label: metricLabel.trim(), value: metricValue.trim() }],
    });
    setMetricLabel("");
    setMetricValue("");
  };

  const handleRemoveMetric = (index: number) => {
    if (!editingStartup) return;
    setEditingStartup({
      ...editingStartup,
      metrics: (editingStartup.metrics || []).filter((_, i) => i !== index),
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStartup?.name || !editingStartup?.website_url) {
      setError("Company/Startup Name and Website URL are required.");
      return;
    }

    setSaving(true);
    setError(null);

    const isEdit = Boolean(editingStartup.id);
    const url = isEdit ? `/api/v1/admin/startup/${editingStartup.id}` : "/api/v1/admin/startup";
    const method = isEdit ? "PUT" : "POST";

    const payload = {
      ...editingStartup,
      metrics: editingStartup.metrics || [],
      is_featured: editingStartup.is_featured ?? true,
    };

    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        credentials: "include",
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.detail || "Failed to save startup showcase");
      }

      await fetchStartups();
      setIsModalOpen(false);
      if (onSaved) onSaved();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const executeDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/v1/admin/startup/${deleteTarget.id}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to delete showcase");
      await fetchStartups();
      setDeleteTarget(null);
      if (onSaved) onSaved();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Delete failed");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-5 border-b border-gray-800">
        <div>
          <h2 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
            <Rocket className="w-5 h-5 text-amber-400" />
            <span>Startup & Venture Promotion</span>
          </h2>
          <p className="text-xs text-gray-400 mt-1">
            Spotlight your ventures, SaaS platforms, or stealth companies with live links and impact metrics
          </p>
        </div>
        <button
          onClick={openNewModal}
          className="inline-flex items-center space-x-2 px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-medium text-xs shadow-md shadow-blue-600/30 transition-all cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>New Startup Showcase</span>
        </button>
      </div>

      {loading ? (
        <div className="p-12 text-center text-gray-500 flex justify-center items-center">
          <Loader2 className="w-6 h-6 animate-spin text-blue-500 mr-2" />
          <span>Loading startups...</span>
        </div>
      ) : startups.length === 0 ? (
        <div className="p-12 text-center rounded-2xl bg-gray-900/30 border border-gray-800/80">
          <Rocket className="w-10 h-10 text-gray-600 mx-auto mb-3" />
          <h3 className="text-sm font-semibold text-white">No startups showcased</h3>
          <p className="text-xs text-gray-400 mt-1 max-w-sm mx-auto">
            Promote your company, startup, or open-source foundation with direct website links and key traction metrics.
          </p>
          <button
            onClick={openNewModal}
            className="mt-4 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium"
          >
            Showcase Your Startup
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {startups.map((st) => (
            <div
              key={st.id}
              className="p-5 rounded-xl bg-gray-900/40 border border-gray-800 hover:border-gray-700 transition-all flex flex-col md:flex-row justify-between gap-4"
            >
              <div className="space-y-2 flex-1">
                <div className="flex items-center gap-3 flex-wrap">
                  <h3 className="font-semibold text-white text-base">{st.name}</h3>
                  {st.badge_text && (
                    <span className="text-[10px] font-mono text-amber-400 bg-amber-950/60 border border-amber-900/50 px-2 py-0.5 rounded font-medium">
                      {st.badge_text}
                    </span>
                  )}
                  {st.is_featured && (
                    <span className="text-[10px] font-mono text-blue-400 bg-blue-950/60 border border-blue-900/50 px-2 py-0.5 rounded">
                      Featured
                    </span>
                  )}
                </div>

                {st.tagline && <p className="text-xs text-blue-300 font-medium">{st.tagline}</p>}

                {st.description && (
                  <p className="text-xs text-gray-400 leading-relaxed max-w-2xl">{st.description}</p>
                )}

                {/* Metrics */}
                {st.metrics && st.metrics.length > 0 && (
                  <div className="flex items-center gap-3 pt-2 flex-wrap">
                    {st.metrics.map((m, idx) => (
                      <div
                        key={idx}
                        className="px-2.5 py-1 rounded-lg bg-gray-950/80 border border-gray-800 flex items-center space-x-2"
                      >
                        <span className="text-xs font-mono font-bold text-emerald-400">{m.value}</span>
                        <span className="text-[10px] text-gray-400">{m.label}</span>
                      </div>
                    ))}
                  </div>
                )}

                <div className="pt-2">
                  <a
                    href={st.website_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs text-blue-400 hover:text-blue-300 font-medium"
                  >
                    <Globe className="w-3.5 h-3.5" />
                    <span>{st.website_url}</span>
                    <ExternalLink className="w-3 h-3 ml-0.5" />
                  </a>
                </div>
              </div>

              <div className="flex items-start space-x-1 shrink-0">
                <button
                  onClick={() => openEditModal(st)}
                  className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800"
                >
                  <Edit2 className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setDeleteTarget({ id: st.id, name: st.name })}
                  className="p-1.5 rounded-lg text-gray-400 hover:text-rose-400 hover:bg-rose-950/20"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      {isModalOpen && editingStartup && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="w-full max-w-xl bg-gray-900 border border-gray-800 rounded-2xl shadow-2xl p-6 max-h-[90vh] overflow-y-auto">
            <h3 className="text-base font-bold text-white mb-4">
              {editingStartup.id ? "Edit Startup Showcase" : "New Startup Showcase"}
            </h3>

            {error && (
              <div className="mb-4 p-3 rounded-lg bg-rose-950/40 border border-rose-800/50 text-rose-300 text-xs">
                {error}
              </div>
            )}

            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1">Startup / Company Name *</label>
                  <input
                    type="text"
                    required
                    value={editingStartup.name || ""}
                    onChange={(e) => setEditingStartup({ ...editingStartup, name: e.target.value })}
                    placeholder="e.g. CloudScale AI"
                    className="w-full px-3 py-2 rounded-lg bg-gray-950 border border-gray-800 text-white text-xs outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1">Badge / Role Tag</label>
                  <input
                    type="text"
                    value={editingStartup.badge_text || ""}
                    onChange={(e) => setEditingStartup({ ...editingStartup, badge_text: e.target.value })}
                    placeholder="e.g. Founder & CEO or Stealth Project"
                    className="w-full px-3 py-2 rounded-lg bg-gray-950 border border-gray-800 text-white text-xs outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1">Tagline</label>
                <input
                  type="text"
                  value={editingStartup.tagline || ""}
                  onChange={(e) => setEditingStartup({ ...editingStartup, tagline: e.target.value })}
                  placeholder="e.g. Next-Generation Distributed Cloud Orchestration"
                  className="w-full px-3 py-2 rounded-lg bg-gray-950 border border-gray-800 text-white text-xs outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1">Website URL *</label>
                <input
                  type="url"
                  required
                  value={editingStartup.website_url || ""}
                  onChange={(e) => setEditingStartup({ ...editingStartup, website_url: e.target.value })}
                  placeholder="https://example.com"
                  className="w-full px-3 py-2 rounded-lg bg-gray-950 border border-gray-800 text-white text-xs font-mono outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1">Elevator Pitch / Description</label>
                <textarea
                  rows={3}
                  value={editingStartup.description || ""}
                  onChange={(e) => setEditingStartup({ ...editingStartup, description: e.target.value })}
                  placeholder="Describe the mission, technology stack, and market problem solved..."
                  className="w-full px-3 py-2 rounded-lg bg-gray-950 border border-gray-800 text-white text-xs outline-none focus:border-blue-500 resize-none"
                />
              </div>

              {/* Traction Metrics */}
              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1">Traction / Key Metrics</label>
                <div className="space-y-2 mb-2">
                  {(editingStartup.metrics || []).map((m, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between p-2 rounded-lg bg-gray-950 border border-gray-800 text-xs"
                    >
                      <div className="flex items-center space-x-2">
                        <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
                        <span className="font-bold text-white">{m.value}</span>
                        <span className="text-gray-400">— {m.label}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveMetric(idx)}
                        className="text-gray-500 hover:text-rose-400"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={metricValue}
                    onChange={(e) => setMetricValue(e.target.value)}
                    placeholder="Value (e.g. 50K+ Users)"
                    className="px-3 py-1.5 rounded-lg bg-gray-950 border border-gray-800 text-white text-xs outline-none focus:border-blue-500"
                  />
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={metricLabel}
                      onChange={(e) => setMetricLabel(e.target.value)}
                      placeholder="Label (e.g. ARR)"
                      className="flex-1 px-3 py-1.5 rounded-lg bg-gray-950 border border-gray-800 text-white text-xs outline-none focus:border-blue-500"
                    />
                    <button
                      type="button"
                      onClick={handleAddMetric}
                      className="px-3 py-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 text-xs text-gray-200"
                    >
                      Add
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex items-center space-x-2 pt-2">
                <input
                  type="checkbox"
                  id="startup_featured"
                  checked={editingStartup.is_featured ?? true}
                  onChange={(e) => setEditingStartup({ ...editingStartup, is_featured: e.target.checked })}
                  className="rounded bg-gray-950 border-gray-800 text-blue-600 focus:ring-0 cursor-pointer"
                />
                <label htmlFor="startup_featured" className="text-xs text-gray-300 font-medium cursor-pointer">
                  Feature prominently on public portfolio
                </label>
              </div>

              <div className="pt-4 border-t border-gray-800 flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-lg bg-gray-800 hover:bg-gray-700 text-xs text-gray-300 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs text-white font-medium shadow-md shadow-blue-600/30 flex items-center space-x-2"
                >
                  {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{saving ? "Saving..." : "Save Showcase"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Reusable Non-blocking Delete Modal */}
      <DeleteConfirmModal
        isOpen={Boolean(deleteTarget)}
        itemName={deleteTarget?.name}
        loading={deleting}
        onConfirm={executeDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
