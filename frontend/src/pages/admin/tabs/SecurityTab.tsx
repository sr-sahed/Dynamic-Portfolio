import React, { useState, useEffect, useRef } from "react";
import { useAuth } from "../../../context/AuthContext";
import {
  KeyRound,
  Shield,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Lock,
  User,
  Clock,
  Upload,
  Trash2,
  FileText,
  Download,
} from "lucide-react";

const MAX_AVATAR_SIZE = 5 * 1024 * 1024; // 5MB
const MAX_CV_SIZE = 15 * 1024 * 1024; // 15MB
const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function SecurityTab() {
  const { user, refreshSession } = useAuth();

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Profile Picture & CV state
  const [profileMedia, setProfileMedia] = useState<{
    avatar_url: string | null;
    avatar_media_id: string | null;
    cv_url: string | null;
    cv_media_id: string | null;
    cv_filename: string | null;
  }>({
    avatar_url: null,
    avatar_media_id: null,
    cv_url: null,
    cv_media_id: null,
    cv_filename: null,
  });
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [removingAvatar, setRemovingAvatar] = useState(false);
  const [uploadingCv, setUploadingCv] = useState(false);
  const [removingCv, setRemovingCv] = useState(false);
  const [mediaMsg, setMediaMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const avatarInputRef = useRef<HTMLInputElement | null>(null);
  const cvInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    fetch("/api/v1/admin/profile", { credentials: "include" })
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load profile assets");
        return res.json();
      })
      .then((data) => {
        setProfileMedia({
          avatar_url: data.avatar_url || null,
          avatar_media_id: data.avatar_media_id || null,
          cv_url: data.cv_url || null,
          cv_media_id: data.cv_media_id || null,
          cv_filename: data.cv_filename || null,
        });
      })
      .catch(() => {});
  }, []);

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setMediaMsg({
        type: "error",
        text: "Please select a valid image format (JPEG, PNG, WebP, or GIF).",
      });
      return;
    }

    if (file.size > MAX_AVATAR_SIZE) {
      setMediaMsg({
        type: "error",
        text: `Profile photo is too large (${formatFileSize(file.size)}). Maximum permitted size is 5MB.`,
      });
      return;
    }

    setUploadingAvatar(true);
    setMediaMsg(null);

    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch("/api/v1/admin/profile/avatar", {
        method: "POST",
        body: formData,
        credentials: "include",
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.detail || "Avatar upload failed");
      }
      const updatedProfile = await res.json();
      setProfileMedia((prev) => ({
        ...prev,
        avatar_media_id: updatedProfile.avatar_media_id,
        avatar_url: updatedProfile.avatar_url,
      }));
      setMediaMsg({ type: "success", text: "Profile picture uploaded and updated successfully!" });
    } catch (err: unknown) {
      setMediaMsg({ type: "error", text: err instanceof Error ? err.message : "Upload failed" });
    } finally {
      setUploadingAvatar(false);
      if (avatarInputRef.current) avatarInputRef.current.value = "";
    }
  };

  const handleAvatarRemove = async () => {
    setRemovingAvatar(true);
    setMediaMsg(null);
    try {
      const res = await fetch("/api/v1/admin/profile/avatar", {
        method: "DELETE",
        credentials: "include",
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.detail || "Failed to remove avatar");
      }
      setProfileMedia((prev) => ({
        ...prev,
        avatar_media_id: null,
        avatar_url: null,
      }));
      setMediaMsg({ type: "success", text: "Profile picture removed successfully." });
    } catch (err: unknown) {
      setMediaMsg({ type: "error", text: err instanceof Error ? err.message : "Failed to remove avatar" });
    } finally {
      setRemovingAvatar(false);
    }
  };

  const handleCvUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
    if (!isPdf) {
      setMediaMsg({
        type: "error",
        text: "Please select a valid PDF file for your CV / Resume document.",
      });
      return;
    }

    if (file.size > MAX_CV_SIZE) {
      setMediaMsg({
        type: "error",
        text: `CV document is too large (${formatFileSize(file.size)}). Maximum permitted size is 15MB.`,
      });
      return;
    }

    setUploadingCv(true);
    setMediaMsg(null);

    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch("/api/v1/admin/profile/cv", {
        method: "POST",
        body: formData,
        credentials: "include",
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.detail || "CV upload failed");
      }
      const updatedProfile = await res.json();
      setProfileMedia((prev) => ({
        ...prev,
        cv_media_id: updatedProfile.cv_media_id,
        cv_url: updatedProfile.cv_url,
        cv_filename: updatedProfile.cv_filename || file.name,
      }));
      setMediaMsg({ type: "success", text: "CV document uploaded and updated successfully!" });
    } catch (err: unknown) {
      setMediaMsg({ type: "error", text: err instanceof Error ? err.message : "Upload failed" });
    } finally {
      setUploadingCv(false);
      if (cvInputRef.current) cvInputRef.current.value = "";
    }
  };

  const handleCvRemove = async () => {
    setRemovingCv(true);
    setMediaMsg(null);
    try {
      const res = await fetch("/api/v1/admin/profile/cv", {
        method: "DELETE",
        credentials: "include",
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.detail || "Failed to remove CV");
      }
      setProfileMedia((prev) => ({
        ...prev,
        cv_media_id: null,
        cv_url: null,
        cv_filename: null,
      }));
      setMediaMsg({ type: "success", text: "CV document removed successfully." });
    } catch (err: unknown) {
      setMediaMsg({ type: "error", text: err instanceof Error ? err.message : "Failed to remove CV" });
    } finally {
      setRemovingCv(false);
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (newPassword.length < 8) {
      setError("New password must be at least 8 characters long.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("New password and confirmation do not match.");
      return;
    }

    try {
      setLoading(true);
      const res = await fetch("/api/v1/auth/password", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          current_password: currentPassword,
          new_password: newPassword,
        }),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(data.detail || "Failed to update password.");
      }

      setSuccess("Password updated successfully! Your active session has been renewed.");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      if (refreshSession) refreshSession();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to update password.");
    } finally {
      setLoading(false);
    }
  };

  const isSuperAdmin = user?.is_superuser || user?.role === "superadmin";

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="p-6 rounded-2xl bg-gradient-to-r from-blue-900/20 via-indigo-900/10 to-transparent border border-gray-800/80 backdrop-blur-sm">
        <div className="flex items-center space-x-3 mb-2">
          <div className="w-10 h-10 rounded-xl bg-blue-600/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
            <Shield className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-white tracking-tight">Account & Security</h2>
            <p className="text-xs text-gray-400">
              Manage your credentials, profile assets (photo & CV), and verify permissions.
            </p>
          </div>
        </div>
      </div>

      {/* Account Info Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-5 rounded-xl bg-gray-900/40 border border-gray-800/80">
          <div className="flex items-center space-x-2 text-xs text-gray-400 mb-2">
            <User className="w-4 h-4 text-blue-400" />
            <span>Profile Identity</span>
          </div>
          <div className="text-sm font-semibold text-white truncate">{user?.full_name}</div>
          <div className="text-xs text-gray-400 font-mono mt-0.5 truncate">{user?.email}</div>
        </div>

        <div className="p-5 rounded-xl bg-gray-900/40 border border-gray-800/80">
          <div className="flex items-center space-x-2 text-xs text-gray-400 mb-2">
            <Shield className="w-4 h-4 text-purple-400" />
            <span>Assigned Role</span>
          </div>
          <div className="flex items-center space-x-2">
            <span
              className={`px-2 py-0.5 rounded text-xs font-mono uppercase tracking-wider font-semibold ${
                isSuperAdmin
                  ? "bg-rose-950/80 text-rose-300 border border-rose-800/60"
                  : "bg-blue-950/80 text-blue-300 border border-blue-800/60"
              }`}
            >
              {user?.role || (user?.is_superuser ? "superadmin" : "portfolio_owner")}
            </span>
          </div>
          <p className="text-[11px] text-gray-400 mt-1">
            {isSuperAdmin
              ? "Full platform administrative authority and user provisioning rights."
              : "Isolated portfolio ownership and content modification authority."}
          </p>
        </div>

        <div className="p-5 rounded-xl bg-gray-900/40 border border-gray-800/80">
          <div className="flex items-center space-x-2 text-xs text-gray-400 mb-2">
            <Clock className="w-4 h-4 text-emerald-400" />
            <span>Session Status</span>
          </div>
          <div className="text-xs text-emerald-400 flex items-center space-x-1.5 font-medium">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>Active (Token Version #{user?.token_version ?? 1})</span>
          </div>
          <p className="text-[11px] text-gray-400 mt-1">
            {user?.last_login_at
              ? `Last login: ${new Date(user.last_login_at).toLocaleString()}`
              : "Protected by cryptographically signed HttpOnly JWT cookies."}
          </p>
        </div>
      </div>

      {/* Profile Picture & CV Assets Card */}
      <div className="p-6 rounded-2xl bg-gray-900/40 border border-gray-800/80">
        <div className="flex items-center space-x-2 mb-2">
          <User className="w-4 h-4 text-blue-400" />
          <h3 className="text-sm font-semibold text-white">Profile Picture & CV Assets</h3>
        </div>
        <p className="text-xs text-gray-400 mb-6">
          Upload and update your personal display picture and downloadable CV / Resume document directly from your account.
        </p>

        {mediaMsg && (
          <div
            className={`mb-4 p-3 rounded-xl flex items-center space-x-2 text-xs border ${
              mediaMsg.type === "success"
                ? "bg-emerald-950/50 border-emerald-800/50 text-emerald-300"
                : "bg-rose-950/50 border-rose-800/50 text-rose-300"
            }`}
          >
            {mediaMsg.type === "success" ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{mediaMsg.text}</span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Avatar Upload */}
          <div className="p-4 rounded-xl bg-gray-950/60 border border-gray-800/70">
            <label className="block text-xs font-medium text-gray-300 mb-3">
              Profile Picture / Avatar
            </label>
            <div className="flex items-center space-x-4">
              <div className="w-16 h-16 rounded-2xl bg-gray-900 border border-gray-800 flex items-center justify-center overflow-hidden shrink-0 shadow-inner">
                {profileMedia.avatar_url ? (
                  <img
                    src={profileMedia.avatar_url}
                    alt="Current Avatar"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <User className="w-8 h-8 text-gray-600" />
                )}
              </div>
              <div className="flex-1 space-y-2">
                <input
                  type="file"
                  ref={avatarInputRef}
                  onChange={handleAvatarUpload}
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  className="hidden"
                />
                <div className="flex items-center space-x-2">
                  <button
                    type="button"
                    onClick={() => avatarInputRef.current?.click()}
                    disabled={uploadingAvatar || removingAvatar}
                    className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-medium transition-colors"
                  >
                    {uploadingAvatar ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Upload className="w-3.5 h-3.5" />
                    )}
                    <span>{uploadingAvatar ? "Uploading..." : profileMedia.avatar_url ? "Change Photo" : "Upload Photo"}</span>
                  </button>

                  {profileMedia.avatar_url && (
                    <button
                      type="button"
                      onClick={handleAvatarRemove}
                      disabled={uploadingAvatar || removingAvatar}
                      className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-rose-950/60 border border-rose-800/60 hover:bg-rose-900/60 disabled:opacity-50 text-rose-300 text-xs font-medium transition-colors"
                    >
                      {removingAvatar ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Trash2 className="w-3.5 h-3.5" />
                      )}
                      <span>Remove</span>
                    </button>
                  )}
                </div>
                <p className="text-[11px] text-gray-500">
                  JPEG, PNG, WebP or GIF. Max 5MB.
                </p>
              </div>
            </div>
          </div>

          {/* CV Upload */}
          <div className="p-4 rounded-xl bg-gray-950/60 border border-gray-800/70">
            <label className="block text-xs font-medium text-gray-300 mb-3">
              CV / Resume Document
            </label>
            <div className="flex items-center space-x-4">
              <div className="w-16 h-16 rounded-2xl bg-gray-900 border border-gray-800 flex items-center justify-center shrink-0">
                <FileText className={`w-8 h-8 ${profileMedia.cv_url ? "text-purple-400" : "text-gray-600"}`} />
              </div>
              <div className="flex-1 space-y-2">
                <input
                  type="file"
                  ref={cvInputRef}
                  onChange={handleCvUpload}
                  accept="application/pdf"
                  className="hidden"
                />
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => cvInputRef.current?.click()}
                    disabled={uploadingCv || removingCv}
                    className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white text-xs font-medium transition-colors"
                  >
                    {uploadingCv ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Upload className="w-3.5 h-3.5" />
                    )}
                    <span>{uploadingCv ? "Uploading..." : profileMedia.cv_url ? "Replace CV" : "Upload CV"}</span>
                  </button>

                  {profileMedia.cv_url && (
                    <>
                      <a
                        href="/api/v1/admin/profile/cv"
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center space-x-1 px-2.5 py-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-200 text-xs transition-colors"
                      >
                        <Download className="w-3 h-3 text-purple-400" />
                        <span>View CV</span>
                      </a>
                      <button
                        type="button"
                        onClick={handleCvRemove}
                        disabled={uploadingCv || removingCv}
                        className="inline-flex items-center space-x-1.5 px-2.5 py-1.5 rounded-lg bg-rose-950/60 border border-rose-800/60 hover:bg-rose-900/60 disabled:opacity-50 text-rose-300 text-xs font-medium transition-colors"
                      >
                        {removingCv ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Trash2 className="w-3.5 h-3.5" />
                        )}
                        <span>Remove</span>
                      </button>
                    </>
                  )}
                </div>
                <p className="text-[11px] text-gray-500 truncate">
                  {profileMedia.cv_filename ? `Current: ${profileMedia.cv_filename}` : "PDF document only. Max 15MB."}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Change Password Form */}
      <div className="p-6 rounded-2xl bg-gray-900/40 border border-gray-800/80">
        <div className="flex items-center space-x-2 mb-4">
          <Lock className="w-4 h-4 text-blue-400" />
          <h3 className="text-sm font-semibold text-white">Change Account Password</h3>
        </div>

        <p className="text-xs text-gray-400 mb-6 max-w-xl">
          Updating your password increments your account's security token version, automatically
          invalidating all other existing sessions across devices.
        </p>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-rose-950/50 border border-rose-800/50 flex items-center space-x-2 text-xs text-rose-300">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="mb-4 p-3 rounded-xl bg-emerald-950/50 border border-emerald-800/50 flex items-center space-x-2 text-xs text-emerald-300">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{success}</span>
          </div>
        )}

        <form onSubmit={handlePasswordChange} className="space-y-4 max-w-md">
          <div>
            <label className="block text-xs font-medium text-gray-400 mb-1">
              Current Password
            </label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="••••••••••••"
              className="w-full px-3.5 py-2.5 rounded-xl bg-gray-950 border border-gray-800 text-white text-xs outline-none focus:border-blue-500 font-mono transition-colors"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-400 mb-1">
              New Password (min 8 characters)
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="••••••••••••"
              className="w-full px-3.5 py-2.5 rounded-xl bg-gray-950 border border-gray-800 text-white text-xs outline-none focus:border-blue-500 font-mono transition-colors"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-400 mb-1">
              Confirm New Password
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="••••••••••••"
              className="w-full px-3.5 py-2.5 rounded-xl bg-gray-950 border border-gray-800 text-white text-xs outline-none focus:border-blue-500 font-mono transition-colors"
            />
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-semibold shadow-lg shadow-blue-600/30 transition-all"
            >
              {loading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Updating Password...</span>
                </>
              ) : (
                <>
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>Update Password</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
