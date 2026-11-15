import React, { useEffect, useState } from "react";
import { Plus, Trash2, Edit2, Loader2, Briefcase, Calendar, MapPin } from "lucide-react";
import { DeleteConfirmModal } from "../../../components/admin/DeleteConfirmModal";

interface Experience {
  id: string;
  role: string;
  company: string;
  company_url?: string;
  location?: string;
  start_date: string;
  end_date?: string;
  is_current: boolean;
  description_markdown?: string;
  highlights: string[];
  sort_order: number;
}

export function formatMonthYear(dateStr?: string): string {
  if (!dateStr) return "";
  const parts = dateStr.split("-");
  if (parts.length >= 2) {
    const year = parts[0];
    const monthIndex = parseInt(parts[1], 10) - 1;
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    if (monthIndex >= 0 && monthIndex < 12) {
      return `${months[monthIndex]} ${year}`;
    }
  }
  return dateStr;
}

export function calculateExperienceDuration(startDateStr?: string, endDateStr?: string, isCurrent?: boolean): string {
  if (!startDateStr) return "";
  const startParts = startDateStr.split("-").map(Number);
  const startYear = startParts[0];
  const startMonth = startParts[1] || 1;

  let endYear: number;
  let endMonth: number;

  if (isCurrent || !endDateStr) {
    const now = new Date();
    endYear = now.getFullYear();
    endMonth = now.getMonth() + 1;
  } else {
    const endParts = endDateStr.split("-").map(Number);
    endYear = endParts[0];
    endMonth = endParts[1] || 1;
  }

  let totalMonths = (endYear - startYear) * 12 + (endMonth - startMonth) + 1;
  if (totalMonths < 1) totalMonths = 1;

  const years = Math.floor(totalMonths / 12);
  const months = totalMonths % 12;

  const parts: string[] = [];
  if (years > 0) parts.push(`${years} ${years === 1 ? "yr" : "yrs"}`);
  if (months > 0) parts.push(`${months} ${months === 1 ? "mo" : "mos"}`);

  return parts.length > 0 ? parts.join(" ") : "1 mo";
}

export function calculateExperienceDurationFull(startDateStr?: string, endDateStr?: string, isCurrent?: boolean): string {
  if (!startDateStr) return "";
  const startParts = startDateStr.split("-").map(Number);
  const startYear = startParts[0];
  const startMonth = startParts[1] || 1;

  let endYear: number;
  let endMonth: number;

  if (isCurrent || !endDateStr) {
    const now = new Date();
    endYear = now.getFullYear();
    endMonth = now.getMonth() + 1;
  } else {
    const endParts = endDateStr.split("-").map(Number);
    endYear = endParts[0];
    endMonth = endParts[1] || 1;
  }

  let totalMonths = (endYear - startYear) * 12 + (endMonth - startMonth) + 1;
  if (totalMonths < 1) totalMonths = 1;

  const years = Math.floor(totalMonths / 12);
  const months = totalMonths % 12;

  const parts: string[] = [];
  if (years > 0) parts.push(`${years} ${years === 1 ? "year" : "years"}`);
  if (months > 0) parts.push(`${months} ${months === 1 ? "month" : "months"}`);

  return parts.length > 0 ? parts.join(" ") : "1 month";
}

