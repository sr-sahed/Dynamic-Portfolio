import React, { useEffect, useState } from "react";
import {
  Plus,
  Trash2,
  Edit2,
  ExternalLink,
  Star,
  Loader2,
  FolderGit2,
  Upload,
} from "lucide-react";
import { DeleteConfirmModal } from "../../../components/admin/DeleteConfirmModal";

interface Project {
  id: string;
  slug: string;
  title: string;
  summary: string;
  description_markdown?: string;
  cover_media_id?: string;
  cover_image_url?: string;
  demo_url?: string;
  repo_url?: string;
  tech_stack: string[];
  sort_order: number;
  is_featured: boolean;
}

export function ProjectsTab({ onSaved }: { onSaved?: () => void }) {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingProject, setEditingProject] = useState<Partial<Project> | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);
  const [tagInput, setTagInput] = useState("");
  const [uploadingCover, setUploadingCover] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchProjects = async () => {
    try {
      const res = await fetch("/api/v1/admin/projects", { credentials: "include" });
      if (!res.ok) throw new Error("Failed to load projects");
      const data = await res.json();
      setProjects(data);
      setLoading(false);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Error fetching projects");
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProjects();
  }, []);

  const openNewModal = () => {
    setEditingProject({
      title: "",
      slug: "",
      summary: "",
      description_markdown: "",
      tech_stack: [],
      is_featured: false,
      sort_order: projects.length,
    });
    setTagInput("");
    setIsModalOpen(true);
    setError(null);
  };

  const openEditModal = (proj: Project) => {
    setEditingProject({ ...proj });
    setTagInput("");
    setIsModalOpen(true);
    setError(null);
  };

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingCover(true);
    const formData = new FormData();
    formData.append("file", file);
    formData.append("alt_text", "Project Cover Image");

    try {
      const res = await fetch("/api/v1/admin/media/upload", {
        method: "POST",
        body: formData,
        credentials: "include",
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.detail || "Upload failed");
      }
      const data = await res.json();
      setEditingProject((prev) => ({
        ...prev,
        cover_media_id: data.id,
        cover_image_url: data.url,
      }));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to upload cover");
    } finally {
      setUploadingCover(false);
    }
  };

  const addTechTag = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && tagInput.trim()) {
      e.preventDefault();
      const current = editingProject?.tech_stack || [];
      if (!current.includes(tagInput.trim())) {
        setEditingProject({ ...editingProject, tech_stack: [...current, tagInput.trim()] });
      }
      setTagInput("");
    }
  };

  const removeTechTag = (tag: string) => {
    const current = editingProject?.tech_stack || [];
    setEditingProject({ ...editingProject, tech_stack: current.filter((t) => t !== tag) });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProject) return;

    setSaving(true);
    setError(null);

    const isEdit = Boolean(editingProject.id);
    const url = isEdit ? `/api/v1/admin/projects/${editingProject.id}` : "/api/v1/admin/projects";
    const method = isEdit ? "PUT" : "POST";

    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editingProject),
        credentials: "include",
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.detail || "Failed to save project");
      }

      await fetchProjects();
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
      const res = await fetch(`/api/v1/admin/projects/${deleteTarget.id}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to delete project");
      await fetchProjects();
      setDeleteTarget(null);
      if (onSaved) onSaved();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Deletion failed");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-5 border-b border-gray-800">
        <div>
          <h2 className="text-xl font-bold text-white tracking-tight">Projects & Showcase</h2>
          <p className="text-xs text-gray-400 mt-1">
            Manage your highlighted software projects, repository links, tech tags, and live demos
          </p>
        </div>
        <button
          onClick={openNewModal}
          className="inline-flex items-center space-x-2 px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-medium text-xs shadow-md shadow-blue-600/30 transition-all cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>New Project</span>
        </button>
      </div>

      {loading ? (
        <div className="p-12 text-center text-gray-500 flex justify-center items-center">
          <Loader2 className="w-6 h-6 animate-spin text-blue-500 mr-2" />
          <span>Loading projects...</span>
        </div>
      ) : projects.length === 0 ? (
        <div className="p-12 text-center rounded-2xl bg-gray-900/30 border border-gray-800/80">
          <FolderGit2 className="w-10 h-10 text-gray-600 mx-auto mb-3" />
          <h3 className="text-sm font-semibold text-white">No projects added yet</h3>
          <p className="text-xs text-gray-400 mt-1 max-w-sm mx-auto">
            Click "New Project" to showcase your software engineering work, AI apps, and open-source repos.
          </p>
          <button
            onClick={openNewModal}
            className="mt-4 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium"
          >
            Create Your First Project
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {projects.map((proj) => (
            <div
              key={proj.id}
              className="p-5 rounded-xl bg-gray-900/40 border border-gray-800 hover:border-gray-700 transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold text-white text-sm">{proj.title}</h3>
                    {proj.is_featured && (
                      <span className="p-1 rounded bg-amber-500/10 text-amber-400" title="Featured Project">
                        <Star className="w-3.5 h-3.5 fill-amber-400" />
                      </span>
                    )}
                  </div>
                  <span className="text-[11px] font-mono text-gray-500 bg-gray-950 px-2 py-0.5 rounded border border-gray-800">
                    /{proj.slug}
                  </span>
                </div>

                <p className="text-xs text-gray-400 mt-2 line-clamp-2 leading-relaxed">
                  {proj.summary}
                </p>

                {/* Tech tags */}
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {proj.tech_stack.map((tag) => (
                    <span
                      key={tag}
                      className="text-[10px] font-mono text-blue-300 bg-blue-950/40 border border-blue-900/50 px-2 py-0.5 rounded"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>

              {/* Action buttons */}
              <div className="mt-5 pt-4 border-t border-gray-800/80 flex items-center justify-between">
                <div className="flex items-center space-x-3 text-gray-400">
                  {proj.demo_url && (
                    <a
                      href={proj.demo_url}
                      target="_blank"
                      rel="noreferrer"
                      className="hover:text-blue-400"
                      title="Live Demo"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  )}
                  {proj.repo_url && (
                    <a
                      href={proj.repo_url}
                      target="_blank"
                      rel="noreferrer"
                      className="hover:text-gray-200"
                      title="Repository"
                    >
                      <FolderGit2 className="w-4 h-4" />
                    </a>
                  )}
                </div>

                <div className="flex items-center space-x-1">
                  <button
                    onClick={() => openEditModal(proj)}
                    className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800 transition-colors"
                    title="Edit"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => setDeleteTarget({ id: proj.id, name: proj.title })}
                    className="p-1.5 rounded-lg text-gray-400 hover:text-rose-400 hover:bg-rose-950/20 transition-colors"
                    title="Delete"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create / Edit Modal */}
      {isModalOpen && editingProject && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-xl bg-gray-900 border border-gray-800 rounded-2xl shadow-2xl p-6 overflow-y-auto max-h-[90vh]">
            <h3 className="text-base font-bold text-white mb-4">
              {editingProject.id ? "Edit Project" : "Create New Project"}
            </h3>

            {error && (
              <div className="mb-4 p-3 rounded-lg bg-rose-950/40 border border-rose-800/50 text-rose-300 text-xs">
                {error}
              </div>
            )}

            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1">Title *</label>
                  <input
                    type="text"
                    required
                    value={editingProject.title || ""}
                    onChange={(e) => {
                      const title = e.target.value;
                      const slug = editingProject.id
                        ? editingProject.slug
                        : title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
                      setEditingProject({ ...editingProject, title, slug });
                    }}
                    placeholder="AI Sentinel"
                    className="w-full px-3 py-2 rounded-lg bg-gray-950 border border-gray-800 text-white text-xs outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1">Slug *</label>
                  <input
                    type="text"
                    required
                    value={editingProject.slug || ""}
                    onChange={(e) => setEditingProject({ ...editingProject, slug: e.target.value })}
                    placeholder="ai-sentinel"
                    className="w-full px-3 py-2 rounded-lg bg-gray-950 border border-gray-800 text-white text-xs outline-none focus:border-blue-500 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1">Summary (Short preview) *</label>
                <textarea
                  rows={2}
                  required
                  value={editingProject.summary || ""}
                  onChange={(e) => setEditingProject({ ...editingProject, summary: e.target.value })}
                  placeholder="Real-time intelligent intrusion detection system..."
                  className="w-full px-3 py-2 rounded-lg bg-gray-950 border border-gray-800 text-white text-xs outline-none focus:border-blue-500"
                />
              </div>

              {/* Cover image upload */}
              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1">Cover Image</label>
                <div className="flex items-center space-x-4">
                  {editingProject.cover_image_url && (
                    <img
                      src={editingProject.cover_image_url}
                      alt="Cover"
                      className="w-16 h-12 object-cover rounded-lg border border-gray-800"
                    />
                  )}
                  <label className="inline-flex items-center space-x-2 px-3 py-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 text-xs text-gray-200 cursor-pointer transition-colors border border-gray-700">
                    {uploadingCover ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5 text-blue-400" />}
                    <span>{uploadingCover ? "Uploading..." : "Upload Cover Image"}</span>
                    <input type="file" accept="image/*" onChange={handleCoverUpload} className="hidden" />
                  </label>
                </div>
              </div>

              {/* Tech Stack Tags */}
              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1">
                  Tech Stack (Type and press Enter)
                </label>
                <input
                  type="text"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={addTechTag}
                  placeholder="e.g. PyTorch, FastAPI, React"
                  className="w-full px-3 py-2 rounded-lg bg-gray-950 border border-gray-800 text-white text-xs outline-none focus:border-blue-500"
                />
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {(editingProject.tech_stack || []).map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center space-x-1 text-[11px] font-mono text-blue-300 bg-blue-950/60 border border-blue-900/60 px-2 py-0.5 rounded-md"
                    >
                      <span>{tag}</span>
                      <button
                        type="button"
                        onClick={() => removeTechTag(tag)}
                        className="text-blue-400 hover:text-white"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              </div>

              {/* External URLs */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1">Live Demo URL</label>
                  <input
                    type="url"
                    value={editingProject.demo_url || ""}
                    onChange={(e) => setEditingProject({ ...editingProject, demo_url: e.target.value })}
                    placeholder="https://..."
                    className="w-full px-3 py-2 rounded-lg bg-gray-950 border border-gray-800 text-white text-xs outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1">GitHub Repo URL</label>
                  <input
                    type="url"
                    value={editingProject.repo_url || ""}
                    onChange={(e) => setEditingProject({ ...editingProject, repo_url: e.target.value })}
                    placeholder="https://github.com/..."
                    className="w-full px-3 py-2 rounded-lg bg-gray-950 border border-gray-800 text-white text-xs outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              {/* Featured toggle */}
              <div className="flex items-center space-x-2 pt-2">
                <input
                  type="checkbox"
                  id="is_featured"
                  checked={editingProject.is_featured || false}
                  onChange={(e) => setEditingProject({ ...editingProject, is_featured: e.target.checked })}
                  className="rounded bg-gray-950 border-gray-800 text-blue-600 focus:ring-0"
                />
                <label htmlFor="is_featured" className="text-xs text-gray-300 font-medium cursor-pointer">
                  Feature this project on the homepage
                </label>
              </div>

              {/* Modal footer */}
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
                  <span>{saving ? "Saving..." : "Save Project"}</span>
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
