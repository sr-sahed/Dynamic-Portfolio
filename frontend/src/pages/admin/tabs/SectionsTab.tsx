import React, { useEffect, useState } from "react";
import {
  Layers,
  ArrowUp,
  ArrowDown,
  Eye,
  EyeOff,
  Edit2,
  Loader2,
  CheckCircle2,
  LayoutGrid,
} from "lucide-react";

interface Section {
  id: string;
  portfolio_id: string;
  section_type: string;
  title: string;
  subtitle?: string | null;
  is_visible: boolean;
  sort_order: number;
  layout_variant: string;
  settings: Record<string, any>;
}

const SECTION_LABELS: Record<string, { label: string; desc: string }> = {
  hero: { label: "Hero / Terminal Welcome", desc: "Top introduction, terminal headlines, CTA buttons" },
  about: { label: "About & Engineering Philosophy", desc: "Deep technical bio, career story, core pillars" },
  skills: { label: "Skills & Tech Stack", desc: "Categorized technologies, frameworks & languages" },
  projects: { label: "Featured Projects & Demos", desc: "Flagship repositories, live demo links & tech tags" },
  experience: { label: "Work Experience", desc: "Professional trajectory, responsibilities & achievements" },
  education: { label: "Education & Degrees", desc: "Academic degrees, honors, and university records" },
  publications: { label: "Publications & Papers", desc: "Research publications, DOIs & conference proceedings" },
  certifications: { label: "Certifications & Honors", desc: "Verified cloud accreditations and credentials" },
  contact: { label: "Contact & Connect", desc: "Direct outreach form, social channels & contact card" },
};

const LAYOUT_VARIANTS = [
  { id: "default", name: "Standard Modern", desc: "Clean balanced spacing with elevated cards" },
  { id: "compact", name: "Compact Streamlined", desc: "Condensed density for high information density" },
  { id: "terminal", name: "Cyber Terminal", desc: "Monospace accents with command prompt styling" },
  { id: "cards", name: "Glassmorphic Cards", desc: "Frosted translucent glass with vibrant glow" },
];

