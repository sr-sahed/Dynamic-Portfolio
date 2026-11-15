import React, { useEffect, useState } from "react";
import { Plus, Trash2, Edit2, Loader2, Award, ExternalLink, Calendar } from "lucide-react";
import { DeleteConfirmModal } from "../../../components/admin/DeleteConfirmModal";

interface Certification {
  id: string;
  name: string;
  issuing_organization: string;
  issue_year?: number;
  issue_date?: string;
  expiry_date?: string;
  credential_id?: string;
  credential_url?: string;
  badge_media_id?: string;
  badge_media_url?: string;
  sort_order: number;
}

export function CertificationsTab({ onSaved }: { onSaved?: () => void }) {
  const [certs, setCerts] = useState<Certification[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingCert, setEditingCert] = useState<Partial<Certification> | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const fetchCerts = async () => {
    try {
      const res = await fetch("/api/v1/admin/certifications", { credentials: "include" });
      if (!res.ok) throw new Error("Failed to load certifications");
      const data = await res.json();
      setCerts(data);
      setLoading(false);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Error fetching certifications");
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCerts();
  }, []);

  const openNewModal = () => {
    setEditingCert({
      name: "",
      issuing_organization: "",
      issue_year: new Date().getFullYear(),
      credential_id: "",
      credential_url: "",
      sort_order: certs.length,
    });
    setIsModalOpen(true);
  };

  const openEditModal = (cert: Certification) => {
    const year =
      cert.issue_year ??
      (cert.issue_date ? parseInt(cert.issue_date.split("-")[0], 10) : new Date().getFullYear());
    setEditingCert({
      ...cert,
      issue_year: year,
    });
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCert?.name || !editingCert?.issuing_organization || !editingCert?.issue_year) {
      setError("Please provide the certification name, issuing organization, and achievement year.");
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const isNew = !editingCert.id;
      const url = isNew ? "/api/v1/admin/certifications" : `/api/v1/admin/certifications/${editingCert.id}`;
      const method = isNew ? "POST" : "PUT";

      const y = Number(editingCert.issue_year);
      const payload = {
        name: editingCert.name,
        issuing_organization: editingCert.issuing_organization,
        issue_year: y,
        issue_date: `${y}-01-01`,
        expiry_date: null,
        credential_id: editingCert.credential_id || null,
        credential_url: editingCert.credential_url || null,
        sort_order: editingCert.sort_order ?? 0,
      };

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.detail || "Failed to save certification");
      }

      await fetchCerts();
      setIsModalOpen(false);
      setEditingCert(null);
      if (onSaved) onSaved();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Error saving certification");
    } finally {
      setSaving(false);
    }
  };

  const executeDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/v1/admin/certifications/${deleteTarget.id}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to delete certification");
      await fetchCerts();
      setDeleteTarget(null);
      if (onSaved) onSaved();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Error deleting certification");
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-gray-400">
        <Loader2 className="w-6 h-6 animate-spin text-blue-500 mr-2" />
        <span>Loading certifications...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-gray-800">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <Award className="w-5 h-5 text-amber-400" />
            Certifications & Licenses
          </h2>
          <p className="text-xs text-gray-400 mt-1">
            Showcase verified professional certifications, cloud accreditations, and technical honors.
          </p>
        </div>
        <button
          onClick={openNewModal}
          className="inline-flex items-center space-x-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white shadow-md shadow-blue-600/20 transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>Add Certification</span>
        </button>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-rose-950/40 border border-rose-800 text-rose-300 text-xs">
          {error}
        </div>
      )}

      {certs.length === 0 ? (
        <div className="text-center py-16 border border-dashed border-gray-800 rounded-xl">
          <Award className="w-10 h-10 text-gray-600 mx-auto mb-3" />
          <h3 className="text-sm font-semibold text-gray-300">No Certifications Recorded</h3>
          <p className="text-xs text-gray-500 mt-1 max-w-sm mx-auto">
            Add AWS, GCP, CKA, or other professional accreditations to demonstrate verified proficiency.
          </p>
          <button
            onClick={openNewModal}
            className="mt-4 px-3 py-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 text-xs text-white"
          >
            Add First Certification
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {certs.map((c) => (
            <div
              key={c.id}
              className="p-5 rounded-xl bg-gray-900/40 border border-gray-800 hover:border-gray-700 transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 shrink-0">
                      <Award className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-white">{c.name}</h4>
                      <p className="text-xs text-blue-400 font-medium">{c.issuing_organization}</p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-1">
                    <button
                      onClick={() => openEditModal(c)}
                      className="p-1.5 rounded-lg hover:bg-gray-800 text-gray-400 hover:text-white"
                      title="Edit"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => setDeleteTarget({ id: c.id, name: c.name })}
                      className="p-1.5 rounded-lg hover:bg-rose-950/40 text-gray-400 hover:text-rose-400"
                      title="Delete"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="mt-4 space-y-1 text-xs text-gray-400">
                  <div className="flex items-center gap-1.5 text-[11px] font-mono text-gray-400">
                    <Calendar className="w-3 h-3 text-blue-400" />
                    <span>
                      Achieved: {c.issue_year || (c.issue_date ? c.issue_date.split("-")[0] : "Verified")}
                    </span>
                  </div>
                  {c.credential_id && (
                    <div className="text-[11px] font-mono text-gray-400">
                      ID: {c.credential_id}
                    </div>
                  )}
                </div>
              </div>

              {c.credential_url && (
                <div className="mt-4 pt-3 border-t border-gray-800/80">
                  <a
                    href={c.credential_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs text-blue-400 hover:text-blue-300 font-medium"
                  >
                    <span>Verify Credential</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      {isModalOpen && editingCert && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-[#101725] border border-gray-800 rounded-2xl w-full max-w-lg p-6 shadow-2xl relative">
            <h3 className="text-base font-bold text-white mb-4">
              {editingCert.id ? "Edit Certification" : "Add Certification"}
            </h3>

            <form onSubmit={handleSave} className="space-y-4 text-xs">
              <div>
                <label className="block text-gray-400 font-medium mb-1">
                  Certification Name *
                </label>
                <input
                  type="text"
                  required
                  value={editingCert.name || ""}
                  onChange={(e) => setEditingCert({ ...editingCert, name: e.target.value })}
                  placeholder="e.g. AWS Certified Solutions Architect - Associate"
                  className="w-full px-3 py-2 rounded-lg bg-gray-900 border border-gray-800 text-white focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-gray-400 font-medium mb-1">
                  Issuing Organization *
                </label>
                <input
                  type="text"
                  required
                  value={editingCert.issuing_organization || ""}
                  onChange={(e) =>
                    setEditingCert({ ...editingCert, issuing_organization: e.target.value })
                  }
                  placeholder="e.g. Amazon Web Services (AWS), Google Cloud, Linux Foundation"
                  className="w-full px-3 py-2 rounded-lg bg-gray-900 border border-gray-800 text-white focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-gray-400 font-medium mb-1">Achievement Year *</label>
                <input
                  type="number"
                  required
                  min="1950"
                  max="2099"
                  value={editingCert.issue_year || ""}
                  onChange={(e) =>
                    setEditingCert({
                      ...editingCert,
                      issue_year: e.target.value ? parseInt(e.target.value, 10) : undefined,
                    })
                  }
                  placeholder="e.g. 2024"
                  className="w-full px-3 py-2 rounded-lg bg-gray-900 border border-gray-800 text-white font-mono focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-gray-400 font-medium mb-1">Credential ID (optional)</label>
                <input
                  type="text"
                  value={editingCert.credential_id || ""}
                  onChange={(e) =>
                    setEditingCert({ ...editingCert, credential_id: e.target.value })
                  }
                  placeholder="e.g. ABC-12345678"
                  className="w-full px-3 py-2 rounded-lg bg-gray-900 border border-gray-800 text-white focus:outline-none focus:border-blue-500 font-mono text-xs"
                />
              </div>

              <div>
                <label className="block text-gray-400 font-medium mb-1">Verification URL (optional)</label>
                <input
                  type="url"
                  value={editingCert.credential_url || ""}
                  onChange={(e) =>
                    setEditingCert({ ...editingCert, credential_url: e.target.value })
                  }
                  placeholder="https://credly.com/badges/..."
                  className="w-full px-3 py-2 rounded-lg bg-gray-900 border border-gray-800 text-white focus:outline-none focus:border-blue-500 font-mono text-xs"
                />
              </div>

              <div className="flex items-center justify-end space-x-2 pt-4 border-t border-gray-800">
                <button
                  type="button"
                  onClick={() => {
                    setIsModalOpen(false);
                    setEditingCert(null);
                  }}
                  className="px-3 py-2 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-300 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold shadow-md shadow-blue-600/30 disabled:opacity-50"
                >
                  {saving ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <span>Save Certification</span>
                  )}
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
