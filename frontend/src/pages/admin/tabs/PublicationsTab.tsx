import React, { useEffect, useState } from "react";
import { Plus, Trash2, Edit2, Loader2, BookOpen, ExternalLink } from "lucide-react";
import { DeleteConfirmModal } from "../../../components/admin/DeleteConfirmModal";

interface Publication {
  id: string;
  title: string;
  authors: string;
  venue?: string;
  publication_date?: string;
  doi?: string;
  paper_url?: string;
  abstract_markdown?: string;
  sort_order: number;
  is_featured: boolean;
}

export function PublicationsTab({ onSaved }: { onSaved?: () => void }) {
  const [publications, setPublications] = useState<Publication[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingPub, setEditingPub] = useState<Partial<Publication> | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const fetchPublications = async () => {
    try {
      const res = await fetch("/api/v1/admin/publications", { credentials: "include" });
      if (!res.ok) throw new Error("Failed to load publications");
      const data = await res.json();
      setPublications(data);
      setLoading(false);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Error fetching publications");
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPublications();
  }, []);

  const openNewModal = () => {
    setEditingPub({
      title: "",
      authors: "S. R. Sahed",
      venue: "",
      is_featured: false,
      sort_order: publications.length,
    });
    setIsModalOpen(true);
    setError(null);
  };

  const openEditModal = (pub: Publication) => {
    setEditingPub({ ...pub });
    setIsModalOpen(true);
    setError(null);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPub) return;

    setSaving(true);
    setError(null);

    const isEdit = Boolean(editingPub.id);
    const url = isEdit ? `/api/v1/admin/publications/${editingPub.id}` : "/api/v1/admin/publications";
    const method = isEdit ? "PUT" : "POST";

    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editingPub),
        credentials: "include",
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.detail || "Failed to save publication");
      }

      await fetchPublications();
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
      const res = await fetch(`/api/v1/admin/publications/${deleteTarget.id}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to delete publication");
      await fetchPublications();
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
          <h2 className="text-xl font-bold text-white tracking-tight">Research & Publications</h2>
          <p className="text-xs text-gray-400 mt-1">
            Showcase your scholarly articles, conference proceedings, preprints, and DOI links
          </p>
        </div>
        <button
          onClick={openNewModal}
          className="inline-flex items-center space-x-2 px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-medium text-xs shadow-md shadow-blue-600/30 transition-all cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>New Publication</span>
        </button>
      </div>

      {loading ? (
        <div className="p-12 text-center text-gray-500 flex justify-center items-center">
          <Loader2 className="w-6 h-6 animate-spin text-blue-500 mr-2" />
          <span>Loading publications...</span>
        </div>
      ) : publications.length === 0 ? (
        <div className="p-12 text-center rounded-2xl bg-gray-900/30 border border-gray-800/80">
          <BookOpen className="w-10 h-10 text-gray-600 mx-auto mb-3" />
          <h3 className="text-sm font-semibold text-white">No research papers added</h3>
          <p className="text-xs text-gray-400 mt-1 max-w-sm mx-auto">
            Click "New Publication" to document your research papers, conference posters, and scholarly citations.
          </p>
          <button
            onClick={openNewModal}
            className="mt-4 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium"
          >
            Add Research Paper
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {publications.map((pub) => (
            <div
              key={pub.id}
              className="p-5 rounded-xl bg-gray-900/40 border border-gray-800 hover:border-gray-700 transition-all flex flex-col md:flex-row justify-between gap-4"
            >
              <div className="space-y-2 flex-1">
                <h3 className="font-semibold text-white text-base leading-snug">{pub.title}</h3>
                <div className="text-xs text-gray-300 font-medium">Authors: {pub.authors}</div>
                {pub.venue && (
                  <div className="text-xs text-blue-400 font-mono">
                    Published in: {pub.venue} {pub.publication_date ? `(${pub.publication_date})` : ""}
                  </div>
                )}
                {pub.doi && (
                  <div className="text-xs text-gray-500 font-mono">
                    DOI:{" "}
                    <a
                      href={`https://doi.org/${pub.doi}`}
                      target="_blank"
                      rel="noreferrer"
                      className="text-blue-400 hover:underline"
                    >
                      {pub.doi}
                    </a>
                  </div>
                )}
              </div>

              <div className="flex items-start space-x-2 shrink-0">
                {pub.paper_url && (
                  <a
                    href={pub.paper_url}
                    target="_blank"
                    rel="noreferrer"
                    className="p-1.5 rounded-lg text-gray-400 hover:text-blue-400 hover:bg-gray-800"
                    title="View Paper"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </a>
                )}
                <button
                  onClick={() => openEditModal(pub)}
                  className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800"
                >
                  <Edit2 className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setDeleteTarget({ id: pub.id, name: pub.title })}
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
      {isModalOpen && editingPub && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-xl bg-gray-900 border border-gray-800 rounded-2xl shadow-2xl p-6 overflow-y-auto max-h-[90vh]">
            <h3 className="text-base font-bold text-white mb-4">
              {editingPub.id ? "Edit Publication" : "Add Research Publication"}
            </h3>

            {error && (
              <div className="mb-4 p-3 rounded-lg bg-rose-950/40 border border-rose-800/50 text-rose-300 text-xs">
                {error}
              </div>
            )}

            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1">Paper Title *</label>
                <input
                  type="text"
                  required
                  value={editingPub.title || ""}
                  onChange={(e) => setEditingPub({ ...editingPub, title: e.target.value })}
                  placeholder="e.g. Robust Real-Time Intrusion Detection with Graph Neural Networks"
                  className="w-full px-3 py-2 rounded-lg bg-gray-950 border border-gray-800 text-white text-xs outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1">Authors (Comma separated) *</label>
                <input
                  type="text"
                  required
                  value={editingPub.authors || ""}
                  onChange={(e) => setEditingPub({ ...editingPub, authors: e.target.value })}
                  placeholder="e.g. S. R. Sahed, Jane Doe"
                  className="w-full px-3 py-2 rounded-lg bg-gray-950 border border-gray-800 text-white text-xs outline-none focus:border-blue-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1">Journal / Conference Venue</label>
                  <input
                    type="text"
                    value={editingPub.venue || ""}
                    onChange={(e) => setEditingPub({ ...editingPub, venue: e.target.value })}
                    placeholder="e.g. IEEE Transactions on AI"
                    className="w-full px-3 py-2 rounded-lg bg-gray-950 border border-gray-800 text-white text-xs outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1">Publication Date</label>
                  <input
                    type="date"
                    value={editingPub.publication_date || ""}
                    onChange={(e) => setEditingPub({ ...editingPub, publication_date: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-gray-950 border border-gray-800 text-white text-xs outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1">DOI (Digital Object Identifier)</label>
                  <input
                    type="text"
                    value={editingPub.doi || ""}
                    onChange={(e) => setEditingPub({ ...editingPub, doi: e.target.value })}
                    placeholder="10.1145/..."
                    className="w-full px-3 py-2 rounded-lg bg-gray-950 border border-gray-800 text-white text-xs outline-none focus:border-blue-500 font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1">Paper URL / PDF Link</label>
                  <input
                    type="url"
                    value={editingPub.paper_url || ""}
                    onChange={(e) => setEditingPub({ ...editingPub, paper_url: e.target.value })}
                    placeholder="https://arxiv.org/..."
                    className="w-full px-3 py-2 rounded-lg bg-gray-950 border border-gray-800 text-white text-xs outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1">Abstract Summary</label>
                <textarea
                  rows={3}
                  value={editingPub.abstract_markdown || ""}
                  onChange={(e) => setEditingPub({ ...editingPub, abstract_markdown: e.target.value })}
                  placeholder="Summary of novel methodology, findings, and contributions..."
                  className="w-full px-3 py-2 rounded-lg bg-gray-950 border border-gray-800 text-white text-xs outline-none focus:border-blue-500"
                />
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
                  <span>{saving ? "Saving..." : "Save Publication"}</span>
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
