import React, { useEffect, useState } from "react";
import { Plus, Trash2, Edit2, Loader2, GraduationCap, Calendar } from "lucide-react";
import { DeleteConfirmModal } from "../../../components/admin/DeleteConfirmModal";

interface Education {
  id: string;
  institution: string;
  degree: string;
  field_of_study?: string;
  start_year?: number | null;
  end_year?: number | null;
  start_date?: string | null;
  end_date?: string | null;
  is_current: boolean;
  grade_or_gpa?: string;
  description_markdown?: string;
  sort_order: number;
}

export function EducationTab({ onSaved }: { onSaved?: () => void }) {
  const [educations, setEducations] = useState<Education[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingEdu, setEditingEdu] = useState<Partial<Education> | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const fetchEducations = async () => {
    try {
      const res = await fetch("/api/v1/admin/educations", { credentials: "include" });
      if (!res.ok) throw new Error("Failed to load educations");
      const data = await res.json();
      setEducations(data);
      setLoading(false);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Error fetching educations");
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEducations();
  }, []);

  const openNewModal = () => {
    const curYear = new Date().getFullYear();
    setEditingEdu({
      institution: "",
      degree: "B.Sc. in Computer Science & Engineering",
      field_of_study: "Computer Science",
      start_year: undefined,
      end_year: curYear,
      is_current: false,
      sort_order: educations.length,
    });
    setIsModalOpen(true);
    setError(null);
  };

  const openEditModal = (edu: Education) => {
    // Derive start_year / end_year if not set
    const sYear = edu.start_year ?? (edu.start_date ? parseInt(edu.start_date.split("-")[0], 10) : undefined);
    const eYear = edu.end_year ?? (edu.end_date ? parseInt(edu.end_date.split("-")[0], 10) : undefined);
    setEditingEdu({
      ...edu,
      start_year: sYear,
      end_year: eYear,
    });
    setIsModalOpen(true);
    setError(null);
  };

  const formatEduYears = (edu: Education) => {
    const sYear = edu.start_year || (edu.start_date ? edu.start_date.split("-")[0] : null);
    const eYear = edu.end_year || (edu.end_date ? edu.end_date.split("-")[0] : null);

    if (edu.is_current) {
      return sYear ? `${sYear} — Present (Currently Studying)` : "Currently Studying";
    }
    if (sYear && eYear) {
      return `${sYear} — ${eYear}`;
    }
    if (eYear) return `${eYear}`;
    if (sYear) return `${sYear}`;
    return "Year not specified";
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEdu) return;

    if (!editingEdu.is_current && !editingEdu.end_year) {
      setError("Please specify the completion / graduation year.");
      return;
    }

    setSaving(true);
    setError(null);

    const isEdit = Boolean(editingEdu.id);
    const url = isEdit ? `/api/v1/admin/educations/${editingEdu.id}` : "/api/v1/admin/educations";
    const method = isEdit ? "PUT" : "POST";

    const payload = {
      ...editingEdu,
      start_year: editingEdu.start_year ? Number(editingEdu.start_year) : null,
      end_year: editingEdu.is_current ? null : (editingEdu.end_year ? Number(editingEdu.end_year) : null),
      start_date: editingEdu.start_year ? `${editingEdu.start_year}-01-01` : null,
      end_date: (!editingEdu.is_current && editingEdu.end_year) ? `${editingEdu.end_year}-12-31` : null,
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
        throw new Error(errData.detail || "Failed to save education");
      }

      await fetchEducations();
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
      const res = await fetch(`/api/v1/admin/educations/${deleteTarget.id}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to delete education");
      await fetchEducations();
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
          <h2 className="text-xl font-bold text-white tracking-tight">Academic Education</h2>
          <p className="text-xs text-gray-400 mt-1">
            Manage your degrees, university affiliations, coursework, GPA, and honors with year intervals
          </p>
        </div>
        <button
          onClick={openNewModal}
          className="inline-flex items-center space-x-2 px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-medium text-xs shadow-md shadow-blue-600/30 transition-all cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>New Education</span>
        </button>
      </div>

      {loading ? (
        <div className="p-12 text-center text-gray-500 flex justify-center items-center">
          <Loader2 className="w-6 h-6 animate-spin text-blue-500 mr-2" />
          <span>Loading academic records...</span>
        </div>
      ) : educations.length === 0 ? (
        <div className="p-12 text-center rounded-2xl bg-gray-900/30 border border-gray-800/80">
          <GraduationCap className="w-10 h-10 text-gray-600 mx-auto mb-3" />
          <h3 className="text-sm font-semibold text-white">No education records added</h3>
          <p className="text-xs text-gray-400 mt-1 max-w-sm mx-auto">
            Click "New Education" to add your university degree, college details, or scholarly milestones.
          </p>
          <button
            onClick={openNewModal}
            className="mt-4 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium"
          >
            Add Degree Record
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {educations.map((edu) => (
            <div
              key={edu.id}
              className="p-5 rounded-xl bg-gray-900/40 border border-gray-800 hover:border-gray-700 transition-all flex flex-col md:flex-row justify-between gap-4"
            >
              <div className="space-y-2 flex-1">
                <div className="flex items-center gap-3">
                  <h3 className="font-semibold text-white text-base">{edu.degree}</h3>
                  {edu.grade_or_gpa && (
                    <span className="text-xs font-mono text-emerald-400 bg-emerald-950/60 border border-emerald-900/50 px-2 py-0.5 rounded">
                      GPA: {edu.grade_or_gpa}
                    </span>
                  )}
                  {edu.is_current && (
                    <span className="text-[10px] font-mono text-cyan-400 bg-cyan-950/60 border border-cyan-800/60 px-2 py-0.5 rounded font-semibold">
                      Currently Studying
                    </span>
                  )}
                </div>

                <div className="text-xs text-gray-300 font-medium">
                  {edu.institution} {edu.field_of_study ? `• ${edu.field_of_study}` : ""}
                </div>

                <div className="flex items-center gap-2 text-xs text-gray-400 font-mono">
                  <Calendar className="w-3.5 h-3.5 text-blue-400" />
                  <span>{formatEduYears(edu)}</span>
                </div>
              </div>

              <div className="flex items-start space-x-1 shrink-0">
                <button
                  onClick={() => openEditModal(edu)}
                  className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800"
                >
                  <Edit2 className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setDeleteTarget({ id: edu.id, name: `${edu.degree} (${edu.institution})` })}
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
      {isModalOpen && editingEdu && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-gray-900 border border-gray-800 rounded-2xl shadow-2xl p-6">
            <h3 className="text-base font-bold text-white mb-4">
              {editingEdu.id ? "Edit Education Record" : "Add Education Record"}
            </h3>

            {error && (
              <div className="mb-4 p-3 rounded-lg bg-rose-950/40 border border-rose-800/50 text-rose-300 text-xs">
                {error}
              </div>
            )}

            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1">Degree *</label>
                <input
                  type="text"
                  required
                  value={editingEdu.degree || ""}
                  onChange={(e) => setEditingEdu({ ...editingEdu, degree: e.target.value })}
                  placeholder="e.g. B.Sc. in Computer Science"
                  className="w-full px-3 py-2 rounded-lg bg-gray-950 border border-gray-800 text-white text-xs outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1">Institution *</label>
                <input
                  type="text"
                  required
                  value={editingEdu.institution || ""}
                  onChange={(e) => setEditingEdu({ ...editingEdu, institution: e.target.value })}
                  placeholder="e.g. University Name"
                  className="w-full px-3 py-2 rounded-lg bg-gray-950 border border-gray-800 text-white text-xs outline-none focus:border-blue-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1">Field of Study</label>
                  <input
                    type="text"
                    value={editingEdu.field_of_study || ""}
                    onChange={(e) => setEditingEdu({ ...editingEdu, field_of_study: e.target.value })}
                    placeholder="e.g. Artificial Intelligence"
                    className="w-full px-3 py-2 rounded-lg bg-gray-950 border border-gray-800 text-white text-xs outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1">Grade / GPA</label>
                  <input
                    type="text"
                    value={editingEdu.grade_or_gpa || ""}
                    onChange={(e) => setEditingEdu({ ...editingEdu, grade_or_gpa: e.target.value })}
                    placeholder="e.g. 3.90 / 4.00"
                    className="w-full px-3 py-2 rounded-lg bg-gray-950 border border-gray-800 text-white text-xs outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div className="p-3.5 bg-gray-950/60 rounded-xl border border-gray-800/80 space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-medium text-gray-300">Status</label>
                  <label className="inline-flex items-center space-x-2 cursor-pointer">
                    <input
                      type="checkbox"
                      id="edu_current"
                      checked={editingEdu.is_current || false}
                      onChange={(e) =>
                        setEditingEdu({
                          ...editingEdu,
                          is_current: e.target.checked,
                          end_year: e.target.checked ? undefined : editingEdu.end_year,
                        })
                      }
                      className="rounded bg-gray-900 border-gray-700 text-blue-600 focus:ring-0"
                    />
                    <span className="text-xs text-blue-400 font-semibold">Currently Studying</span>
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                  <div>
                    <label className="block text-xs font-medium text-gray-400 mb-1">
                      Start Year <span className="text-gray-500 font-normal">(Optional)</span>
                    </label>
                    <input
                      type="number"
                      min="1950"
                      max="2099"
                      value={editingEdu.start_year ?? ""}
                      onChange={(e) =>
                        setEditingEdu({
                          ...editingEdu,
                          start_year: e.target.value ? parseInt(e.target.value, 10) : undefined,
                        })
                      }
                      placeholder="Optional (e.g. 2020)"
                      className="w-full px-3 py-2 rounded-lg bg-gray-900 border border-gray-800 text-white text-xs outline-none focus:border-blue-500 font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-gray-400 mb-1">
                      End / Graduation Year {editingEdu.is_current ? <span className="text-gray-500 font-normal">(Present)</span> : "*"}
                    </label>
                    <input
                      type="number"
                      min="1950"
                      max="2099"
                      disabled={editingEdu.is_current}
                      required={!editingEdu.is_current}
                      value={editingEdu.is_current ? "" : (editingEdu.end_year ?? "")}
                      onChange={(e) =>
                        setEditingEdu({
                          ...editingEdu,
                          end_year: e.target.value ? parseInt(e.target.value, 10) : undefined,
                        })
                      }
                      placeholder={editingEdu.is_current ? "Present / In Progress" : "e.g. 2024"}
                      className="w-full px-3 py-2 rounded-lg bg-gray-900 border border-gray-800 text-white text-xs outline-none focus:border-blue-500 disabled:opacity-40 disabled:cursor-not-allowed font-mono"
                    />
                  </div>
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
                  <span>{saving ? "Saving..." : "Save Record"}</span>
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
