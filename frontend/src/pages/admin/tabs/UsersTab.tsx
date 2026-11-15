import { useEffect, useState, useRef } from "react";
import {
  Users,
  UserPlus,
  KeyRound,
  Shield,
  ExternalLink,
  Search,
  CheckCircle2,
  XCircle,
  Loader2,
  Lock,
  Sparkles,
  Edit2,
  Trash2,
  FileText,
  UploadCloud,
  Image as ImageIcon,
  X,
  Download,
  AlertCircle,
} from "lucide-react";
import { DeleteConfirmModal } from "../../../components/admin/DeleteConfirmModal";
import type { AdminUserDetail } from "../../../types/auth";

const MAX_AVATAR_SIZE = 5 * 1024 * 1024; // 5MB
const MAX_CV_SIZE = 15 * 1024 * 1024; // 15MB
const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function UsersTab({ onSaved }: { onSaved?: () => void }) {
  const [users, setUsers] = useState<AdminUserDetail[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  // Modals state
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isResetModalOpen, setIsResetModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  // Targets
  const [selectedUser, setSelectedUser] = useState<AdminUserDetail | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminUserDetail | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Create form state
  const [createForm, setCreateForm] = useState({
    email: "",
    full_name: "",
    password: "",
    role: "portfolio_owner",
    portfolio_slug: "",
    portfolio_title: "",
    headline: "",
  });
  const [createAvatarFile, setCreateAvatarFile] = useState<File | null>(null);
  const [createAvatarPreview, setCreateAvatarPreview] = useState<string | null>(null);
  const [createCvFile, setCreateCvFile] = useState<File | null>(null);
  const [createFileError, setCreateFileError] = useState<string | null>(null);

  // Reset password form state
  const [resetPassword, setResetPassword] = useState("");

  // Edit user form state
  const [editForm, setEditForm] = useState({
    full_name: "",
    role: "portfolio_owner",
    is_active: true,
    headline: "",
  });
  const [editAvatarFile, setEditAvatarFile] = useState<File | null>(null);
  const [editAvatarPreview, setEditAvatarPreview] = useState<string | null>(null);
  const [editRemoveAvatar, setEditRemoveAvatar] = useState(false);
  const [editCvFile, setEditCvFile] = useState<File | null>(null);
  const [editRemoveCv, setEditRemoveCv] = useState(false);
  const [editFileError, setEditFileError] = useState<string | null>(null);

  const createAvatarInputRef = useRef<HTMLInputElement | null>(null);
  const createCvInputRef = useRef<HTMLInputElement | null>(null);
  const editAvatarInputRef = useRef<HTMLInputElement | null>(null);
  const editCvInputRef = useRef<HTMLInputElement | null>(null);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetch("/api/v1/admin/users", { credentials: "include" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.detail || "Failed to load user registry");
      }
      const data = await res.json();
      setUsers(data);
      setLoading(false);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Error fetching users");
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleNameChangeForSlug = (name: string) => {
    const slugified = name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    setCreateForm((prev) => ({
      ...prev,
      full_name: name,
      portfolio_slug: prev.portfolio_slug ? prev.portfolio_slug : slugified,
    }));
  };

  const generateRandomPassword = () => {
    const chars = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*";
    let pwd = "";
    for (let i = 0; i < 16; i++) {
      pwd += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return pwd;
  };

  // Avatar validation handler
  const handleAvatarSelect = (
    file: File | undefined,
    setFile: (f: File | null) => void,
    setPreview: (p: string | null) => void,
    setErrorMsg: (m: string | null) => void
  ) => {
    setErrorMsg(null);
    if (!file) return;

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setErrorMsg("Image must be a JPEG, PNG, WebP, or GIF file.");
      return;
    }
    if (file.size > MAX_AVATAR_SIZE) {
      setErrorMsg(`Profile image is too large (${formatFileSize(file.size)}). Max allowed is 5MB.`);
      return;
    }

    setFile(file);
    const objectUrl = URL.createObjectURL(file);
    setPreview(objectUrl);
  };

  // CV validation handler
  const handleCvSelect = (
    file: File | undefined,
    setFile: (f: File | null) => void,
    setErrorMsg: (m: string | null) => void
  ) => {
    setErrorMsg(null);
    if (!file) return;

    const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
    if (!isPdf) {
      setErrorMsg("CV document must be a PDF file.");
      return;
    }
    if (file.size > MAX_CV_SIZE) {
      setErrorMsg(`CV document is too large (${formatFileSize(file.size)}). Max allowed is 15MB.`);
      return;
    }

    setFile(file);
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setCreateFileError(null);

    try {
      const formData = new FormData();
      formData.append("email", createForm.email);
      formData.append("full_name", createForm.full_name);
      formData.append("password", createForm.password);
      formData.append("role", createForm.role);
      formData.append("portfolio_slug", createForm.portfolio_slug);
      if (createForm.portfolio_title) {
        formData.append("portfolio_title", createForm.portfolio_title);
      }
      if (createForm.headline) {
        formData.append("headline", createForm.headline);
      }
      if (createAvatarFile) {
        formData.append("avatar_file", createAvatarFile);
      }
      if (createCvFile) {
        formData.append("cv_file", createCvFile);
      }

      const res = await fetch("/api/v1/admin/users", {
        method: "POST",
        credentials: "include",
        body: formData,
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.detail || "Failed to provision user");
      }

      setStatusMessage(`User "${createForm.email}" provisioned successfully with profile media!`);
      setTimeout(() => setStatusMessage(null), 4000);
      setIsCreateModalOpen(false);
      setCreateForm({
        email: "",
        full_name: "",
        password: "",
        role: "portfolio_owner",
        portfolio_slug: "",
        portfolio_title: "",
        headline: "",
      });
      setCreateAvatarFile(null);
      setCreateAvatarPreview(null);
      setCreateCvFile(null);
      await fetchUsers();
      if (onSaved) onSaved();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to create user");
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUser) return;
    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch(`/api/v1/admin/users/${selectedUser.user.id}/reset-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ new_password: resetPassword }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.detail || "Failed to reset password");
      }

      setStatusMessage(`Password updated for ${selectedUser.user.email}. Previous sessions revoked.`);
      setTimeout(() => setStatusMessage(null), 4000);
      setIsResetModalOpen(false);
      setResetPassword("");
      setSelectedUser(null);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Password reset failed");
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUser) return;
    setSubmitting(true);
    setError(null);
    setEditFileError(null);

    try {
      const formData = new FormData();
      formData.append("full_name", editForm.full_name);
      formData.append("role", editForm.role);
      formData.append("is_active", String(editForm.is_active));
      if (editForm.headline !== undefined) {
        formData.append("headline", editForm.headline);
      }
      if (editAvatarFile) {
        formData.append("avatar_file", editAvatarFile);
      } else if (editRemoveAvatar) {
        formData.append("remove_avatar", "true");
      }
      if (editCvFile) {
        formData.append("cv_file", editCvFile);
      } else if (editRemoveCv) {
        formData.append("remove_cv", "true");
      }

      const res = await fetch(`/api/v1/admin/users/${selectedUser.user.id}`, {
        method: "PATCH",
        credentials: "include",
        body: formData,
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.detail || "Failed to update user");
      }

      setStatusMessage(`User "${selectedUser.user.email}" updated successfully.`);
      setTimeout(() => setStatusMessage(null), 4000);
      setIsEditModalOpen(false);
      setSelectedUser(null);
      setEditAvatarFile(null);
      setEditAvatarPreview(null);
      setEditRemoveAvatar(false);
      setEditCvFile(null);
      setEditRemoveCv(false);
      await fetchUsers();
      if (onSaved) onSaved();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Update failed");
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (userItem: AdminUserDetail) => {
    try {
      const res = await fetch(`/api/v1/admin/users/${userItem.user.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ is_active: !userItem.user.is_active }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.detail || "Failed to toggle status");
      }

      await fetchUsers();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Status toggle failed");
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/v1/admin/users/${deleteTarget.user.id}`, {
        method: "DELETE",
        credentials: "include",
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.detail || "Failed to delete user account");
      }

      setStatusMessage(`User ${deleteTarget.user.email} and owned data removed.`);
      setTimeout(() => setStatusMessage(null), 4000);
      setDeleteTarget(null);
      await fetchUsers();
      if (onSaved) onSaved();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Delete failed");
    } finally {
      setDeleting(false);
    }
  };

  // Filtered users
  const filteredUsers = users.filter((item) => {
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      item.user.full_name.toLowerCase().includes(q) ||
      item.user.email.toLowerCase().includes(q) ||
      (item.portfolio?.slug.toLowerCase().includes(q) ?? false);

    const matchesRole = roleFilter === "all" || item.user.role === roleFilter;
    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "active" && item.user.is_active) ||
      (statusFilter === "inactive" && !item.user.is_active);

    return matchesSearch && matchesRole && matchesStatus;
  });

  const totalUsers = users.length;
  const activeTenants = users.filter((u) => u.user.is_active).length;
  const totalSuperadmins = users.filter((u) => u.user.role === "superadmin").length;

  return (
    <div className="space-y-6">
      {/* Header & Stats Banner */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-5 border-b border-gray-800">
        <div>
          <h2 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
            <Users className="w-5 h-5 text-purple-400" />
            <span>User & Multi-Tenant Registry</span>
            <span className="px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 text-[11px] font-bold border border-purple-500/30">
              SuperAdmin
            </span>
          </h2>
          <p className="text-xs text-gray-400 mt-1">
            Provision tenant accounts, upload avatar and CV documents, assign portfolio slugs, and manage roles.
          </p>
        </div>

        <button
          onClick={() => {
            setCreateForm({
              email: "",
              full_name: "",
              password: generateRandomPassword(),
              role: "portfolio_owner",
              portfolio_slug: "",
              portfolio_title: "",
              headline: "",
            });
            setCreateAvatarFile(null);
            setCreateAvatarPreview(null);
            setCreateCvFile(null);
            setCreateFileError(null);
            setIsCreateModalOpen(true);
          }}
          className="inline-flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold shadow-lg shadow-purple-600/30 transition-all cursor-pointer"
        >
          <UserPlus className="w-4 h-4" />
          <span>Provision New User</span>
        </button>
      </div>

      {/* Metrics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 rounded-xl bg-gray-900/40 border border-gray-800/80 flex items-center justify-between">
          <div>
            <div className="text-xs font-medium text-gray-400">Total Accounts</div>
            <div className="text-2xl font-bold text-white mt-1">{totalUsers}</div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
            <Users className="w-5 h-5" />
          </div>
        </div>

        <div className="p-4 rounded-xl bg-gray-900/40 border border-gray-800/80 flex items-center justify-between">
          <div>
            <div className="text-xs font-medium text-gray-400">Active Tenants</div>
            <div className="text-2xl font-bold text-emerald-400 mt-1">{activeTenants}</div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        <div className="p-4 rounded-xl bg-gray-900/40 border border-gray-800/80 flex items-center justify-between">
          <div>
            <div className="text-xs font-medium text-gray-400">Platform SuperAdmins</div>
            <div className="text-2xl font-bold text-purple-400 mt-1">{totalSuperadmins}</div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400">
            <Shield className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Feedback Messages */}
      {statusMessage && (
        <div className="p-3.5 rounded-xl bg-emerald-950/60 border border-emerald-700 text-emerald-300 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-950/60 border border-rose-800 text-rose-300 text-xs flex items-center gap-2">
          <XCircle className="w-4 h-4 text-rose-400 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by name, email, or portfolio slug..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 rounded-xl bg-gray-900/70 border border-gray-800 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-purple-500"
          />
        </div>

        <div className="flex items-center gap-2">
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="px-3 py-2 rounded-xl bg-gray-900/70 border border-gray-800 text-xs text-gray-300 focus:outline-none focus:border-purple-500"
          >
            <option value="all">All Roles</option>
            <option value="portfolio_owner">Portfolio Owners</option>
            <option value="superadmin">SuperAdmins</option>
            <option value="editor">Editors</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-xl bg-gray-900/70 border border-gray-800 text-xs text-gray-300 focus:outline-none focus:border-purple-500"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active Only</option>
            <option value="inactive">Deactivated Only</option>
          </select>
        </div>
      </div>

      {/* Users Table */}
      {loading ? (
        <div className="p-16 text-center text-gray-400 flex items-center justify-center space-x-2">
          <Loader2 className="w-5 h-5 animate-spin text-purple-500" />
          <span className="text-xs">Loading multi-tenant registry...</span>
        </div>
      ) : filteredUsers.length === 0 ? (
        <div className="p-12 text-center rounded-2xl bg-gray-900/20 border border-gray-800/80">
          <Users className="w-8 h-8 text-gray-600 mx-auto mb-2" />
          <p className="text-xs text-gray-400">No user accounts found matching your filters.</p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-gray-800/80 bg-gray-900/30">
          <table className="w-full text-left text-xs">
            <thead className="bg-gray-950/60 border-b border-gray-800/80 text-[11px] font-mono uppercase text-gray-400">
              <tr>
                <th className="py-3 px-4">User</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4">Portfolio Slug</th>
                <th className="py-3 px-4">CV / Resume</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Last Login</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800/60">
              {filteredUsers.map((item) => {
                const u = item.user;
                const p = item.portfolio;
                const prof = item.profile;
                const initials = u.full_name
                  .split(" ")
                  .map((n) => n[0])
                  .join("")
                  .toUpperCase()
                  .slice(0, 2);

                return (
                  <tr key={u.id} className="hover:bg-gray-800/30 transition-colors">
                    {/* User Info with Avatar Thumbnail */}
                    <td className="py-3 px-4">
                      <div className="flex items-center space-x-3">
                        {prof?.avatar_url ? (
                          <img
                            src={prof.avatar_url}
                            alt={u.full_name}
                            className="w-8 h-8 rounded-full object-cover border border-purple-500/40 bg-gray-950"
                            onError={(e) => {
                              // Fallback to initials if image fails
                              (e.target as HTMLElement).style.display = "none";
                            }}
                          />
                        ) : (
                          <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-purple-600/30 to-blue-600/30 border border-purple-500/30 flex items-center justify-center font-bold text-white text-[11px] shrink-0">
                            {initials}
                          </div>
                        )}
                        <div>
                          <div className="font-semibold text-white flex items-center gap-1.5">
                            <span>{u.full_name}</span>
                            {prof?.job_availability && (
                              <span
                                className={`w-2 h-2 rounded-full ${
                                  prof.job_availability === "available"
                                    ? "bg-emerald-400"
                                    : "bg-rose-400"
                                }`}
                                title={`Job status: ${prof.job_availability}`}
                              />
                            )}
                          </div>
                          <div className="text-[11px] text-gray-400 font-mono">{u.email}</div>
                        </div>
                      </div>
                    </td>

                    {/* Role Badge */}
                    <td className="py-3 px-4">
                      {u.role === "superadmin" ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-purple-950/80 text-purple-300 border border-purple-800/80">
                          <Shield className="w-3 h-3 text-purple-400" /> SuperAdmin
                        </span>
                      ) : u.role === "editor" ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium bg-cyan-950/80 text-cyan-300 border border-cyan-800/80">
                          Editor
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium bg-blue-950/80 text-blue-300 border border-blue-800/80">
                          Portfolio Owner
                        </span>
                      )}
                    </td>

                    {/* Portfolio Slug */}
                    <td className="py-3 px-4">
                      {p ? (
                        <div className="flex items-center space-x-1.5">
                          <a
                            href={`/p/${p.slug}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-mono text-blue-400 hover:text-blue-300 hover:underline flex items-center gap-1"
                          >
                            <span>/{p.slug}</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                          {p.is_default && (
                            <span className="text-[9px] bg-amber-500/10 text-amber-400 px-1.5 py-0.2 rounded border border-amber-500/20">
                              Default
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="text-gray-500 font-mono text-[11px]">No portfolio</span>
                      )}
                    </td>

                    {/* CV Document */}
                    <td className="py-3 px-4">
                      {prof?.cv_url || prof?.cv_media_id ? (
                        <a
                          href={`/api/v1/admin/users/${u.id}/cv`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-semibold bg-purple-950/70 text-purple-200 border border-purple-800/80 hover:bg-purple-900/60 transition-colors"
                          title={prof.cv_filename ? `Download ${prof.cv_filename}` : "View uploaded CV"}
                        >
                          <FileText className="w-3 h-3 text-purple-400" />
                          <span className="max-w-[110px] truncate">
                            {prof.cv_filename || "Download CV"}
                          </span>
                          <Download className="w-2.5 h-2.5 text-purple-300 ml-0.5" />
                        </a>
                      ) : (
                        <span className="text-gray-500 text-[11px]">No CV</span>
                      )}
                    </td>

                    {/* Status Toggle */}
                    <td className="py-3 px-4">
                      <button
                        onClick={() => handleToggleActive(item)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-semibold transition-all cursor-pointer ${
                          u.is_active
                            ? "bg-emerald-950/80 text-emerald-300 border border-emerald-800/80 hover:bg-emerald-900/60"
                            : "bg-gray-800 text-gray-400 border border-gray-700 hover:bg-gray-700"
                        }`}
                        title="Click to toggle status"
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            u.is_active ? "bg-emerald-400" : "bg-gray-500"
                          }`}
                        />
                        <span>{u.is_active ? "Active" : "Deactivated"}</span>
                      </button>
                    </td>

                    {/* Last Login */}
                    <td className="py-3 px-4 font-mono text-gray-400 text-[11px]">
                      {u.last_login_at
                        ? new Date(u.last_login_at).toLocaleDateString()
                        : "Never"}
                    </td>

                    {/* Actions */}
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end space-x-1">
                        <button
                          onClick={() => {
                            setSelectedUser(item);
                            setResetPassword(generateRandomPassword());
                            setIsResetModalOpen(true);
                          }}
                          className="p-1.5 rounded-lg text-gray-400 hover:text-amber-300 hover:bg-amber-950/30 transition-colors"
                          title="Reset Password"
                        >
                          <KeyRound className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => {
                            setSelectedUser(item);
                            setEditForm({
                              full_name: u.full_name,
                              role: u.role,
                              is_active: u.is_active,
                              headline: prof?.headline || "",
                            });
                            setEditAvatarFile(null);
                            setEditAvatarPreview(prof?.avatar_url || null);
                            setEditRemoveAvatar(false);
                            setEditCvFile(null);
                            setEditRemoveCv(false);
                            setEditFileError(null);
                            setIsEditModalOpen(true);
                          }}
                          className="p-1.5 rounded-lg text-gray-400 hover:text-blue-300 hover:bg-blue-950/30 transition-colors"
                          title="Edit User & Files"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setDeleteTarget(item)}
                          className="p-1.5 rounded-lg text-gray-400 hover:text-rose-400 hover:bg-rose-950/30 transition-colors"
                          title="Delete User"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal 1: Provision New User (with Avatar & CV uploads) */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto">
          <div className="w-full max-w-lg bg-gray-900 border border-gray-800 rounded-2xl shadow-2xl p-6 space-y-4 my-8">
            <div className="flex items-center justify-between pb-3 border-b border-gray-800">
              <div className="flex items-center space-x-2.5">
                <div className="w-8 h-8 rounded-lg bg-purple-500/20 text-purple-400 flex items-center justify-center">
                  <UserPlus className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">Provision Tenant Account</h3>
                  <p className="text-[11px] text-gray-400">Creates user, portfolio, avatar image & CV document</p>
                </div>
              </div>
              <button
                onClick={() => setIsCreateModalOpen(false)}
                className="text-gray-400 hover:text-white text-sm"
              >
                ✕
              </button>
            </div>

            {createFileError && (
              <div className="p-3 rounded-xl bg-rose-950/70 border border-rose-800 text-rose-300 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                <span>{createFileError}</span>
              </div>
            )}

            <form onSubmit={handleCreateUser} className="space-y-3.5 text-xs">
              <div>
                <label className="block text-gray-300 font-medium mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={createForm.full_name}
                  onChange={(e) => handleNameChangeForSlug(e.target.value)}
                  placeholder="e.g. Sarah Connor"
                  className="w-full px-3 py-2 rounded-xl bg-gray-950 border border-gray-800 text-white placeholder-gray-500 focus:outline-none focus:border-purple-500"
                />
              </div>

              <div>
                <label className="block text-gray-300 font-medium mb-1">Email Address *</label>
                <input
                  type="email"
                  required
                  value={createForm.email}
                  onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })}
                  placeholder="sarah.dev@example.com"
                  className="w-full px-3 py-2 rounded-xl bg-gray-950 border border-gray-800 text-white placeholder-gray-500 focus:outline-none focus:border-purple-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-gray-300 font-medium mb-1">Role *</label>
                  <select
                    value={createForm.role}
                    onChange={(e) => setCreateForm({ ...createForm, role: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-gray-950 border border-gray-800 text-white focus:outline-none focus:border-purple-500"
                  >
                    <option value="portfolio_owner">Portfolio Owner</option>
                    <option value="superadmin">SuperAdmin</option>
                    <option value="editor">Editor</option>
                  </select>
                </div>

                <div>
                  <label className="block text-gray-300 font-medium mb-1">Portfolio Slug *</label>
                  <input
                    type="text"
                    required
                    pattern="^[a-z0-9-]+$"
                    value={createForm.portfolio_slug}
                    onChange={(e) => setCreateForm({ ...createForm, portfolio_slug: e.target.value })}
                    placeholder="sarah-connor"
                    className="w-full px-3 py-2 rounded-xl bg-gray-950 border border-gray-800 text-white font-mono placeholder-gray-500 focus:outline-none focus:border-purple-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-gray-300 font-medium mb-1">Professional Headline (Optional)</label>
                <input
                  type="text"
                  value={createForm.headline}
                  onChange={(e) => setCreateForm({ ...createForm, headline: e.target.value })}
                  placeholder="e.g. Senior Machine Learning Engineer"
                  className="w-full px-3 py-2 rounded-xl bg-gray-950 border border-gray-800 text-white placeholder-gray-500 focus:outline-none focus:border-purple-500"
                />
              </div>

              {/* Profile Image Upload */}
              <div className="p-3 rounded-xl bg-gray-950/60 border border-gray-800/80 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-gray-300 font-medium flex items-center gap-1.5">
                    <ImageIcon className="w-3.5 h-3.5 text-purple-400" />
                    <span>Profile Image (Optional)</span>
                  </label>
                  <span className="text-[10px] text-gray-500 font-mono">JPG, PNG, WebP &bull; Max 5MB</span>
                </div>

                <input
                  type="file"
                  ref={createAvatarInputRef}
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    handleAvatarSelect(f, setCreateAvatarFile, setCreateAvatarPreview, setCreateFileError);
                  }}
                />

                {createAvatarPreview ? (
                  <div className="flex items-center justify-between p-2 rounded-lg bg-gray-900 border border-gray-800">
                    <div className="flex items-center space-x-3">
                      <img
                        src={createAvatarPreview}
                        alt="Preview"
                        className="w-10 h-10 rounded-full object-cover border border-purple-500/50"
                      />
                      <div>
                        <div className="text-xs text-white font-medium max-w-[200px] truncate">
                          {createAvatarFile?.name}
                        </div>
                        <div className="text-[10px] text-gray-400">
                          {createAvatarFile ? formatFileSize(createAvatarFile.size) : ""}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setCreateAvatarFile(null);
                        setCreateAvatarPreview(null);
                        if (createAvatarInputRef.current) createAvatarInputRef.current.value = "";
                      }}
                      className="p-1 rounded-lg text-gray-400 hover:text-rose-400 hover:bg-rose-950/30"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => createAvatarInputRef.current?.click()}
                    className="w-full py-3 px-4 rounded-lg border border-dashed border-gray-700 hover:border-purple-500/70 bg-gray-900/40 hover:bg-gray-900/80 transition-all flex items-center justify-center space-x-2 text-gray-400 hover:text-purple-300 cursor-pointer"
                  >
                    <UploadCloud className="w-4 h-4" />
                    <span className="text-xs font-medium">Click to upload avatar</span>
                  </button>
                )}
              </div>

              {/* CV Document Upload */}
              <div className="p-3 rounded-xl bg-gray-950/60 border border-gray-800/80 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-gray-300 font-medium flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5 text-blue-400" />
                    <span>CV / Resume PDF (Optional)</span>
                  </label>
                  <span className="text-[10px] text-gray-500 font-mono">PDF &bull; Max 15MB</span>
                </div>

                <input
                  type="file"
                  ref={createCvInputRef}
                  accept="application/pdf,.pdf"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    handleCvSelect(f, setCreateCvFile, setCreateFileError);
                  }}
                />

                {createCvFile ? (
                  <div className="flex items-center justify-between p-2 rounded-lg bg-gray-900 border border-gray-800">
                    <div className="flex items-center space-x-2.5">
                      <div className="w-8 h-8 rounded-lg bg-blue-500/20 text-blue-400 flex items-center justify-center">
                        <FileText className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="text-xs text-white font-medium max-w-[220px] truncate">
                          {createCvFile.name}
                        </div>
                        <div className="text-[10px] text-gray-400 font-mono">
                          {formatFileSize(createCvFile.size)}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setCreateCvFile(null);
                        if (createCvInputRef.current) createCvInputRef.current.value = "";
                      }}
                      className="p-1 rounded-lg text-gray-400 hover:text-rose-400 hover:bg-rose-950/30"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => createCvInputRef.current?.click()}
                    className="w-full py-3 px-4 rounded-lg border border-dashed border-gray-700 hover:border-blue-500/70 bg-gray-900/40 hover:bg-gray-900/80 transition-all flex items-center justify-center space-x-2 text-gray-400 hover:text-blue-300 cursor-pointer"
                  >
                    <UploadCloud className="w-4 h-4" />
                    <span className="text-xs font-medium">Click to select CV document</span>
                  </button>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-gray-300 font-medium">Temporary Password *</label>
                  <button
                    type="button"
                    onClick={() => setCreateForm({ ...createForm, password: generateRandomPassword() })}
                    className="text-[10px] text-purple-400 hover:text-purple-300 flex items-center gap-1 font-mono"
                  >
                    <Sparkles className="w-3 h-3" /> Generate
                  </button>
                </div>
                <div className="relative">
                  <input
                    type="text"
                    required
                    minLength={8}
                    value={createForm.password}
                    onChange={(e) => setCreateForm({ ...createForm, password: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-gray-950 border border-gray-800 text-amber-300 font-mono text-xs focus:outline-none focus:border-purple-500"
                  />
                </div>
                <p className="text-[10px] text-gray-500 mt-1">Provide this password to the tenant for their initial login.</p>
              </div>

              <div className="pt-3 border-t border-gray-800 flex items-center justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-gray-800 hover:bg-gray-700 text-gray-300 text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-semibold text-xs shadow-lg shadow-purple-600/30 disabled:opacity-50"
                >
                  {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <UserPlus className="w-4 h-4" />}
                  <span>{submitting ? "Provisioning..." : "Create Account"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 2: Reset Password */}
      {isResetModalOpen && selectedUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="w-full max-w-md bg-gray-900 border border-gray-800 rounded-2xl shadow-2xl p-6 space-y-4">
            <div className="flex items-center space-x-2.5 pb-3 border-b border-gray-800">
              <div className="w-8 h-8 rounded-lg bg-amber-500/20 text-amber-400 flex items-center justify-center">
                <KeyRound className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">Reset Account Password</h3>
                <p className="text-[11px] text-gray-400 truncate max-w-xs">{selectedUser.user.email}</p>
              </div>
            </div>

            <form onSubmit={handleResetPassword} className="space-y-4 text-xs">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-gray-300 font-medium">New Password</label>
                  <button
                    type="button"
                    onClick={() => setResetPassword(generateRandomPassword())}
                    className="text-[10px] text-amber-400 hover:text-amber-300 flex items-center gap-1 font-mono"
                  >
                    <Sparkles className="w-3 h-3" /> Re-roll
                  </button>
                </div>
                <input
                  type="text"
                  required
                  minLength={8}
                  value={resetPassword}
                  onChange={(e) => setResetPassword(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-gray-950 border border-gray-800 text-amber-300 font-mono text-xs focus:outline-none focus:border-amber-500"
                />
                <p className="text-[10px] text-gray-500 mt-1">
                  Changing the password increments the user's token version, instantly terminating all existing sessions.
                </p>
              </div>

              <div className="pt-2 border-t border-gray-800 flex items-center justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setIsResetModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-gray-800 hover:bg-gray-700 text-gray-300 text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-semibold text-xs shadow-lg shadow-amber-600/30 disabled:opacity-50"
                >
                  {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Lock className="w-4 h-4" />}
                  <span>{submitting ? "Resetting..." : "Apply New Password"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 3: Edit User & Profile Media */}
      {isEditModalOpen && selectedUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto">
          <div className="w-full max-w-lg bg-gray-900 border border-gray-800 rounded-2xl shadow-2xl p-6 space-y-4 my-8">
            <div className="flex items-center space-x-2.5 pb-3 border-b border-gray-800">
              <div className="w-8 h-8 rounded-lg bg-blue-500/20 text-blue-400 flex items-center justify-center">
                <Edit2 className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">Edit User & Profile</h3>
                <p className="text-[11px] text-gray-400">{selectedUser.user.email}</p>
              </div>
            </div>

            {editFileError && (
              <div className="p-3 rounded-xl bg-rose-950/70 border border-rose-800 text-rose-300 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                <span>{editFileError}</span>
              </div>
            )}

            <form onSubmit={handleEditUser} className="space-y-3.5 text-xs">
              <div>
                <label className="block text-gray-300 font-medium mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={editForm.full_name}
                  onChange={(e) => setEditForm({ ...editForm, full_name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-gray-950 border border-gray-800 text-white focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-gray-300 font-medium mb-1">Role</label>
                <select
                  value={editForm.role}
                  onChange={(e) => setEditForm({ ...editForm, role: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-gray-950 border border-gray-800 text-white focus:outline-none focus:border-blue-500"
                >
                  <option value="portfolio_owner">Portfolio Owner</option>
                  <option value="superadmin">SuperAdmin</option>
                  <option value="editor">Editor</option>
                </select>
              </div>

              <div>
                <label className="block text-gray-300 font-medium mb-1">Headline</label>
                <input
                  type="text"
                  value={editForm.headline}
                  onChange={(e) => setEditForm({ ...editForm, headline: e.target.value })}
                  placeholder="e.g. Lead Architect"
                  className="w-full px-3 py-2 rounded-xl bg-gray-950 border border-gray-800 text-white focus:outline-none focus:border-blue-500"
                />
              </div>

              {/* Profile Image Edit / Replace / Remove */}
              <div className="p-3 rounded-xl bg-gray-950/60 border border-gray-800/80 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-gray-300 font-medium flex items-center gap-1.5">
                    <ImageIcon className="w-3.5 h-3.5 text-purple-400" />
                    <span>Profile Image</span>
                  </label>
                  <span className="text-[10px] text-gray-500 font-mono">Max 5MB</span>
                </div>

                <input
                  type="file"
                  ref={editAvatarInputRef}
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    handleAvatarSelect(
                      f,
                      (file) => {
                        setEditAvatarFile(file);
                        setEditRemoveAvatar(false);
                      },
                      setEditAvatarPreview,
                      setEditFileError
                    );
                  }}
                />

                {editAvatarPreview && !editRemoveAvatar ? (
                  <div className="flex items-center justify-between p-2 rounded-lg bg-gray-900 border border-gray-800">
                    <div className="flex items-center space-x-3">
                      <img
                        src={editAvatarPreview}
                        alt="Avatar Preview"
                        className="w-10 h-10 rounded-full object-cover border border-purple-500/50"
                      />
                      <div>
                        <div className="text-xs text-white font-medium max-w-[200px] truncate">
                          {editAvatarFile ? editAvatarFile.name : "Current Avatar"}
                        </div>
                        <div className="text-[10px] text-gray-400">
                          {editAvatarFile ? formatFileSize(editAvatarFile.size) : "Saved"}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center space-x-1">
                      <button
                        type="button"
                        onClick={() => editAvatarInputRef.current?.click()}
                        className="px-2 py-1 rounded-md text-[10px] text-purple-300 hover:bg-purple-950/50 border border-purple-800/50"
                      >
                        Replace
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditAvatarFile(null);
                          setEditAvatarPreview(null);
                          setEditRemoveAvatar(true);
                          if (editAvatarInputRef.current) editAvatarInputRef.current.value = "";
                        }}
                        className="p-1 rounded-lg text-gray-400 hover:text-rose-400 hover:bg-rose-950/30"
                        title="Remove avatar"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => editAvatarInputRef.current?.click()}
                      className="flex-1 py-2.5 px-3 rounded-lg border border-dashed border-gray-700 hover:border-purple-500/70 bg-gray-900/40 hover:bg-gray-900/80 transition-all flex items-center justify-center space-x-2 text-gray-400 hover:text-purple-300 cursor-pointer"
                    >
                      <UploadCloud className="w-4 h-4" />
                      <span className="text-xs font-medium">Upload new avatar</span>
                    </button>
                    {editRemoveAvatar && (
                      <span className="ml-2 text-[10px] text-amber-400 bg-amber-950/40 px-2 py-1 rounded border border-amber-800/40">
                        Marked for removal
                      </span>
                    )}
                  </div>
                )}
              </div>

              {/* CV Document Edit / Replace / Remove */}
              <div className="p-3 rounded-xl bg-gray-950/60 border border-gray-800/80 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-gray-300 font-medium flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5 text-blue-400" />
                    <span>CV / Resume Document</span>
                  </label>
                  <span className="text-[10px] text-gray-500 font-mono">PDF &bull; Max 15MB</span>
                </div>

                <input
                  type="file"
                  ref={editCvInputRef}
                  accept="application/pdf,.pdf"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    handleCvSelect(
                      f,
                      (file) => {
                        setEditCvFile(file);
                        setEditRemoveCv(false);
                      },
                      setEditFileError
                    );
                  }}
                />

                {(editCvFile || selectedUser.profile?.cv_url || selectedUser.profile?.cv_media_id) && !editRemoveCv ? (
                  <div className="flex items-center justify-between p-2 rounded-lg bg-gray-900 border border-gray-800">
                    <div className="flex items-center space-x-2.5">
                      <div className="w-8 h-8 rounded-lg bg-blue-500/20 text-blue-400 flex items-center justify-center">
                        <FileText className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="text-xs text-white font-medium max-w-[200px] truncate">
                          {editCvFile
                            ? editCvFile.name
                            : selectedUser.profile?.cv_filename || "Current CV Document"}
                        </div>
                        <div className="text-[10px] text-gray-400 font-mono">
                          {editCvFile ? formatFileSize(editCvFile.size) : "Saved in profile"}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center space-x-1">
                      <button
                        type="button"
                        onClick={() => editCvInputRef.current?.click()}
                        className="px-2 py-1 rounded-md text-[10px] text-blue-300 hover:bg-blue-950/50 border border-blue-800/50"
                      >
                        Replace
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditCvFile(null);
                          setEditRemoveCv(true);
                          if (editCvInputRef.current) editCvInputRef.current.value = "";
                        }}
                        className="p-1 rounded-lg text-gray-400 hover:text-rose-400 hover:bg-rose-950/30"
                        title="Remove CV"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => editCvInputRef.current?.click()}
                      className="flex-1 py-2.5 px-3 rounded-lg border border-dashed border-gray-700 hover:border-blue-500/70 bg-gray-900/40 hover:bg-gray-900/80 transition-all flex items-center justify-center space-x-2 text-gray-400 hover:text-blue-300 cursor-pointer"
                    >
                      <UploadCloud className="w-4 h-4" />
                      <span className="text-xs font-medium">Upload new CV PDF</span>
                    </button>
                    {editRemoveCv && (
                      <span className="ml-2 text-[10px] text-amber-400 bg-amber-950/40 px-2 py-1 rounded border border-amber-800/40">
                        Marked for removal
                      </span>
                    )}
                  </div>
                )}
              </div>

              <div className="pt-2">
                <label className="flex items-center space-x-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editForm.is_active}
                    onChange={(e) => setEditForm({ ...editForm, is_active: e.target.checked })}
                    className="w-4 h-4 rounded text-purple-600 bg-gray-950 border-gray-800 focus:ring-0"
                  />
                  <span className="text-gray-300">Account Active (Can log in to Studio)</span>
                </label>
              </div>

              <div className="pt-3 border-t border-gray-800 flex items-center justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-gray-800 hover:bg-gray-700 text-gray-300 text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs shadow-lg shadow-blue-600/30 disabled:opacity-50"
                >
                  {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                  <span>{submitting ? "Saving..." : "Save Changes"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete User Modal */}
      <DeleteConfirmModal
        isOpen={!!deleteTarget}
        title="Delete Tenant Account"
        message="Are you sure you want to permanently delete this user account? All of their owned portfolios, published releases, and media will be permanently removed. This action cannot be undone."
        itemName={deleteTarget ? `${deleteTarget.user.full_name} (${deleteTarget.user.email})` : undefined}
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
