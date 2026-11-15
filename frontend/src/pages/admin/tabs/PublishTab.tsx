import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Send,
  History,
  RotateCcw,
  CheckCircle2,
  Clock,
  Loader2,
  ExternalLink,
  Eye,
  AlertCircle,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { DeleteConfirmModal } from "../../../components/admin/DeleteConfirmModal";

interface PublishedVersion {
  id: string;
  portfolio_id: string;
  version_number: number;
  changelog_note?: string | null;
  published_by: string;
  published_at: string;
  is_active: boolean;
  restored_from_version_id?: string | null;
}

export function PublishTab({ onSaved }: { onSaved?: () => void }) {
  const [history, setHistory] = useState<PublishedVersion[]>([]);
  const [loading, setLoading] = useState(true);
  const [publishing, setPublishing] = useState(false);
  const [pruning, setPruning] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; version_number: number } | null>(null);
  const [rollbackTarget, setRollbackTarget] = useState<PublishedVersion | null>(null);
  const [rollingBackId, setRollingBackId] = useState<string | null>(null);
  const [changelogNote, setChangelogNote] = useState("");
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const fetchHistory = async () => {
    try {
      const res = await fetch("/api/v1/admin/publishing/history", { credentials: "include" });
      if (!res.ok) throw new Error("Failed to load publication history");
      const data = await res.json();
      setHistory(data);
      setLoading(false);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Error fetching history");
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    setPublishing(true);
    setError(null);

    try {
      const res = await fetch("/api/v1/admin/publishing/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ changelog_note: changelogNote || null }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.detail || "Publication transaction failed");
      }

      setChangelogNote("");
      setStatusMessage("New snapshot published to live production successfully!");
      setTimeout(() => setStatusMessage(null), 4000);
      await fetchHistory();
      if (onSaved) onSaved();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Error during publication");
    } finally {
      setPublishing(false);
    }
  };

  const executeRollback = async () => {
    if (!rollbackTarget) return;
    const version = rollbackTarget;
    setRollingBackId(version.id);
    setError(null);
    try {
      const res = await fetch(`/api/v1/admin/publishing/rollback/${version.id}`, {
        method: "POST",
        credentials: "include",
      });

      if (!res.ok) throw new Error("Failed to execute rollback");
      setStatusMessage(`Restored snapshot from v${version.version_number} successfully!`);
      setTimeout(() => setStatusMessage(null), 4000);
      setRollbackTarget(null);
      await fetchHistory();
      if (onSaved) onSaved();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Error during rollback");
    } finally {
      setRollingBackId(null);
    }
  };

  const handlePrune = async () => {
    setPruning(true);
    setError(null);
    try {
      const res = await fetch("/api/v1/admin/publishing/prune?keep_recent=2", {
        method: "POST",
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to prune outdated releases");
      const data = await res.json();
      setStatusMessage(data.message || `Pruned ${data.pruned_count} outdated releases! Storage reduced.`);
      setTimeout(() => setStatusMessage(null), 4000);
      await fetchHistory();
      if (onSaved) onSaved();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Prune failed");
    } finally {
      setPruning(false);
    }
  };

  const executeDeleteSnapshot = async () => {
    if (!deleteTarget) return;
    setDeletingId(deleteTarget.id);
    setError(null);
    try {
      const res = await fetch(`/api/v1/admin/publishing/history/${deleteTarget.id}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.detail || "Failed to delete snapshot");
      }
      setStatusMessage(`Release snapshot v${deleteTarget.version_number} deleted permanently.`);
      setTimeout(() => setStatusMessage(null), 4000);
      setDeleteTarget(null);
      await fetchHistory();
      if (onSaved) onSaved();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Error deleting snapshot");
    } finally {
      setDeletingId(null);
    }
  };

  const activeVersion = history.find((h) => h.is_active);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-gray-400">
        <Loader2 className="w-6 h-6 animate-spin text-blue-500 mr-2" />
        <span>Loading publication registry & history...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-gray-800">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <Send className="w-5 h-5 text-blue-400" />
            Publishing, Snapshots & Rollback Engine
          </h2>
          <p className="text-xs text-gray-400 mt-1">
            Generate atomic, immutable production snapshots. Public traffic reads cached snapshots with zero joins.
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <Link
            to="/preview"
            className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-gray-900 border border-gray-800 hover:border-gray-700 text-xs text-gray-300 hover:text-white"
          >
            <Eye className="w-3.5 h-3.5 text-blue-400" />
            <span>Private Preview</span>
          </Link>
          <Link
            to="/"
            target="_blank"
            className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-blue-600/20 hover:bg-blue-600/30 border border-blue-500/30 text-blue-300 text-xs font-medium"
          >
            <span>Live Site</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {statusMessage && (
        <div className="p-3.5 rounded-xl bg-emerald-950/60 border border-emerald-800 text-emerald-300 text-xs flex items-center space-x-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-950/40 border border-rose-800 text-rose-300 text-xs flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Publication Staging & Execution Card */}
      <div className="p-6 rounded-2xl bg-gradient-to-br from-blue-950/40 via-indigo-950/20 to-gray-900/40 border border-blue-500/30 backdrop-blur-md">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-5">
          <div>
            <div className="inline-flex items-center space-x-1.5 text-xs font-mono text-blue-400 bg-blue-950/80 border border-blue-800/80 px-2.5 py-1 rounded-full mb-2">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Atomic Postgres Transaction • Row-Locked Snapshot</span>
            </div>
            <h3 className="text-base font-bold text-white">Publish Draft to Live Production</h3>
            <p className="text-xs text-gray-300 mt-1 max-w-xl">
              Assembles all draft records (profile, enabled sections, active theme, projects, experiences) into a sealed immutable release document.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-black/40 border border-gray-800/80 text-right shrink-0">
            <div className="text-[11px] text-gray-400 font-medium">Currently Live Version</div>
            <div className="text-xl font-bold font-mono text-emerald-400">
              {activeVersion ? `Release v${activeVersion.version_number}` : "Not Published Yet"}
            </div>
            {activeVersion && (
              <div className="text-[10px] text-gray-500 font-mono mt-0.5">
                {new Date(activeVersion.published_at).toLocaleString()}
              </div>
            )}
          </div>
        </div>

        <form onSubmit={handlePublish} className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-gray-300 mb-1">
              Release Notes / Changelog Summary (optional)
            </label>
            <input
              type="text"
              value={changelogNote}
              onChange={(e) => setChangelogNote(e.target.value)}
              placeholder="e.g. Added distributed systems publications and upgraded to Emerald Terminal theme"
              className="w-full px-3.5 py-2.5 rounded-lg bg-gray-900/90 border border-gray-800 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-blue-500"
            />
          </div>

          <div className="flex items-center justify-between pt-2">
            <span className="text-[11px] text-gray-400">
              Zero downtime switchover • Immediate public availability
            </span>
            <button
              type="submit"
              disabled={publishing}
              className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-bold text-white shadow-lg shadow-blue-600/30 transition-all disabled:opacity-50"
            >
              {publishing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Validating & Publishing...</span>
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  <span>Publish Snapshot to Live</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      {/* Version History Table */}
      <div className="p-6 rounded-2xl bg-gray-900/40 border border-gray-800/80">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div className="flex items-center space-x-2">
            <History className="w-4 h-4 text-blue-400" />
            <h3 className="text-sm font-bold text-white">Immutable Release History</h3>
            <span className="text-xs text-gray-500 font-mono">({history.length} stored)</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrune}
              disabled={pruning || history.length <= 3}
              className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-rose-950/40 hover:bg-rose-900/50 border border-rose-800/60 text-rose-300 text-xs font-medium transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              title="Reclaim database storage by deleting outdated releases older than the 2 most recent"
            >
              {pruning ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Trash2 className="w-3.5 h-3.5 text-rose-400" />
              )}
              <span>{pruning ? "Pruning Releases..." : "Prune Outdated Releases"}</span>
            </button>
          </div>
        </div>

        {history.length === 0 ? (
          <div className="text-center py-12 border border-dashed border-gray-800 rounded-xl">
            <Clock className="w-8 h-8 text-gray-600 mx-auto mb-2" />
            <p className="text-xs text-gray-400 font-medium">No published releases yet.</p>
            <p className="text-[11px] text-gray-500 mt-0.5">
              Click &quot;Publish Snapshot to Live&quot; above to create your first public release.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-gray-800 text-gray-400 font-medium text-[11px]">
                  <th className="py-2.5 px-3">Version</th>
                  <th className="py-2.5 px-3">Published At</th>
                  <th className="py-2.5 px-3">Release Notes / Changelog</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-800/60 font-mono">
                {history.map((ver) => {
                  const isCurrentActive = ver.is_active;
                  const isRestoring = rollingBackId === ver.id;
                  const isDeleting = deletingId === ver.id;

                  return (
                    <tr
                      key={ver.id}
                      className={`hover:bg-gray-800/30 transition-colors ${
                        isCurrentActive ? "bg-blue-950/20" : ""
                      }`}
                    >
                      <td className="py-3 px-3 font-bold text-white">
                        <div className="flex items-center space-x-1.5">
                          <span>v{ver.version_number}</span>
                          {ver.restored_from_version_id && (
                            <span className="text-[10px] text-amber-400 bg-amber-950/60 border border-amber-800/60 px-1.5 py-0.2 rounded font-sans">
                              Rollback
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-gray-400 text-[11px]">
                        {new Date(ver.published_at).toLocaleString()}
                      </td>
                      <td className="py-3 px-3 text-gray-300 font-sans max-w-xs truncate">
                        {ver.changelog_note || (
                          <span className="text-gray-500 italic">No notes provided</span>
                        )}
                      </td>
                      <td className="py-3 px-3">
                        {isCurrentActive ? (
                          <span className="inline-flex items-center space-x-1 text-[11px] font-semibold text-emerald-300 bg-emerald-950/60 border border-emerald-800 px-2 py-0.5 rounded-full">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                            <span>Live Active</span>
                          </span>
                        ) : (
                          <span className="text-[11px] text-gray-500 bg-gray-800/60 border border-gray-700/60 px-2 py-0.5 rounded-full">
                            Archived
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-right">
                        {!isCurrentActive && (
                          <div className="inline-flex items-center space-x-1.5 justify-end">
                            <button
                              onClick={() => setRollbackTarget(ver)}
                              disabled={isRestoring || isDeleting}
                              className="inline-flex items-center space-x-1 px-2.5 py-1 rounded bg-gray-800 hover:bg-amber-950/40 hover:border-amber-800 hover:text-amber-300 border border-gray-700 text-gray-300 text-[11px] transition-colors disabled:opacity-50"
                              title="Restore this snapshot as the live version"
                            >
                              {isRestoring ? (
                                <Loader2 className="w-3 h-3 animate-spin" />
                              ) : (
                                <RotateCcw className="w-3 h-3 text-amber-400" />
                              )}
                              <span className="font-sans">Rollback</span>
                            </button>
                            <button
                              onClick={() =>
                                setDeleteTarget({ id: ver.id, version_number: ver.version_number })
                              }
                              disabled={isRestoring || isDeleting}
                              className="p-1 rounded bg-gray-800/80 hover:bg-rose-950/60 border border-gray-700 hover:border-rose-800 text-gray-400 hover:text-rose-400 transition-colors disabled:opacity-50"
                              title="Delete this outdated snapshot to reduce storage"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Reusable Delete Snapshot Modal */}
      <DeleteConfirmModal
        isOpen={Boolean(deleteTarget)}
        title="Delete Outdated Release Snapshot"
        message="Are you sure you want to delete this historical release snapshot? This will free up database storage."
        itemName={deleteTarget ? `Release v${deleteTarget.version_number}` : undefined}
        loading={Boolean(deletingId)}
        onConfirm={executeDeleteSnapshot}
        onCancel={() => setDeleteTarget(null)}
      />

      {/* Rollback Confirmation Modal */}
      {rollbackTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="w-full max-w-md bg-gray-900 border border-gray-800 rounded-2xl shadow-2xl p-6 space-y-4">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-xl bg-amber-950/70 border border-amber-800/80 flex items-center justify-center text-amber-400 shrink-0">
                <RotateCcw className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">Confirm Snapshot Rollback</h3>
                <p className="text-xs text-gray-400 mt-0.5">Restore production release</p>
              </div>
            </div>

            <div className="text-xs text-gray-300 leading-relaxed bg-gray-950/60 p-3.5 rounded-xl border border-gray-800/80">
              <p>
                Are you sure you want to rollback to{" "}
                <span className="font-bold text-amber-300">v{rollbackTarget.version_number}</span>?
              </p>
              <p className="mt-1 text-gray-400">
                This will immediately restore its immutable snapshot as the active live production version.
              </p>
            </div>

            <div className="flex items-center justify-end space-x-2 pt-2">
              <button
                type="button"
                onClick={() => setRollbackTarget(null)}
                className="px-4 py-2 rounded-xl bg-gray-800 hover:bg-gray-700 text-gray-300 font-medium text-xs transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={executeRollback}
                disabled={Boolean(rollingBackId)}
                className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-semibold text-xs shadow-lg shadow-amber-600/30 transition-all disabled:opacity-50"
              >
                {rollingBackId ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <RotateCcw className="w-4 h-4" />
                )}
                <span>{rollingBackId ? "Restoring..." : "Restore Release"}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