export function ExperienceTab({ onSaved }: { onSaved?: () => void }) {
  const [experiences, setExperiences] = useState<Experience[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingExp, setEditingExp] = useState<Partial<Experience> | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);
  const [bulletInput, setBulletInput] = useState("");
  const [error, setError] = useState<string | null>(null);

  const fetchExperiences = async () => {
    try {
      const res = await fetch("/api/v1/admin/experiences", { credentials: "include" });
      if (!res.ok) throw new Error("Failed to load experiences");
      const data = await res.json();
      setExperiences(data);
      setLoading(false);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Error fetching experience");
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchExperiences();
  }, []);

  const openNewModal = () => {
    setEditingExp({
      role: "",
      company: "",
      location: "",
      start_date: new Date().toISOString().split("T")[0],
      is_current: false,
      highlights: [],
      sort_order: experiences.length,
    });
    setBulletInput("");
    setIsModalOpen(true);
    setError(null);
  };

  const openEditModal = (exp: Experience) => {
    setEditingExp({ ...exp });
    setBulletInput("");
    setIsModalOpen(true);
    setError(null);
  };

  const addHighlight = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && bulletInput.trim()) {
      e.preventDefault();
      const current = editingExp?.highlights || [];
      setEditingExp({ ...editingExp, highlights: [...current, bulletInput.trim()] });
      setBulletInput("");
    }
  };

  const removeHighlight = (index: number) => {
    const current = editingExp?.highlights || [];
    setEditingExp({ ...editingExp, highlights: current.filter((_, i) => i !== index) });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingExp) return;

    setSaving(true);
    setError(null);

    const isEdit = Boolean(editingExp.id);
    const url = isEdit ? `/api/v1/admin/experiences/${editingExp.id}` : "/api/v1/admin/experiences";
    const method = isEdit ? "PUT" : "POST";

    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editingExp),
        credentials: "include",
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.detail || "Failed to save experience");
      }

      await fetchExperiences();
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
      const res = await fetch(`/api/v1/admin/experiences/${deleteTarget.id}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to delete experience");
      await fetchExperiences();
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
          <h2 className="text-xl font-bold text-white tracking-tight">Work Experience</h2>
          <p className="text-xs text-gray-400 mt-1">
            Track professional appointments, research internships, engineering roles, and achievements
          </p>
        </div>
        <button
          onClick={openNewModal}
          className="inline-flex items-center space-x-2 px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-medium text-xs shadow-md shadow-blue-600/30 transition-all cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>New Experience</span>
        </button>
      </div>

      {loading ? (
        <div className="p-12 text-center text-gray-500 flex justify-center items-center">
          <Loader2 className="w-6 h-6 animate-spin text-blue-500 mr-2" />
          <span>Loading career history...</span>
        </div>
      ) : experiences.length === 0 ? (
        <div className="p-12 text-center rounded-2xl bg-gray-900/30 border border-gray-800/80">
          <Briefcase className="w-10 h-10 text-gray-600 mx-auto mb-3" />
          <h3 className="text-sm font-semibold text-white">No experience entries recorded</h3>
          <p className="text-xs text-gray-400 mt-1 max-w-sm mx-auto">
            Click "New Experience" to document your research roles, internships, or engineering positions.
          </p>
          <button
            onClick={openNewModal}
            className="mt-4 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium"
          >
            Add Career Milestone
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {experiences.map((exp) => (
            <div
              key={exp.id}
              className="p-5 rounded-xl bg-gray-900/40 border border-gray-800 hover:border-gray-700 transition-all flex flex-col md:flex-row justify-between gap-4"
            >
              <div className="space-y-2 flex-1">
                <div className="flex items-center gap-3">
                  <h3 className="font-semibold text-white text-base">{exp.role}</h3>
                  <span className="text-xs font-medium text-blue-400 bg-blue-950/60 border border-blue-900/50 px-2 py-0.5 rounded">
                    {exp.company}
                  </span>
                  {exp.is_current && (
                    <span className="text-[10px] font-mono text-emerald-400 bg-emerald-950/60 border border-emerald-900/50 px-2 py-0.5 rounded">
                      Current
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-4 text-xs text-gray-400 font-mono">
                  <span className="flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-gray-500" />
                    <span>
                      {formatMonthYear(exp.start_date)} — {exp.is_current ? "Present" : formatMonthYear(exp.end_date)}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-blue-950/60 border border-blue-800/60 text-blue-300 text-[10px]">
                      {calculateExperienceDuration(exp.start_date, exp.end_date, exp.is_current)}
                    </span>
                  </span>
                  {exp.location && (
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-gray-500" />
                      <span>{exp.location}</span>
                    </span>
                  )}
                </div>

                {exp.highlights && exp.highlights.length > 0 && (
                  <ul className="mt-3 space-y-1 text-xs text-gray-300 list-disc list-inside">
                    {exp.highlights.map((h, i) => (
                      <li key={i}>{h}</li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="flex items-start space-x-1 shrink-0">
                <button
                  onClick={() => openEditModal(exp)}
                  className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800"
                >
                  <Edit2 className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setDeleteTarget({ id: exp.id, name: `${exp.role} at ${exp.company}` })}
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
      {isModalOpen && editingExp && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-xl bg-gray-900 border border-gray-800 rounded-2xl shadow-2xl p-6 overflow-y-auto max-h-[90vh]">
            <h3 className="text-base font-bold text-white mb-4">
              {editingExp.id ? "Edit Experience" : "Add Experience"}
            </h3>

            {error && (
              <div className="mb-4 p-3 rounded-lg bg-rose-950/40 border border-rose-800/50 text-rose-300 text-xs">
                {error}
              </div>
            )}

            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1">Role / Position *</label>
                  <input
                    type="text"
                    required
                    value={editingExp.role || ""}
                    onChange={(e) => setEditingExp({ ...editingExp, role: e.target.value })}
                    placeholder="e.g. AI Research Intern"
                    className="w-full px-3 py-2 rounded-lg bg-gray-950 border border-gray-800 text-white text-xs outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1">Company / Organization *</label>
                  <input
                    type="text"
                    required
                    value={editingExp.company || ""}
                    onChange={(e) => setEditingExp({ ...editingExp, company: e.target.value })}
                    placeholder="e.g. Tech Innovations Lab"
                    className="w-full px-3 py-2 rounded-lg bg-gray-950 border border-gray-800 text-white text-xs outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1">Start Month & Year *</label>
                  <input
                    type="month"
                    required
                    value={editingExp.start_date ? editingExp.start_date.slice(0, 7) : ""}
                    onChange={(e) =>
                      setEditingExp({
                        ...editingExp,
                        start_date: e.target.value ? `${e.target.value}-01` : "",
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg bg-gray-950 border border-gray-800 text-white text-xs outline-none focus:border-blue-500 font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1">End Month & Year</label>
                  <input
                    type="month"
                    disabled={editingExp.is_current}
                    value={editingExp.end_date ? editingExp.end_date.slice(0, 7) : ""}
                    onChange={(e) =>
                      setEditingExp({
                        ...editingExp,
                        end_date: e.target.value ? `${e.target.value}-01` : "",
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg bg-gray-950 border border-gray-800 text-white text-xs outline-none focus:border-blue-500 font-mono disabled:opacity-30"
                  />
                </div>

                <div className="flex items-center pt-5">
                  <input
                    type="checkbox"
                    id="is_current"
                    checked={editingExp.is_current || false}
                    onChange={(e) =>
                      setEditingExp({
                        ...editingExp,
                        is_current: e.target.checked,
                        end_date: e.target.checked ? undefined : editingExp.end_date,
                      })
                    }
                    className="rounded bg-gray-950 border-gray-800 text-blue-600 focus:ring-0 mr-2"
                  />
                  <label htmlFor="is_current" className="text-xs text-gray-300 font-medium cursor-pointer">
                    Current Role
                  </label>
                </div>
              </div>

              {editingExp.start_date && (
                <div className="p-3 rounded-lg bg-blue-950/30 border border-blue-900/40 text-blue-300 text-xs flex items-center justify-between">
                  <span className="text-gray-400">Total Calculated Duration:</span>
                  <span className="font-semibold font-mono text-blue-400">
                    {calculateExperienceDurationFull(editingExp.start_date, editingExp.end_date, editingExp.is_current)}
                  </span>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1">Location</label>
                <input
                  type="text"
                  value={editingExp.location || ""}
                  onChange={(e) => setEditingExp({ ...editingExp, location: e.target.value })}
                  placeholder="e.g. Remote / Dhaka, Bangladesh"
                  className="w-full px-3 py-2 rounded-lg bg-gray-950 border border-gray-800 text-white text-xs outline-none focus:border-blue-500"
                />
              </div>

              {/* Highlights */}
              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1">
                  Bullet Highlights (Type and press Enter)
                </label>
                <input
                  type="text"
                  value={bulletInput}
                  onChange={(e) => setBulletInput(e.target.value)}
                  onKeyDown={addHighlight}
                  placeholder="e.g. Developed scalable neural architecture improving accuracy by 14%"
                  className="w-full px-3 py-2 rounded-lg bg-gray-950 border border-gray-800 text-white text-xs outline-none focus:border-blue-500"
                />
                <div className="mt-2 space-y-1.5">
                  {(editingExp.highlights || []).map((bullet, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between p-2 rounded bg-gray-950 border border-gray-800 text-xs text-gray-300"
                    >
                      <span>• {bullet}</span>
                      <button
                        type="button"
                        onClick={() => removeHighlight(idx)}
                        className="text-gray-500 hover:text-rose-400"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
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
                  <span>{saving ? "Saving..." : "Save Milestone"}</span>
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