export function SectionsTab({ onSaved }: { onSaved?: () => void }) {
  const [sections, setSections] = useState<Section[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingOrder, setSavingOrder] = useState(false);
  const [editingSection, setEditingSection] = useState<Section | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const fetchSections = async () => {
    try {
      const res = await fetch("/api/v1/admin/sections", { credentials: "include" });
      if (!res.ok) throw new Error("Failed to load sections");
      const data = await res.json();
      setSections(data);
      setLoading(false);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Error fetching sections");
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSections();
  }, []);

  const handleToggleVisibility = async (sec: Section) => {
    try {
      const res = await fetch(`/api/v1/admin/sections/${sec.id}/toggle-visibility`, {
        method: "POST",
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to update visibility");
      const updated = await res.json();
      setSections((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
      if (onSaved) onSaved();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Error toggling visibility");
    }
  };

  const handleMove = async (index: number, direction: "up" | "down") => {
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= sections.length) return;

    const newSections = [...sections];
    const [moved] = newSections.splice(index, 1);
    newSections.splice(targetIndex, 0, moved);

    // Re-index sort_order
    const updatedWithOrder = newSections.map((s, idx) => ({ ...s, sort_order: idx }));
    setSections(updatedWithOrder);
    setSavingOrder(true);
    setError(null);

    try {
      const payload = {
        items: updatedWithOrder.map((s) => ({ id: s.id, sort_order: s.sort_order })),
      };
      const res = await fetch("/api/v1/admin/sections/reorder", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error("Failed to save reordered sections");
      setStatusMessage("Section order saved to draft revision");
      setTimeout(() => setStatusMessage(null), 3000);
      if (onSaved) onSaved();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Error reordering sections");
      await fetchSections(); // rollback
    } finally {
      setSavingOrder(false);
    }
  };

  const openEditModal = (sec: Section) => {
    setEditingSection({ ...sec });
    setIsModalOpen(true);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSection) return;

    setSavingEdit(true);
    setError(null);
    try {
      const res = await fetch(`/api/v1/admin/sections/${editingSection.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          title: editingSection.title,
          subtitle: editingSection.subtitle,
          is_visible: editingSection.is_visible,
          layout_variant: editingSection.layout_variant,
          settings: editingSection.settings,
        }),
      });

      if (!res.ok) throw new Error("Failed to update section");
      const updated = await res.json();
      setSections((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
      setIsModalOpen(false);
      setEditingSection(null);
      setStatusMessage("Section settings updated");
      setTimeout(() => setStatusMessage(null), 3000);
      if (onSaved) onSaved();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Error updating section");
    } finally {
      setSavingEdit(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-gray-400">
        <Loader2 className="w-6 h-6 animate-spin text-blue-500 mr-2" />
        <span>Loading section registry...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-gray-800">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <Layers className="w-5 h-5 text-blue-400" />
            Section Registry & Modular Layout
          </h2>
          <p className="text-xs text-gray-400 mt-1">
            Toggle visibility, rearrange section order, and customize presentation layouts with zero redeployments.
          </p>
        </div>
        {statusMessage && (
          <div className="inline-flex items-center space-x-2 px-3 py-1.5 rounded-lg bg-emerald-950/60 border border-emerald-800 text-emerald-300 text-xs font-medium">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>{statusMessage}</span>
          </div>
        )}
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-rose-950/40 border border-rose-800 text-rose-300 text-xs">
          {error}
        </div>
      )}

      {/* Sections Table / Cards */}
      <div className="space-y-3">
        {sections.map((sec, index) => {
          const meta = SECTION_LABELS[sec.section_type] || {
            label: sec.title,
            desc: "Custom content section",
          };

          return (
            <div
              key={sec.id}
              className={`p-4 rounded-xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                sec.is_visible
                  ? "bg-gray-900/40 border-gray-800 hover:border-gray-700"
                  : "bg-gray-950/40 border-gray-900 opacity-60"
              }`}
            >
              <div className="flex items-center space-x-4">
                {/* Reorder Buttons */}
                <div className="flex flex-col space-y-1">
                  <button
                    onClick={() => handleMove(index, "up")}
                    disabled={index === 0 || savingOrder}
                    className="p-1 rounded bg-gray-800/60 hover:bg-gray-700 text-gray-400 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed"
                    title="Move Up"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => handleMove(index, "down")}
                    disabled={index === sections.length - 1 || savingOrder}
                    className="p-1 rounded bg-gray-800/60 hover:bg-gray-700 text-gray-400 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed"
                    title="Move Down"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Section Index & Type Badge */}
                <div className="w-8 h-8 rounded-lg bg-blue-600/10 border border-blue-500/20 text-blue-400 font-mono text-xs font-bold flex items-center justify-center shrink-0">
                  #{index + 1}
                </div>

                {/* Info */}
                <div>
                  <div className="flex items-center space-x-2">
                    <h4 className="text-sm font-bold text-white">{sec.title}</h4>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-gray-800 text-gray-300 border border-gray-700 uppercase">
                      {sec.section_type}
                    </span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-indigo-950/60 text-indigo-300 border border-indigo-800/60">
                      layout: {sec.layout_variant}
                    </span>
                  </div>
                  <p className="text-xs text-gray-400 mt-0.5">{sec.subtitle || meta.desc}</p>
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center space-x-3 self-end sm:self-center">
                {/* Visibility Toggle Button */}
                <button
                  onClick={() => handleToggleVisibility(sec)}
                  className={`inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                    sec.is_visible
                      ? "bg-emerald-950/50 border-emerald-800 text-emerald-300 hover:bg-emerald-900/60"
                      : "bg-gray-800/60 border-gray-700 text-gray-400 hover:bg-gray-800"
                  }`}
                >
                  {sec.is_visible ? (
                    <>
                      <Eye className="w-3.5 h-3.5" />
                      <span>Visible</span>
                    </>
                  ) : (
                    <>
                      <EyeOff className="w-3.5 h-3.5" />
                      <span>Hidden</span>
                    </>
                  )}
                </button>

                {/* Edit Button */}
                <button
                  onClick={() => openEditModal(sec)}
                  className="p-1.5 rounded-lg bg-gray-800/80 hover:bg-gray-700 text-gray-300 hover:text-white transition-colors"
                  title="Configure Section"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Edit Section Modal */}
      {isModalOpen && editingSection && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#101725] border border-gray-800 rounded-2xl w-full max-w-lg p-6 shadow-2xl relative">
            <h3 className="text-base font-bold text-white mb-4 flex items-center gap-2">
              <LayoutGrid className="w-4 h-4 text-blue-400" />
              <span>Configure Section: {editingSection.section_type.toUpperCase()}</span>
            </h3>

            <form onSubmit={handleSaveEdit} className="space-y-4 text-xs">
              <div>
                <label className="block text-gray-400 font-medium mb-1">Display Title *</label>
                <input
                  type="text"
                  required
                  value={editingSection.title}
                  onChange={(e) =>
                    setEditingSection({ ...editingSection, title: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-lg bg-gray-900 border border-gray-800 text-white focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-gray-400 font-medium mb-1">
                  Subtitle / Section Caption (optional)
                </label>
                <input
                  type="text"
                  value={editingSection.subtitle || ""}
                  onChange={(e) =>
                    setEditingSection({ ...editingSection, subtitle: e.target.value })
                  }
                  placeholder="e.g. Architecting enterprise systems and high-throughput pipelines"
                  className="w-full px-3 py-2 rounded-lg bg-gray-900 border border-gray-800 text-white focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-gray-400 font-medium mb-1">Presentation Layout Variant</label>
                <div className="grid grid-cols-2 gap-2 mt-1">
                  {LAYOUT_VARIANTS.map((v) => (
                    <button
                      type="button"
                      key={v.id}
                      onClick={() =>
                        setEditingSection({ ...editingSection, layout_variant: v.id })
                      }
                      className={`p-2.5 rounded-lg border text-left transition-all ${
                        editingSection.layout_variant === v.id
                          ? "bg-blue-600/20 border-blue-500 text-white"
                          : "bg-gray-900/60 border-gray-800 text-gray-400 hover:border-gray-700"
                      }`}
                    >
                      <div className="font-semibold text-xs text-white">{v.name}</div>
                      <div className="text-[10px] text-gray-400 mt-0.5">{v.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center space-x-2 pt-2">
                <input
                  type="checkbox"
                  id="modal-visible-check"
                  checked={editingSection.is_visible}
                  onChange={(e) =>
                    setEditingSection({ ...editingSection, is_visible: e.target.checked })
                  }
                  className="rounded bg-gray-900 border-gray-700 text-blue-600 focus:ring-0"
                />
                <label htmlFor="modal-visible-check" className="text-gray-300 font-medium cursor-pointer">
                  Display this section on public portfolio
                </label>
              </div>

              <div className="flex items-center justify-end space-x-2 pt-4 border-t border-gray-800">
                <button
                  type="button"
                  onClick={() => {
                    setIsModalOpen(false);
                    setEditingSection(null);
                  }}
                  className="px-3 py-2 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-300 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold shadow-md shadow-blue-600/30 disabled:opacity-50"
                >
                  {savingEdit ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <span>Apply Changes</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
