import React, { useEffect, useState } from "react";
import { Plus, Trash2, Edit2, Loader2, BookOpen, Clock } from "lucide-react";
import { DeleteConfirmModal } from "../../../components/admin/DeleteConfirmModal";

interface BlogPost {
  id: string;
  title: string;
  slug: string;
  summary?: string;
  content_markdown: string;
  cover_image_url?: string;
  tags: string[];
  reading_time_minutes: number;
  published_at?: string;
  is_published: boolean;
  sort_order: number;
}

export function BlogTab({ onSaved }: { onSaved?: () => void }) {
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingPost, setEditingPost] = useState<Partial<BlogPost> | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tagInput, setTagInput] = useState("");

  const fetchPosts = async () => {
    try {
      const res = await fetch("/api/v1/admin/blog", { credentials: "include" });
      if (!res.ok) throw new Error("Failed to load blog posts");
      const data = await res.json();
      setPosts(data);
      setLoading(false);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Error fetching blog posts");
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPosts();
  }, []);

  const openNewModal = () => {
    setEditingPost({
      title: "",
      slug: "",
      summary: "",
      content_markdown: "# Title\n\nWrite your thoughts here...",
      tags: ["Cloud", "DevOps"],
      reading_time_minutes: 5,
      is_published: true,
      sort_order: posts.length,
    });
    setTagInput("");
    setIsModalOpen(true);
    setError(null);
  };

  const openEditModal = (post: BlogPost) => {
    setEditingPost({ ...post });
    setTagInput("");
    setIsModalOpen(true);
    setError(null);
  };

  const handleTitleChange = (title: string) => {
    if (!editingPost) return;
    const autoSlug = title
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, "")
      .replace(/[\s_-]+/g, "-")
      .replace(/^-+|-+$/g, "");
    setEditingPost({
      ...editingPost,
      title,
      slug: editingPost.id ? editingPost.slug || autoSlug : autoSlug,
    });
  };

  const handleAddTag = () => {
    if (!tagInput.trim() || !editingPost) return;
    const currentTags = editingPost.tags || [];
    if (!currentTags.includes(tagInput.trim())) {
      setEditingPost({
        ...editingPost,
        tags: [...currentTags, tagInput.trim()],
      });
    }
    setTagInput("");
  };

  const handleRemoveTag = (tagToRemove: string) => {
    if (!editingPost) return;
    setEditingPost({
      ...editingPost,
      tags: (editingPost.tags || []).filter((t) => t !== tagToRemove),
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPost?.title || !editingPost?.slug || !editingPost?.content_markdown) {
      setError("Title, slug, and content are required.");
      return;
    }

    setSaving(true);
    setError(null);

    const isEdit = Boolean(editingPost.id);
    const url = isEdit ? `/api/v1/admin/blog/${editingPost.id}` : "/api/v1/admin/blog";
    const method = isEdit ? "PUT" : "POST";

    const payload = {
      ...editingPost,
      tags: editingPost.tags || [],
      reading_time_minutes: Number(editingPost.reading_time_minutes) || 5,
      published_at: editingPost.is_published && !editingPost.published_at ? new Date().toISOString() : editingPost.published_at,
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
        throw new Error(errData.detail || "Failed to save blog post");
      }

      await fetchPosts();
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
      const res = await fetch(`/api/v1/admin/blog/${deleteTarget.id}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to delete post");
      await fetchPosts();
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
            <BookOpen className="w-5 h-5 text-indigo-400" />
            <span>Blog & Technical Articles</span>
          </h2>
          <p className="text-xs text-gray-400 mt-1">
            Write, publish, and manage engineering insights, architecture teardowns, and articles
          </p>
        </div>
        <button
          onClick={openNewModal}
          className="inline-flex items-center space-x-2 px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-medium text-xs shadow-md shadow-blue-600/30 transition-all cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>New Article</span>
        </button>
      </div>

      {loading ? (
        <div className="p-12 text-center text-gray-500 flex justify-center items-center">
          <Loader2 className="w-6 h-6 animate-spin text-blue-500 mr-2" />
          <span>Loading articles...</span>
        </div>
      ) : posts.length === 0 ? (
        <div className="p-12 text-center rounded-2xl bg-gray-900/30 border border-gray-800/80">
          <BookOpen className="w-10 h-10 text-gray-600 mx-auto mb-3" />
          <h3 className="text-sm font-semibold text-white">No articles published yet</h3>
          <p className="text-xs text-gray-400 mt-1 max-w-sm mx-auto">
            Share your deep technical insights, system architecture case studies, and engineering discoveries.
          </p>
          <button
            onClick={openNewModal}
            className="mt-4 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium"
          >
            Create First Article
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {posts.map((post) => (
            <div
              key={post.id}
              className="p-5 rounded-xl bg-gray-900/40 border border-gray-800 hover:border-gray-700 transition-all flex flex-col md:flex-row justify-between gap-4"
            >
              <div className="space-y-2 flex-1">
                <div className="flex items-center gap-3 flex-wrap">
                  <h3 className="font-semibold text-white text-base">{post.title}</h3>
                  <span
                    className={`text-[10px] font-mono px-2 py-0.5 rounded border ${
                      post.is_published
                        ? "text-emerald-400 bg-emerald-950/60 border-emerald-900/50"
                        : "text-amber-400 bg-amber-950/60 border-amber-900/50"
                    }`}
                  >
                    {post.is_published ? "Published" : "Draft"}
                  </span>
                  <span className="text-[10px] font-mono text-gray-500 flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {post.reading_time_minutes} min read
                  </span>
                </div>

                {post.summary && (
                  <p className="text-xs text-gray-300 line-clamp-2 leading-relaxed">{post.summary}</p>
                )}

                <div className="flex items-center gap-2 flex-wrap pt-1">
                  {post.tags.map((tag) => (
                    <span
                      key={tag}
                      className="text-[10px] font-mono text-indigo-400 bg-indigo-950/40 border border-indigo-900/40 px-2 py-0.5 rounded"
                    >
                      #{tag}
                    </span>
                  ))}
                  <span className="text-xs text-gray-600 font-mono">/{post.slug}</span>
                </div>
              </div>

              <div className="flex items-start space-x-1 shrink-0">
                <button
                  onClick={() => openEditModal(post)}
                  className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800"
                >
                  <Edit2 className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setDeleteTarget({ id: post.id, name: post.title })}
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
      {isModalOpen && editingPost && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="w-full max-w-2xl bg-gray-900 border border-gray-800 rounded-2xl shadow-2xl p-6 max-h-[90vh] overflow-y-auto">
            <h3 className="text-base font-bold text-white mb-4">
              {editingPost.id ? "Edit Article" : "Write New Article"}
            </h3>

            {error && (
              <div className="mb-4 p-3 rounded-lg bg-rose-950/40 border border-rose-800/50 text-rose-300 text-xs">
                {error}
              </div>
            )}

            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1">Article Title *</label>
                <input
                  type="text"
                  required
                  value={editingPost.title || ""}
                  onChange={(e) => handleTitleChange(e.target.value)}
                  placeholder="e.g. Scaling Kubernetes Ingress to 1M Requests/Sec"
                  className="w-full px-3 py-2 rounded-lg bg-gray-950 border border-gray-800 text-white text-xs outline-none focus:border-blue-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1">URL Slug *</label>
                  <input
                    type="text"
                    required
                    value={editingPost.slug || ""}
                    onChange={(e) => setEditingPost({ ...editingPost, slug: e.target.value })}
                    placeholder="scaling-kubernetes-ingress"
                    className="w-full px-3 py-2 rounded-lg bg-gray-950 border border-gray-800 text-white text-xs font-mono outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1">Reading Time (Minutes)</label>
                  <input
                    type="number"
                    min="1"
                    max="120"
                    value={editingPost.reading_time_minutes ?? 5}
                    onChange={(e) =>
                      setEditingPost({ ...editingPost, reading_time_minutes: parseInt(e.target.value, 10) || 5 })
                    }
                    className="w-full px-3 py-2 rounded-lg bg-gray-950 border border-gray-800 text-white text-xs outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1">Executive Summary / Excerpt</label>
                <textarea
                  rows={2}
                  value={editingPost.summary || ""}
                  onChange={(e) => setEditingPost({ ...editingPost, summary: e.target.value })}
                  placeholder="Brief synopsis shown on portfolio cards..."
                  className="w-full px-3 py-2 rounded-lg bg-gray-950 border border-gray-800 text-white text-xs outline-none focus:border-blue-500 resize-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1">Tags</label>
                <div className="flex gap-2 mb-2 flex-wrap">
                  {(editingPost.tags || []).map((t) => (
                    <span
                      key={t}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-indigo-950/60 border border-indigo-900/50 text-indigo-300 text-xs font-mono"
                    >
                      #{t}
                      <button
                        type="button"
                        onClick={() => handleRemoveTag(t)}
                        className="text-indigo-400 hover:text-rose-400 cursor-pointer"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleAddTag();
                      }
                    }}
                    placeholder="Add tag and press Enter"
                    className="flex-1 px-3 py-1.5 rounded-lg bg-gray-950 border border-gray-800 text-white text-xs outline-none focus:border-blue-500"
                  />
                  <button
                    type="button"
                    onClick={handleAddTag}
                    className="px-3 py-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 text-xs text-gray-200"
                  >
                    Add
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1">Content (Markdown) *</label>
                <textarea
                  rows={8}
                  required
                  value={editingPost.content_markdown || ""}
                  onChange={(e) => setEditingPost({ ...editingPost, content_markdown: e.target.value })}
                  placeholder="# Article Heading&#10;&#10;Detailed explanation, code blocks, diagrams..."
                  className="w-full px-3 py-2 rounded-lg bg-gray-950 border border-gray-800 text-white text-xs font-mono outline-none focus:border-blue-500"
                />
              </div>

              <div className="flex items-center space-x-2 pt-2">
                <input
                  type="checkbox"
                  id="post_published"
                  checked={editingPost.is_published ?? true}
                  onChange={(e) => setEditingPost({ ...editingPost, is_published: e.target.checked })}
                  className="rounded bg-gray-950 border-gray-800 text-blue-600 focus:ring-0 cursor-pointer"
                />
                <label htmlFor="post_published" className="text-xs text-gray-300 font-medium cursor-pointer">
                  Publish to Public Portfolio Immediately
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
                  <span>{saving ? "Saving..." : "Save Article"}</span>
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
