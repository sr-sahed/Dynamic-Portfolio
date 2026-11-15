import React, { useEffect, useState } from "react";
import { Plus, Trash2, Edit2, Loader2, Cpu } from "lucide-react";
import { DeleteConfirmModal } from "../../../components/admin/DeleteConfirmModal";

interface Skill {
  id: string;
  name: string;
  category: string;
  proficiency_percent?: number;
  short_note?: string;
  icon_name?: string;
  sort_order: number;
  is_featured: boolean;
}

export function SkillsTab({ onSaved }: { onSaved?: () => void }) {
  const [skills, setSkills] = useState<Skill[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingSkill, setEditingSkill] = useState<Partial<Skill> | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const fetchSkills = async () => {
    try {
      const res = await fetch("/api/v1/admin/skills", { credentials: "include" });
      if (!res.ok) throw new Error("Failed to load skills");
      const data = await res.json();
      setSkills(data);
      setLoading(false);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Error fetching skills");
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSkills();
  }, []);

  const openNewModal = () => {
    setEditingSkill({
      name: "",
      category: "Languages",
      proficiency_percent: 85,
      is_featured: false,
      sort_order: skills.length,
    });
    setIsModalOpen(true);
    setError(null);
  };

  const openEditModal = (skill: Skill) => {
    setEditingSkill({ ...skill });
    setIsModalOpen(true);
    setError(null);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSkill) return;

    setSaving(true);
    setError(null);

    const isEdit = Boolean(editingSkill.id);
    const url = isEdit ? `/api/v1/admin/skills/${editingSkill.id}` : "/api/v1/admin/skills";
    const method = isEdit ? "PUT" : "POST";

    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editingSkill),
        credentials: "include",
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.detail || "Failed to save skill");
      }

      await fetchSkills();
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
      const res = await fetch(`/api/v1/admin/skills/${deleteTarget.id}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to delete skill");
      await fetchSkills();
      setDeleteTarget(null);
      if (onSaved) onSaved();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Delete failed");
    } finally {
      setDeleting(false);
    }
  };

  // Group by category
  const categories = Array.from(new Set(skills.map((s) => s.category || "General")));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-5 border-b border-gray-800">
        <div>
          <h2 className="text-xl font-bold text-white tracking-tight">Skills & Tech Stack</h2>
          <p className="text-xs text-gray-400 mt-1">
            Organize programming languages, libraries, frameworks, tools, and proficiencies
          </p>
        </div>
        <button
          onClick={openNewModal}
          className="inline-flex items-center space-x-2 px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-medium text-xs shadow-md shadow-blue-600/30 transition-all cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>New Skill</span>
        </button>
      </div>

      {loading ? (
        <div className="p-12 text-center text-gray-500 flex justify-center items-center">
          <Loader2 className="w-6 h-6 animate-spin text-blue-500 mr-2" />
          <span>Loading skills...</span>
        </div>
      ) : skills.length === 0 ? (
        <div className="p-12 text-center rounded-2xl bg-gray-900/30 border border-gray-800/80">
          <Cpu className="w-10 h-10 text-gray-600 mx-auto mb-3" />
          <h3 className="text-sm font-semibold text-white">No skills configured yet</h3>
          <p className="text-xs text-gray-400 mt-1 max-w-sm mx-auto">
            Add your core technologies such as Python, PyTorch, React, TypeScript, and Docker.
          </p>
          <button
            onClick={openNewModal}
            className="mt-4 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium"
          >
            Add Your First Skill
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {categories.map((category) => {
            const catSkills = skills.filter((s) => s.category === category);
            return (
              <div key={category} className="p-5 rounded-xl bg-gray-900/30 border border-gray-800/80">
                <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-blue-400 mb-4">
                  {category} ({catSkills.length})
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {catSkills.map((skill) => (
                    <div
                      key={skill.id}
                      className="p-3.5 rounded-lg bg-gray-950/70 border border-gray-800 flex items-center justify-between"
                    >
                      <div className="flex-1 pr-3">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-white">{skill.name}</span>
                          {skill.proficiency_percent && (
                            <span className="text-[10px] font-mono text-gray-400">
                              {skill.proficiency_percent}%
                            </span>
                          )}
                        </div>
                        {skill.short_note && (
                          <p className="text-[11px] text-gray-400 font-mono mt-0.5">{skill.short_note}</p>
                        )}
                        {skill.proficiency_percent && (
                          <div className="w-full bg-gray-900 h-1 rounded-full mt-2 overflow-hidden">
                            <div
                              className="bg-blue-500 h-full rounded-full transition-all"
                              style={{ width: `${skill.proficiency_percent}%` }}
                            />
                          </div>
                        )}
                      </div>

                      <div className="flex items-center space-x-1 shrink-0">
                        <button
                          onClick={() => openEditModal(skill)}
                          className="p-1 rounded text-gray-400 hover:text-white hover:bg-gray-800"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setDeleteTarget({ id: skill.id, name: skill.name })}
                          className="p-1 rounded text-gray-400 hover:text-rose-400 hover:bg-rose-950/20"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal */}
      {isModalOpen && editingSkill && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-gray-900 border border-gray-800 rounded-2xl shadow-2xl p-6">
            <h3 className="text-base font-bold text-white mb-4">
              {editingSkill.id ? "Edit Skill" : "Add New Skill"}
            </h3>

            {error && (
              <div className="mb-4 p-3 rounded-lg bg-rose-950/40 border border-rose-800/50 text-rose-300 text-xs">
                {error}
              </div>
            )}

            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1">Skill Name *</label>
                <input
                  type="text"
                  required
                  value={editingSkill.name || ""}
                  onChange={(e) => setEditingSkill({ ...editingSkill, name: e.target.value })}
                  placeholder="e.g. PyTorch, TypeScript, Docker"
                  className="w-full px-3 py-2 rounded-lg bg-gray-950 border border-gray-800 text-white text-xs outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1">Category *</label>
                <input
                  type="text"
                  required
                  value={editingSkill.category || ""}
                  onChange={(e) => setEditingSkill({ ...editingSkill, category: e.target.value })}
                  placeholder="e.g. Languages, AI & ML, Backend, DevOps"
                  className="w-full px-3 py-2 rounded-lg bg-gray-950 border border-gray-800 text-white text-xs outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1">
                  Short Note (optional)
                </label>
                <input
                  type="text"
                  value={editingSkill.short_note || ""}
                  onChange={(e) => setEditingSkill({ ...editingSkill, short_note: e.target.value })}
                  placeholder="e.g. Distributed consensus, Raft, asyncio"
                  className="w-full px-3 py-2 rounded-lg bg-gray-950 border border-gray-800 text-white text-xs outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1">
                  Proficiency Level ({editingSkill.proficiency_percent || 80}%)
                </label>
                <input
                  type="range"
                  min="1"
                  max="100"
                  value={editingSkill.proficiency_percent || 80}
                  onChange={(e) =>
                    setEditingSkill({ ...editingSkill, proficiency_percent: parseInt(e.target.value, 10) })
                  }
                  className="w-full accent-blue-500 cursor-pointer"
                />
              </div>

              <div className="flex items-center space-x-2 pt-2">
                <input
                  type="checkbox"
                  id="skill_featured"
                  checked={editingSkill.is_featured || false}
                  onChange={(e) => setEditingSkill({ ...editingSkill, is_featured: e.target.checked })}
                  className="rounded bg-gray-950 border-gray-800 text-blue-600 focus:ring-0"
                />
                <label htmlFor="skill_featured" className="text-xs text-gray-300 font-medium cursor-pointer">
                  Feature prominently on welcome overview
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
                  <span>{saving ? "Saving..." : "Save Skill"}</span>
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
