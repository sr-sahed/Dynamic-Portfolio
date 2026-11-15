import React, { useEffect, useState } from "react";
import { Plus, Trash2, Edit2, Loader2, Briefcase, CheckCircle2, Cpu, Cloud, Shield, Terminal, Database, Server } from "lucide-react";
import { DeleteConfirmModal } from "../../../components/admin/DeleteConfirmModal";

interface Service {
  id: string;
  title: string;
  slug: string;
  description: string;
  icon?: string;
  features: string[];
  technologies: string[];
  pricing_hint?: string;
  is_active: boolean;
  sort_order: number;
}

const AVAILABLE_ICONS = ["Cloud", "Server", "Cpu", "Shield", "Terminal", "Database"];

export function ServicesTab({ onSaved }: { onSaved?: () => void }) {
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingService, setEditingService] = useState<Partial<Service> | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [featureInput, setFeatureInput] = useState("");
  const [techInput, setTechInput] = useState("");

  const fetchServices = async () => {
    try {
      const res = await fetch("/api/v1/admin/services", { credentials: "include" });
      if (!res.ok) throw new Error("Failed to load services");
      const data = await res.json();
      setServices(data);
      setLoading(false);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Error fetching services");
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchServices();
  }, []);

  const openNewModal = () => {
    setEditingService({
      title: "",
      slug: "",
      description: "Enterprise architectural consulting, cloud cost optimization, and resilient infrastructure design.",
      icon: "Cloud",
      features: [
        "Infrastructure as Code (Terraform, Pulumi)",
        "Zero-Downtime Migration Architecture",
        "Cost & Resource Auditing",
      ],
      technologies: ["AWS", "GCP", "Kubernetes", "Terraform"],
      pricing_hint: "Project / Retainer",
      is_active: true,
      sort_order: services.length,
    });
    setFeatureInput("");
    setTechInput("");
    setIsModalOpen(true);
    setError(null);
  };

  const openEditModal = (service: Service) => {
    setEditingService({
      ...service,
      features: service.features || [],
      technologies: service.technologies || [],
    });
    setFeatureInput("");
    setTechInput("");
    setIsModalOpen(true);
    setError(null);
  };

  const handleTitleChange = (title: string) => {
    if (!editingService) return;
    const autoSlug = title
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, "")
      .replace(/[\s_-]+/g, "-")
      .replace(/^-+|-+$/g, "");
    setEditingService({
      ...editingService,
      title,
      slug: editingService.id ? editingService.slug || autoSlug : autoSlug,
    });
  };

  const handleAddFeature = () => {
    if (!featureInput.trim() || !editingService) return;
    setEditingService({
      ...editingService,
      features: [...(editingService.features || []), featureInput.trim()],
    });
    setFeatureInput("");
  };

  const handleRemoveFeature = (idx: number) => {
    if (!editingService) return;
    setEditingService({
      ...editingService,
      features: (editingService.features || []).filter((_, i) => i !== idx),
    });
  };

  const handleAddTech = () => {
    if (!techInput.trim() || !editingService) return;
    if (!(editingService.technologies || []).includes(techInput.trim())) {
      setEditingService({
        ...editingService,
        technologies: [...(editingService.technologies || []), techInput.trim()],
      });
    }
    setTechInput("");
  };

  const handleRemoveTech = (t: string) => {
    if (!editingService) return;
    setEditingService({
      ...editingService,
      technologies: (editingService.technologies || []).filter((tech) => tech !== t),
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingService?.title || !editingService?.slug || !editingService?.description) {
      setError("Title, slug, and description are required.");
      return;
    }

    setSaving(true);
    setError(null);

    const isEdit = Boolean(editingService.id);
    const url = isEdit ? `/api/v1/admin/services/${editingService.id}` : "/api/v1/admin/services";
    const method = isEdit ? "PUT" : "POST";

    const payload = {
      ...editingService,
      features: editingService.features || [],
      technologies: editingService.technologies || [],
      is_active: editingService.is_active ?? true,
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
        throw new Error(errData.detail || "Failed to save service");
      }

      await fetchServices();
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
      const res = await fetch(`/api/v1/admin/services/${deleteTarget.id}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to delete service");
      await fetchServices();
      setDeleteTarget(null);
      if (onSaved) onSaved();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Delete failed");
    } finally {
      setDeleting(false);
    }
  };

  const renderIconBadge = (iconName?: string) => {
    switch (iconName) {
      case "Server":
        return <Server className="w-4 h-4 text-emerald-400" />;
      case "Shield":
        return <Shield className="w-4 h-4 text-purple-400" />;
      case "Terminal":
        return <Terminal className="w-4 h-4 text-amber-400" />;
      case "Database":
        return <Database className="w-4 h-4 text-cyan-400" />;
      case "Cpu":
        return <Cpu className="w-4 h-4 text-rose-400" />;
      default:
        return <Cloud className="w-4 h-4 text-blue-400" />;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-5 border-b border-gray-800">
        <div>
          <h2 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
            <Briefcase className="w-5 h-5 text-emerald-400" />
            <span>Consulting & Technical Services</span>
          </h2>
          <p className="text-xs text-gray-400 mt-1">
            Showcase professional offerings, architectural consulting, and engineering advisory services
          </p>
        </div>
        <button
          onClick={openNewModal}
          className="inline-flex items-center space-x-2 px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-medium text-xs shadow-md shadow-blue-600/30 transition-all cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>New Service</span>
        </button>
      </div>

      {loading ? (
        <div className="p-12 text-center text-gray-500 flex justify-center items-center">
          <Loader2 className="w-6 h-6 animate-spin text-blue-500 mr-2" />
          <span>Loading services...</span>
        </div>
      ) : services.length === 0 ? (
        <div className="p-12 text-center rounded-2xl bg-gray-900/30 border border-gray-800/80">
          <Briefcase className="w-10 h-10 text-gray-600 mx-auto mb-3" />
          <h3 className="text-sm font-semibold text-white">No services listed yet</h3>
          <p className="text-xs text-gray-400 mt-1 max-w-sm mx-auto">
            Add the high-value architectural, cloud infrastructure, or DevOps services you offer to clients.
          </p>
          <button
            onClick={openNewModal}
            className="mt-4 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium"
          >
            Add First Service
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {services.map((srv) => (
            <div
              key={srv.id}
              className="p-5 rounded-xl bg-gray-900/40 border border-gray-800 hover:border-gray-700 transition-all flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center space-x-3">
                    <div className="w-9 h-9 rounded-lg bg-gray-800/80 border border-gray-700/60 flex items-center justify-center">
                      {renderIconBadge(srv.icon)}
                    </div>
                    <div>
                      <h3 className="font-semibold text-white text-sm">{srv.title}</h3>
                      {srv.pricing_hint && (
                        <span className="text-[10px] font-mono text-emerald-400">{srv.pricing_hint}</span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center space-x-1 shrink-0">
                    <button
                      onClick={() => openEditModal(srv)}
                      className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setDeleteTarget({ id: srv.id, name: srv.title })}
                      className="p-1.5 rounded-lg text-gray-400 hover:text-rose-400 hover:bg-rose-950/20"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <p className="text-xs text-gray-400 leading-relaxed">{srv.description}</p>

                {/* Features */}
                {srv.features && srv.features.length > 0 && (
                  <div className="space-y-1.5 pt-1">
                    {srv.features.map((feat, idx) => (
                      <div key={idx} className="flex items-center space-x-2 text-xs text-gray-300">
                        <CheckCircle2 className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                        <span>{feat}</span>
                      </div>
                    ))}
                  </div>
                )}

                {/* Tech chips */}
                {srv.technologies && srv.technologies.length > 0 && (
                  <div className="flex items-center gap-1.5 pt-2 flex-wrap">
                    {srv.technologies.map((t) => (
                      <span
                        key={t}
                        className="text-[10px] font-mono px-2 py-0.5 rounded bg-gray-950 border border-gray-800 text-gray-400"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      {isModalOpen && editingService && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="w-full max-w-xl bg-gray-900 border border-gray-800 rounded-2xl shadow-2xl p-6 max-h-[90vh] overflow-y-auto">
            <h3 className="text-base font-bold text-white mb-4">
              {editingService.id ? "Edit Service" : "New Service Offering"}
            </h3>

            {error && (
              <div className="mb-4 p-3 rounded-lg bg-rose-950/40 border border-rose-800/50 text-rose-300 text-xs">
                {error}
              </div>
            )}

            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1">Service Title *</label>
                  <input
                    type="text"
                    required
                    value={editingService.title || ""}
                    onChange={(e) => handleTitleChange(e.target.value)}
                    placeholder="e.g. Cloud Architecture & Migration"
                    className="w-full px-3 py-2 rounded-lg bg-gray-950 border border-gray-800 text-white text-xs outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1">Icon Style</label>
                  <select
                    value={editingService.icon || "Cloud"}
                    onChange={(e) => setEditingService({ ...editingService, icon: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-gray-950 border border-gray-800 text-white text-xs outline-none focus:border-blue-500"
                  >
                    {AVAILABLE_ICONS.map((ic) => (
                      <option key={ic} value={ic}>
                        {ic}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1">Slug *</label>
                  <input
                    type="text"
                    required
                    value={editingService.slug || ""}
                    onChange={(e) => setEditingService({ ...editingService, slug: e.target.value })}
                    placeholder="cloud-architecture"
                    className="w-full px-3 py-2 rounded-lg bg-gray-950 border border-gray-800 text-white text-xs font-mono outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1">Pricing Model Hint</label>
                  <input
                    type="text"
                    value={editingService.pricing_hint || ""}
                    onChange={(e) => setEditingService({ ...editingService, pricing_hint: e.target.value })}
                    placeholder="e.g. Retainer / Project Scope"
                    className="w-full px-3 py-2 rounded-lg bg-gray-950 border border-gray-800 text-white text-xs outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1">Service Description *</label>
                <textarea
                  rows={3}
                  required
                  value={editingService.description || ""}
                  onChange={(e) => setEditingService({ ...editingService, description: e.target.value })}
                  placeholder="Comprehensive scope and engineering value delivered to stakeholders..."
                  className="w-full px-3 py-2 rounded-lg bg-gray-950 border border-gray-800 text-white text-xs outline-none focus:border-blue-500 resize-none"
                />
              </div>

              {/* Deliverable Bullets */}
              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1">Deliverables & Features</label>
                <div className="space-y-1.5 mb-2">
                  {(editingService.features || []).map((feat, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between p-2 rounded-lg bg-gray-950 border border-gray-800 text-xs"
                    >
                      <span className="text-gray-300">• {feat}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveFeature(idx)}
                        className="text-gray-500 hover:text-rose-400"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={featureInput}
                    onChange={(e) => setFeatureInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleAddFeature();
                      }
                    }}
                    placeholder="Add deliverable feature and press Enter"
                    className="flex-1 px-3 py-1.5 rounded-lg bg-gray-950 border border-gray-800 text-white text-xs outline-none focus:border-blue-500"
                  />
                  <button
                    type="button"
                    onClick={handleAddFeature}
                    className="px-3 py-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 text-xs text-gray-200"
                  >
                    Add
                  </button>
                </div>
              </div>

              {/* Technologies */}
              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1">Technologies Used</label>
                <div className="flex gap-2 mb-2 flex-wrap">
                  {(editingService.technologies || []).map((t) => (
                    <span
                      key={t}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-blue-950/60 border border-blue-900/50 text-blue-300 text-xs font-mono"
                    >
                      {t}
                      <button
                        type="button"
                        onClick={() => handleRemoveTech(t)}
                        className="text-blue-400 hover:text-rose-400 cursor-pointer"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={techInput}
                    onChange={(e) => setTechInput(e.target.value)}
                    placeholder="e.g. Terraform, Kubernetes, Go"
                    className="flex-1 px-3 py-1.5 rounded-lg bg-gray-950 border border-gray-800 text-white text-xs outline-none focus:border-blue-500"
                  />
                  <button
                    type="button"
                    onClick={handleAddTech}
                    className="px-3 py-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 text-xs text-gray-200"
                  >
                    Add Tech
                  </button>
                </div>
              </div>

              <div className="flex items-center space-x-2 pt-2">
                <input
                  type="checkbox"
                  id="service_active"
                  checked={editingService.is_active ?? true}
                  onChange={(e) => setEditingService({ ...editingService, is_active: e.target.checked })}
                  className="rounded bg-gray-950 border-gray-800 text-blue-600 focus:ring-0 cursor-pointer"
                />
                <label htmlFor="service_active" className="text-xs text-gray-300 font-medium cursor-pointer">
                  Active (show on portfolio)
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
                  <span>{saving ? "Saving..." : "Save Service"}</span>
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
