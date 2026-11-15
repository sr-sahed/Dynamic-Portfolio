import React, { useEffect, useState, useRef } from "react";
import {
  Save,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Plus,
  Trash2,
  Upload,
  FileText,
  Sparkles,
  User,
  Share2,
  Tag,
  X,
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

interface SocialLink {
  platform: string;
  url: string;
  label?: string;
}

interface CoreIdentityData {
  card_title?: string;
  focus_label?: string;
  focus_tags?: string[];
  status_badge?: string;
}

interface ProfileData {
  full_name: string;
  headline: string;
  sub_headline?: string;
  hero_badge?: string;
  hero_title?: string;
  core_identity?: CoreIdentityData;
  bio_markdown: string;
  avatar_media_id?: string | null;
  avatar_url?: string | null;
  cv_media_id?: string | null;
  cv_url?: string | null;
  cv_filename?: string | null;
  location?: string | null;
  contact_email?: string | null;
  phone?: string | null;
  job_availability?: string;
  social_links: SocialLink[];
  meta_keywords?: string | null;
  meta_description?: string | null;
}

const COMMON_PLATFORMS = [
  { id: "github", label: "GitHub", urlPrefix: "https://github.com/" },
  { id: "linkedin", label: "LinkedIn", urlPrefix: "https://linkedin.com/in/" },
  { id: "facebook", label: "Facebook", urlPrefix: "https://facebook.com/" },
  { id: "youtube", label: "YouTube", urlPrefix: "https://youtube.com/@" },
  { id: "x", label: "X / Twitter", urlPrefix: "https://x.com/" },
  { id: "discord", label: "Discord", urlPrefix: "https://discord.gg/" },
  { id: "telegram", label: "Telegram", urlPrefix: "https://t.me/" },
  { id: "medium", label: "Medium", urlPrefix: "https://medium.com/@" },
  { id: "website", label: "Website", urlPrefix: "https://" },
  { id: "custom", label: "Custom", urlPrefix: "https://" },
];

export function ProfileTab({ onSaved }: { onSaved?: () => void }) {
  const [profile, setProfile] = useState<ProfileData>({
    full_name: "",
    headline: "",
    sub_headline: "",
    hero_badge: "ARCHITECTING SCALABLE CLOUD SYSTEMS",
    hero_title: "Engineering Autonomous, Resilient Platforms",
    core_identity: {
      card_title: "Core Identity",
      focus_label: "ENGINEERING FOCUS",
      focus_tags: ["Distributed Systems", "Database Internals", "Cloud Native", "AI Pipelines", "High-Throughput APIs"],
    },
    bio_markdown: "",
    job_availability: "Available",
    social_links: [],
  });
  const [newTagInput, setNewTagInput] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [removingAvatar, setRemovingAvatar] = useState(false);
  const [uploadingCv, setUploadingCv] = useState(false);
  const [removingCv, setRemovingCv] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const avatarInputRef = useRef<HTMLInputElement | null>(null);
  const cvInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    fetch("/api/v1/admin/profile", { credentials: "include" })
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load profile");
        return res.json();
      })
      .then((data) => {
        const ci = data.core_identity || {};
        setProfile({
          full_name: data.full_name || "",
          headline: data.headline || "",
          sub_headline: data.sub_headline || "",
          hero_badge: data.hero_badge || "ARCHITECTING SCALABLE CLOUD SYSTEMS",
          hero_title: data.hero_title || "Engineering Autonomous, Resilient Platforms",
          core_identity: {
            card_title: ci.card_title || "Core Identity",
            focus_label: ci.focus_label || "ENGINEERING FOCUS",
            focus_tags: ci.focus_tags || ["Distributed Systems", "Database Internals", "Cloud Native", "AI Pipelines", "High-Throughput APIs"],
            status_badge: ci.status_badge || "",
          },
          bio_markdown: data.bio_markdown || "",
          avatar_media_id: data.avatar_media_id,
          avatar_url: data.avatar_url,
          cv_media_id: data.cv_media_id,
          cv_url: data.cv_url,
          cv_filename: data.cv_filename,
          location: data.location || "",
          contact_email: data.contact_email || "",
          phone: data.phone || "",
          job_availability: data.job_availability || "Available",
          social_links: data.social_links || [],
          meta_keywords: data.meta_keywords || "",
          meta_description: data.meta_description || "",
        });
        setLoading(false);
      })
      .catch((err) => {
        setStatusMsg({ type: "error", text: err.message });
        setLoading(false);
      });
  }, []);

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setStatusMsg({
        type: "error",
        text: "Please select a valid image format (JPEG, PNG, WebP, or GIF).",
      });
      return;
    }

    if (file.size > MAX_AVATAR_SIZE) {
      setStatusMsg({
        type: "error",
        text: `Profile photo is too large (${formatFileSize(file.size)}). Maximum permitted size is 5MB.`,
      });
      return;
    }

    setUploadingAvatar(true);
    setStatusMsg(null);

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

      setProfile((prev) => ({
        ...prev,
        avatar_media_id: updatedProfile.avatar_media_id,
        avatar_url: updatedProfile.avatar_url,
      }));
      setStatusMsg({ type: "success", text: "Profile photo uploaded and saved successfully!" });
      if (onSaved) onSaved();
    } catch (err: unknown) {
      setStatusMsg({ type: "error", text: err instanceof Error ? err.message : "Upload failed" });
    } finally {
      setUploadingAvatar(false);
      if (avatarInputRef.current) avatarInputRef.current.value = "";
    }
  };

  const handleAvatarRemove = async () => {
    setRemovingAvatar(true);
    setStatusMsg(null);
    try {
      const res = await fetch("/api/v1/admin/profile/avatar", {
        method: "DELETE",
        credentials: "include",
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.detail || "Failed to remove avatar");
      }
      setProfile((prev) => ({
        ...prev,
        avatar_media_id: null,
        avatar_url: null,
      }));
      setStatusMsg({ type: "success", text: "Profile photo removed successfully." });
      if (onSaved) onSaved();
    } catch (err: unknown) {
      setStatusMsg({ type: "error", text: err instanceof Error ? err.message : "Failed to remove avatar" });
    } finally {
      setRemovingAvatar(false);
    }
  };

  const handleCvUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
    if (!isPdf) {
      setStatusMsg({
        type: "error",
        text: "Please select a valid PDF file for your CV / Resume document.",
      });
      return;
    }

    if (file.size > MAX_CV_SIZE) {
      setStatusMsg({
        type: "error",
        text: `CV document is too large (${formatFileSize(file.size)}). Maximum permitted size is 15MB.`,
      });
      return;
    }

    setUploadingCv(true);
    setStatusMsg(null);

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

      setProfile((prev) => ({
        ...prev,
        cv_media_id: updatedProfile.cv_media_id,
        cv_url: updatedProfile.cv_url,
        cv_filename: updatedProfile.cv_filename,
      }));
      setStatusMsg({ type: "success", text: "CV document uploaded and saved successfully!" });
      if (onSaved) onSaved();
    } catch (err: unknown) {
      setStatusMsg({ type: "error", text: err instanceof Error ? err.message : "CV upload failed" });
    } finally {
      setUploadingCv(false);
      if (cvInputRef.current) cvInputRef.current.value = "";
    }
  };

  const handleCvRemove = async () => {
    setRemovingCv(true);
    setStatusMsg(null);
    try {
      const res = await fetch("/api/v1/admin/profile/cv", {
        method: "DELETE",
        credentials: "include",
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.detail || "Failed to remove CV");
      }
      setProfile((prev) => ({
        ...prev,
        cv_media_id: null,
        cv_url: null,
        cv_filename: null,
      }));
      setStatusMsg({ type: "success", text: "CV document removed successfully." });
      if (onSaved) onSaved();
    } catch (err: unknown) {
      setStatusMsg({ type: "error", text: err instanceof Error ? err.message : "Failed to remove CV" });
    } finally {
      setRemovingCv(false);
    }
  };

  const addSocialLink = () => {
    setProfile((prev) => ({
      ...prev,
      social_links: [
        ...prev.social_links,
        { platform: "github", url: "https://github.com/", label: "GitHub" },
      ],
    }));
  };

  const removeSocialLink = (index: number) => {
    setProfile((prev) => ({
      ...prev,
      social_links: prev.social_links.filter((_, i) => i !== index),
    }));
  };

  const updateSocialLink = (index: number, field: keyof SocialLink, val: string) => {
    setProfile((prev) => {
      const copy = [...prev.social_links];
      const current = { ...copy[index] };

      if (field === "platform") {
        current.platform = val;
        const matched = COMMON_PLATFORMS.find((p) => p.id === val.toLowerCase());
        if (matched && matched.id !== "custom") {
          current.label = matched.label;
          if (!current.url || (current.url.startsWith("https://") && current.url.length <= 25)) {
            current.url = matched.urlPrefix;
          }
        } else if (!current.label) {
          current.label = val.charAt(0).toUpperCase() + val.slice(1);
        }
      } else {
        current[field] = val;
      }

      copy[index] = current;
      return { ...prev, social_links: copy };
    });
  };

  const addFocusTag = () => {
    if (!newTagInput.trim()) return;
    const currentTags = profile.core_identity?.focus_tags || [];
    if (!currentTags.includes(newTagInput.trim())) {
      setProfile((prev) => ({
        ...prev,
        core_identity: {
          ...prev.core_identity,
          focus_tags: [...currentTags, newTagInput.trim()],
        },
      }));
    }
    setNewTagInput("");
  };

  const removeFocusTag = (tagToRemove: string) => {
    const currentTags = profile.core_identity?.focus_tags || [];
    setProfile((prev) => ({
      ...prev,
      core_identity: {
        ...prev.core_identity,
        focus_tags: currentTags.filter((t) => t !== tagToRemove),
      },
    }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setStatusMsg(null);

    const payload = {
      ...profile,
      contact_email: profile.contact_email?.trim() || null,
      location: profile.location?.trim() || null,
      phone: profile.phone?.trim() || null,
      meta_keywords: profile.meta_keywords?.trim() || null,
      meta_description: profile.meta_description?.trim() || null,
    };

    try {
      const res = await fetch("/api/v1/admin/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        credentials: "include",
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.detail || "Failed to update profile");
      }

      const updated = await res.json();
      const ci = updated.core_identity || {};
      setProfile({
        ...updated,
        hero_badge: updated.hero_badge || "ARCHITECTING SCALABLE CLOUD SYSTEMS",
        hero_title: updated.hero_title || "Engineering Autonomous, Resilient Platforms",
        core_identity: {
          card_title: ci.card_title || "Core Identity",
          focus_label: ci.focus_label || "ENGINEERING FOCUS",
          focus_tags: ci.focus_tags || ["Distributed Systems", "Database Internals", "Cloud Native", "AI Pipelines", "High-Throughput APIs"],
          status_badge: ci.status_badge || "",
        },
      });

      setStatusMsg({ type: "success", text: "Profile details saved successfully! Ready to publish." });
      if (onSaved) onSaved();
    } catch (err: unknown) {
      setStatusMsg({ type: "error", text: err instanceof Error ? err.message : "Save failed" });
    } finally {
      setSaving(false);
    }
  };

  const userInitials = (profile.full_name || "Owner")
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  if (loading) {
    return (
      <div className="p-12 text-center text-gray-400 flex items-center justify-center space-x-2">
        <Loader2 className="w-5 h-5 animate-spin text-blue-500" />
        <span className="text-xs">Loading profile settings...</span>
      </div>
    );
  }

  return (
    <form onSubmit={handleSave} className="space-y-6">
      {/* Header and Save Button */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4 border-b border-gray-800">
        <div>
          <h2 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
            <User className="w-5 h-5 text-blue-400" />
            <span>Profile & Bio Settings</span>
          </h2>
          <p className="text-xs text-gray-400 mt-1">
            Configure your personal identity, upload avatar photo and CV resume, and manage your engineering bio.
          </p>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-medium text-xs shadow-lg shadow-blue-500/20 transition-all disabled:opacity-50 cursor-pointer"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          <span>{saving ? "Saving Changes..." : "Save Profile"}</span>
        </button>
      </div>

      {statusMsg && (
        <div
          className={`p-3.5 rounded-xl text-xs flex items-center space-x-2.5 border ${
            statusMsg.type === "success"
              ? "bg-emerald-950/40 border-emerald-800 text-emerald-300"
              : "bg-rose-950/40 border-rose-800 text-rose-300"
          }`}
        >
          {statusMsg.type === "success" ? (
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
          )}
          <span>{statusMsg.text}</span>
        </div>
      )}

      {/* Media Uploads Grid: Profile Photo and CV Resume */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Avatar Upload Card */}
        <div className="p-5 rounded-xl bg-gray-900/40 border border-gray-800 flex flex-col justify-between space-y-4">
          <div className="flex items-center space-x-5">
            <div className="relative w-20 h-20 rounded-full overflow-hidden bg-gray-950 border-2 border-purple-500/50 flex items-center justify-center shrink-0 shadow-lg shadow-purple-950/50">
              {profile.avatar_url ? (
                <img
                  src={profile.avatar_url}
                  alt={profile.full_name || "Profile Photo"}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-xl font-bold text-gray-400 font-mono">{userInitials}</span>
              )}
              {(uploadingAvatar || removingAvatar) && (
                <div className="absolute inset-0 bg-black/70 flex items-center justify-center">
                  <Loader2 className="w-5 h-5 animate-spin text-purple-400" />
                </div>
              )}
              {/* Floating job status dot on avatar preview */}
              <span
                className={`absolute bottom-0 right-0 w-4 h-4 rounded-full border-2 border-gray-900 ${
                  (profile.job_availability || "Available") === "Not Available"
                    ? "bg-gray-400"
                    : "bg-emerald-400 animate-pulse"
                }`}
                title={`Status: ${profile.job_availability || "Available"}`}
              />
            </div>

            <div className="flex-1">
              <h4 className="text-sm font-semibold text-white">Profile Photo</h4>
              <p className="text-xs text-gray-400 mt-0.5">JPEG, PNG, WebP or GIF &bull; Max 5MB</p>

              <div className="mt-3 flex items-center gap-2">
                <input
                  type="file"
                  ref={avatarInputRef}
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  onChange={handleAvatarUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={uploadingAvatar || removingAvatar}
                  onClick={() => avatarInputRef.current?.click()}
                  className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-purple-950/60 hover:bg-purple-900/60 border border-purple-800 text-xs font-semibold text-purple-200 transition-colors cursor-pointer disabled:opacity-50"
                >
                  <Upload className="w-3.5 h-3.5 text-purple-400" />
                  <span>{uploadingAvatar ? "Uploading..." : profile.avatar_url ? "Change Photo" : "Upload Photo"}</span>
                </button>

                {profile.avatar_url && (
                  <button
                    type="button"
                    disabled={uploadingAvatar || removingAvatar}
                    onClick={handleAvatarRemove}
                    className="p-1.5 rounded-lg text-gray-400 hover:text-rose-400 hover:bg-rose-950/40 border border-transparent hover:border-rose-900/50 transition-colors"
                    title="Remove profile photo"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Job Availability Selector */}
          <div className="pt-3 border-t border-gray-800/80">
            <label className="block text-[11px] font-semibold text-gray-300 uppercase tracking-wider mb-2">
              Job Availability Badge
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setProfile({ ...profile, job_availability: "Available" })}
                className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
                  (profile.job_availability || "Available") === "Available"
                    ? "bg-emerald-950/70 border-emerald-500/80 text-emerald-300 shadow-sm shadow-emerald-950"
                    : "bg-gray-950/60 border-gray-800 text-gray-400 hover:text-gray-200 hover:border-gray-700"
                }`}
              >
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                <span>Available</span>
              </button>
              <button
                type="button"
                onClick={() => setProfile({ ...profile, job_availability: "Not Available" })}
                className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
                  profile.job_availability === "Not Available"
                    ? "bg-gray-800 border-gray-600 text-gray-200 shadow-sm"
                    : "bg-gray-950/60 border-gray-800 text-gray-400 hover:text-gray-200 hover:border-gray-700"
                }`}
              >
                <span className="w-2 h-2 rounded-full bg-gray-400 shrink-0" />
                <span>Not Available</span>
              </button>
            </div>
          </div>
        </div>

        {/* CV / Resume Upload Card */}
        <div className="p-5 rounded-xl bg-gray-900/40 border border-gray-800 flex items-center space-x-5">
          <div className="w-20 h-20 rounded-xl bg-gray-950 border-2 border-blue-500/40 flex flex-col items-center justify-center text-blue-400 shrink-0 shadow-lg shadow-blue-950/50">
            <FileText className="w-8 h-8" />
            <span className="text-[10px] font-mono mt-1 text-blue-300">PDF</span>
          </div>

          <div className="flex-1 min-w-0">
            <h4 className="text-sm font-semibold text-white">Curriculum Vitae (CV)</h4>
            <p className="text-xs text-gray-400 mt-0.5 truncate">
              {profile.cv_url || profile.cv_media_id ? (
                <span className="text-blue-300 font-mono text-[11px]">
                  {profile.cv_filename || "Uploaded PDF Resume"}
                </span>
              ) : (
                "Upload your official PDF resume (Max 15MB)"
              )}
            </p>

            <div className="mt-3 flex items-center flex-wrap gap-2">
              <input
                type="file"
                ref={cvInputRef}
                accept="application/pdf,.pdf"
                onChange={handleCvUpload}
                className="hidden"
              />

              <button
                type="button"
                disabled={uploadingCv || removingCv}
                onClick={() => cvInputRef.current?.click()}
                className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-blue-950/60 hover:bg-blue-900/60 border border-blue-800 text-xs font-semibold text-blue-200 transition-colors cursor-pointer disabled:opacity-50"
              >
                <Upload className="w-3.5 h-3.5 text-blue-400" />
                <span>{uploadingCv ? "Uploading..." : profile.cv_url || profile.cv_media_id ? "Replace CV" : "Upload CV PDF"}</span>
              </button>

              {(profile.cv_url || profile.cv_media_id) && (
                <>
                  <a
                    href="/api/v1/admin/profile/cv"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center space-x-1 px-2.5 py-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 border border-gray-700 text-xs text-gray-200 transition-colors"
                    title="View uploaded CV in browser"
                  >
                    <Download className="w-3 h-3 text-blue-400" />
                    <span>View CV</span>
                  </a>

                  <button
                    type="button"
                    disabled={uploadingCv || removingCv}
                    onClick={handleCvRemove}
                    className="p-1.5 rounded-lg text-gray-400 hover:text-rose-400 hover:bg-rose-950/40 border border-transparent hover:border-rose-900/50 transition-colors"
                    title="Remove CV document"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Editable Hero Headings Section */}
      <div className="p-6 rounded-xl bg-gradient-to-br from-blue-950/20 via-gray-900/40 to-gray-900/30 border border-blue-900/40 space-y-4">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-blue-400" />
          <h3 className="text-sm font-semibold text-white">Hero Headings</h3>
        </div>
        <p className="text-xs text-gray-400">
          Customize the high-impact badge and primary headline shown in the main welcome hero section of your portfolio.
        </p>

        <div className="grid grid-cols-1 gap-4 pt-2">
          <div>
            <label className="block text-xs font-mono text-blue-300 mb-1">
              HERO BADGE / CATEGORY
            </label>
            <input
              type="text"
              value={profile.hero_badge || ""}
              onChange={(e) => setProfile({ ...profile, hero_badge: e.target.value })}
              placeholder="e.g. ARCHITECTING SCALABLE CLOUD SYSTEMS"
              className="w-full px-3.5 py-2.5 rounded-lg bg-gray-950 border border-gray-800 text-white text-xs font-mono focus:border-blue-500 outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-mono text-gray-300 mb-1">
              HERO MAIN TITLE / TAGLINE
            </label>
            <input
              type="text"
              value={profile.hero_title || ""}
              onChange={(e) => setProfile({ ...profile, hero_title: e.target.value })}
              placeholder="e.g. Engineering Autonomous, Resilient Platforms"
              className="w-full px-3.5 py-2.5 rounded-lg bg-gray-950 border border-gray-800 text-white text-xs font-semibold focus:border-blue-500 outline-none"
            />
          </div>
        </div>
      </div>

      {/* Core Identity Section */}
      <div className="p-6 rounded-xl bg-gray-900/40 border border-gray-800 space-y-4">
        <div className="flex items-center gap-2">
          <Tag className="w-4 h-4 text-indigo-400" />
          <h3 className="text-sm font-semibold text-white">Core Identity Card</h3>
        </div>
        <p className="text-xs text-gray-400">
          Manage the title, focus label, and engineering focus tags displayed on your Core Identity profile card.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-gray-400 mb-1">Card Title</label>
            <input
              type="text"
              value={profile.core_identity?.card_title || ""}
              onChange={(e) =>
                setProfile({
                  ...profile,
                  core_identity: {
                    ...profile.core_identity,
                    card_title: e.target.value,
                  },
                })
              }
              placeholder="Core Identity"
              className="w-full px-3.5 py-2.5 rounded-lg bg-gray-950 border border-gray-800 text-white text-xs focus:border-blue-500 outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-400 mb-1">Focus Section Label</label>
            <input
              type="text"
              value={profile.core_identity?.focus_label || ""}
              onChange={(e) =>
                setProfile({
                  ...profile,
                  core_identity: {
                    ...profile.core_identity,
                    focus_label: e.target.value,
                  },
                })
              }
              placeholder="ENGINEERING FOCUS"
              className="w-full px-3.5 py-2.5 rounded-lg bg-gray-950 border border-gray-800 text-white text-xs font-mono focus:border-blue-500 outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-400 mb-2">Engineering Focus Tags</label>
          <div className="flex flex-wrap gap-2 mb-3">
            {(profile.core_identity?.focus_tags || []).map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-blue-950/40 border border-blue-800/60 text-blue-300 text-xs font-mono"
              >
                <span>{tag}</span>
                <button
                  type="button"
                  onClick={() => removeFocusTag(tag)}
                  className="hover:text-rose-400 transition-colors"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <input
              type="text"
              value={newTagInput}
              onChange={(e) => setNewTagInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addFocusTag();
                }
              }}
              placeholder="Add tag (e.g. Distributed Consensus, Cloud Native, Rust)..."
              className="flex-1 px-3.5 py-2 rounded-lg bg-gray-950 border border-gray-800 text-white text-xs focus:border-blue-500 outline-none font-mono"
            />
            <button
              type="button"
              onClick={addFocusTag}
              className="px-3.5 py-2 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-200 text-xs font-medium border border-gray-700 cursor-pointer"
            >
              Add Tag
            </button>
          </div>
        </div>
      </div>

      {/* Basic Profile Details */}
      <div className="p-6 rounded-xl bg-gray-900/30 border border-gray-800 space-y-4">
        <h3 className="text-sm font-semibold text-white">Basic Information</h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-gray-400 mb-1">Full Name *</label>
            <input
              type="text"
              required
              value={profile.full_name}
              onChange={(e) => setProfile({ ...profile, full_name: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-lg bg-gray-950 border border-gray-800 text-white text-xs focus:border-blue-500 outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-400 mb-1">Location</label>
            <input
              type="text"
              value={profile.location || ""}
              onChange={(e) => setProfile({ ...profile, location: e.target.value })}
              placeholder="e.g. Bangladesh"
              className="w-full px-3.5 py-2.5 rounded-lg bg-gray-950 border border-gray-800 text-white text-xs focus:border-blue-500 outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-400 mb-1">Professional Headline *</label>
            <input
              type="text"
              required
              value={profile.headline}
              onChange={(e) => setProfile({ ...profile, headline: e.target.value })}
              placeholder="Computer Science Student | AI Enthusiast | Future Tech Innovator"
              className="w-full px-3.5 py-2.5 rounded-lg bg-gray-950 border border-gray-800 text-white text-xs focus:border-blue-500 outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-400 mb-1">Contact Email</label>
            <input
              type="email"
              value={profile.contact_email || ""}
              onChange={(e) => setProfile({ ...profile, contact_email: e.target.value })}
              placeholder="contact@sahed.dev"
              className="w-full px-3.5 py-2.5 rounded-lg bg-gray-950 border border-gray-800 text-white text-xs focus:border-blue-500 outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-400 mb-1">Sub-Headline</label>
          <input
            type="text"
            value={profile.sub_headline || ""}
            onChange={(e) => setProfile({ ...profile, sub_headline: e.target.value })}
            placeholder="Building intelligent systems, high-concurrency architectures, and secure applications."
            className="w-full px-3.5 py-2.5 rounded-lg bg-gray-950 border border-gray-800 text-white text-xs focus:border-blue-500 outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-400 mb-1">Biography (Markdown Supported)</label>
          <textarea
            rows={5}
            value={profile.bio_markdown}
            onChange={(e) => setProfile({ ...profile, bio_markdown: e.target.value })}
            placeholder="Write your story, technical philosophy, and research interests..."
            className="w-full px-3.5 py-2.5 rounded-lg bg-gray-950 border border-gray-800 text-white text-xs focus:border-blue-500 outline-none font-mono"
          />
        </div>
      </div>

      {/* Social Links Manager */}
      <div className="p-6 rounded-xl bg-gray-900/30 border border-gray-800 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Share2 className="w-4 h-4 text-emerald-400" />
            <div>
              <h3 className="text-sm font-semibold text-white">Connect & Social Links</h3>
              <p className="text-xs text-gray-400">
                Connect profiles like GitHub, LinkedIn, Facebook, YouTube with the correct platform display names.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={addSocialLink}
            className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-blue-950/60 border border-blue-800 text-blue-300 text-xs hover:bg-blue-900/50 transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 text-blue-400" />
            <span>Add Social Link</span>
          </button>
        </div>

        {profile.social_links.length === 0 ? (
          <p className="text-xs text-gray-500 italic py-2">No social profiles configured yet. Click "Add Social Link" above.</p>
        ) : (
          <div className="space-y-3 pt-1">
            {profile.social_links.map((link, idx) => (
              <div key={idx} className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-3 p-3 rounded-xl bg-gray-950 border border-gray-800">
                <select
                  value={
                    COMMON_PLATFORMS.some((p) => p.id === link.platform.toLowerCase())
                      ? link.platform.toLowerCase()
                      : "custom"
                  }
                  onChange={(e) => updateSocialLink(idx, "platform", e.target.value)}
                  className="w-full sm:w-36 px-3 py-2 rounded-lg bg-gray-900 border border-gray-800 text-white text-xs outline-none focus:border-blue-500"
                >
                  {COMMON_PLATFORMS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label}
                    </option>
                  ))}
                </select>

                <input
                  type="text"
                  placeholder="Display Label (e.g. LinkedIn, YouTube)"
                  value={link.label || ""}
                  onChange={(e) => updateSocialLink(idx, "label", e.target.value)}
                  className="w-full sm:w-40 px-3 py-2 rounded-lg bg-gray-900 border border-gray-800 text-white text-xs outline-none focus:border-blue-500"
                />

                <input
                  type="url"
                  placeholder="https://..."
                  required
                  value={link.url}
                  onChange={(e) => updateSocialLink(idx, "url", e.target.value)}
                  className="flex-1 px-3 py-2 rounded-lg bg-gray-900 border border-gray-800 text-white text-xs outline-none focus:border-blue-500 font-mono"
                />

                <button
                  type="button"
                  onClick={() => removeSocialLink(idx)}
                  className="p-2 self-end sm:self-center rounded-lg text-gray-500 hover:text-rose-400 hover:bg-rose-950/20 transition-colors cursor-pointer"
                  title="Remove link"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </form>
  );
}
