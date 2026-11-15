import React, { useState, useEffect, useRef } from "react";
import {
  ExternalLink,
  Code2,
  Cpu,
  Briefcase,
  GraduationCap,
  BookOpen,
  Award,
  Mail,
  MapPin,
  Calendar,
  Download,
  Terminal,
  Send,
  ArrowRight,
  ArrowLeft,
  Palette,
  User,
  CheckCircle2,
  Rocket,
  Globe,
  Clock,
  Sparkles,
  TrendingUp,
  Shield,
  Server,
  Database,
  Loader2,
  Wrench,
  FileText,
  X,
} from "lucide-react";
import { THEME_PRESETS, type ThemePreset, type ThemeTokens } from "../../types/themePresets";

export interface PortfolioSnapshot {
  metadata?: {
    portfolio_id?: string;
    slug?: string;
    title?: string;
    draft_version?: number;
    generated_at?: string;
  };
  version_number?: number;
  published_at?: string;
  changelog_note?: string;
  profile: {
    full_name: string;
    headline: string;
    sub_headline?: string | null;
    bio_markdown: string;
    avatar_url?: string | null;
    cv_url?: string | null;
    location?: string | null;
    contact_email?: string | null;
    phone?: string | null;
    job_availability?: string | null;
    hero_badge?: string | null;
    hero_title?: string | null;
    core_identity?: {
      card_title?: string;
      focus_label?: string;
      focus_tags?: string[];
    } | null;
    social_links: Array<{ platform: string; url: string; label?: string }>;
  };
  theme: {
    name: string;
    tokens: {
      mode?: string;
      bg_primary?: string;
      bg_secondary?: string;
      card_bg?: string;
      text_primary?: string;
      text_secondary?: string;
      accent?: string;
      accent_hover?: string;
      border?: string;
      font_sans?: string;
      font_mono?: string;
      radius?: string;
    };
  };
  sections: Array<{
    id: string;
    section_type: string;
    title: string;
    subtitle?: string | null;
    is_visible: boolean;
    sort_order: number;
    layout_variant: string;
    settings?: Record<string, any>;
  }>;
  projects: Array<{
    id: string;
    slug: string;
    title: string;
    summary: string;
    description_markdown?: string;
    cover_image_url?: string | null;
    demo_url?: string | null;
    repo_url?: string | null;
    tech_stack: string[];
    is_featured: boolean;
  }>;
  skills: Array<{
    id: string;
    name: string;
    category: string;
    proficiency_percent?: number | null;
    short_note?: string | null;
    icon_name?: string | null;
    is_featured: boolean;
  }>;
  experiences: Array<{
    id: string;
    role: string;
    company: string;
    company_url?: string | null;
    location?: string | null;
    start_date: string;
    end_date?: string | null;
    is_current: boolean;
    description_markdown?: string | null;
    highlights: string[];
  }>;
  educations: Array<{
    id: string;
    institution: string;
    degree: string;
    field_of_study?: string | null;
    start_year?: number | null;
    end_year?: number | null;
    start_date?: string | null;
    end_date?: string | null;
    is_current: boolean;
    grade_or_gpa?: string | null;
    description_markdown?: string | null;
  }>;
  publications: Array<{
    id: string;
    title: string;
    authors: string;
    venue?: string | null;
    publication_date?: string | null;
    doi?: string | null;
    paper_url?: string | null;
    abstract_markdown?: string | null;
    is_featured: boolean;
  }>;
  certifications: Array<{
    id: string;
    name: string;
    issuing_organization: string;
    issue_year?: number | null;
    issue_date?: string | null;
    expiry_date?: string | null;
    credential_id?: string | null;
    credential_url?: string | null;
    badge_media_url?: string | null;
  }>;
  blog_posts?: Array<{
    id: string;
    slug: string;
    title: string;
    summary?: string | null;
    content_markdown: string;
    cover_image_url?: string | null;
    tags: string[];
    reading_time_minutes: number;
    published_at?: string | null;
    sort_order: number;
  }>;
  startup_showcases?: Array<{
    id: string;
    name: string;
    tagline?: string | null;
    description?: string | null;
    website_url: string;
    logo_url?: string | null;
    badge_text?: string | null;
    metrics?: Array<{ label: string; value: string }>;
    is_featured: boolean;
    sort_order: number;
  }>;
  services?: Array<{
    id: string;
    title: string;
    slug: string;
    description: string;
    icon?: string | null;
    features: string[];
    technologies: string[];
    pricing_hint?: string | null;
    is_active: boolean;
    sort_order: number;
  }>;
}

// Helpers for formatted dates & duration calculation
function formatMonthYear(dateStr?: string | null): string {
  if (!dateStr) return "";
  if (/^\d{4}$/.test(dateStr)) return dateStr;
  const parts = dateStr.split("-");
  if (parts.length >= 2) {
    const year = parts[0];
    const month = parseInt(parts[1], 10);
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    if (month >= 1 && month <= 12) {
      return `${months[month - 1]} ${year}`;
    }
  }
  return dateStr;
}

function calculateExperienceDuration(
  startDateStr: string,
  endDateStr?: string | null,
  isCurrent?: boolean
): string {
  if (!startDateStr) return "";
  try {
    const startParts = startDateStr.split("-").map((p) => parseInt(p, 10));
    const startYear = startParts[0];
    const startMonth = startParts[1] || 1;

    let endYear: number;
    let endMonth: number;

    if (isCurrent || !endDateStr) {
      const now = new Date();
      endYear = now.getFullYear();
      endMonth = now.getMonth() + 1;
    } else {
      const endParts = endDateStr.split("-").map((p) => parseInt(p, 10));
      endYear = endParts[0];
      endMonth = endParts[1] || 1;
    }

    const totalMonths = Math.max(1, (endYear - startYear) * 12 + (endMonth - startMonth) + 1);
    const years = Math.floor(totalMonths / 12);
    const months = totalMonths % 12;

    if (years > 0 && months > 0) {
      return `${years} yr ${months} mo${months > 1 ? "s" : ""}`;
    }
    if (years > 0) {
      return `${years} yr${years > 1 ? "s" : ""}`;
    }
    return `${months} mo${months > 1 ? "s" : ""}`;
  } catch {
    return "";
  }
}

function formatEduYears(edu: {
  start_year?: number | null;
  end_year?: number | null;
  start_date?: string | null;
  end_date?: string | null;
  is_current: boolean;
}): string {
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
  return "Academic Program";
}

function renderSocialIcon(platform: string) {
  const p = platform.toLowerCase();
  switch (p) {
    case "github":
      return (
        <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
          <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z" />
        </svg>
      );
    case "linkedin":
      return (
        <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
          <path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z" />
        </svg>
      );
    case "youtube":
      return (
        <svg className="w-3.5 h-3.5 fill-current text-rose-500" viewBox="0 0 24 24">
          <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
        </svg>
      );
    case "facebook":
      return (
        <svg className="w-3.5 h-3.5 fill-current text-blue-500" viewBox="0 0 24 24">
          <path d="M9 8h-3v4h3v12h5v-12h3.642l.358-4h-4v-1.667c0-.955.192-1.333 1.115-1.333h2.885v-5h-3.808c-3.596 0-5.192 1.583-5.192 4.615v3.385z" />
        </svg>
      );
    case "twitter":
    case "x":
      return (
        <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
        </svg>
      );
    default:
      return <Globe className="w-3.5 h-3.5" />;
  }
}

function renderServiceIcon(iconName?: string | null) {
  switch (iconName) {
    case "Server":
      return <Server className="w-5 h-5 text-emerald-400" />;
    case "Shield":
      return <Shield className="w-5 h-5 text-purple-400" />;
    case "Terminal":
      return <Terminal className="w-5 h-5 text-amber-400" />;
    case "Database":
      return <Database className="w-5 h-5 text-cyan-400" />;
    case "Cpu":
      return <Cpu className="w-5 h-5 text-rose-400" />;
    default:
      return <Wrench className="w-5 h-5 text-blue-400" />;
  }
}

export function PortfolioView({ data }: { data: PortfolioSnapshot }) {
  const {
    profile,
    theme,
    sections,
    projects,
    skills,
    experiences,
    educations,
    publications,
    certifications,
    blog_posts = [],
    startup_showcases = [],
    services = [],
  } = data;

  const [selectedSkillCategory, setSelectedSkillCategory] = useState<string>("All");
  const [activeArticleModal, setActiveArticleModal] = useState<any | null>(null);

  // Contact form state
  const [contactForm, setContactForm] = useState({ name: "", email: "", subject: "", message: "" });
  const [contactSubmitting, setContactSubmitting] = useState(false);
  const [contactSubmitted, setContactSubmitted] = useState(false);
  const [contactError, setContactError] = useState<string | null>(null);

  // Theme state with localStorage persistence
  const [activeTheme, setActiveTheme] = useState<ThemeTokens>(() => {
    if (typeof window !== "undefined") {
      const savedThemeName = localStorage.getItem("portfolio_theme_name");
      if (savedThemeName) {
        const found = THEME_PRESETS.find((p) => p.name.toLowerCase() === savedThemeName.toLowerCase());
        if (found) return found.tokens;
      }
    }
    const matchSnapshot = THEME_PRESETS.find((p) => p.name.toLowerCase() === theme?.name?.toLowerCase());
    if (matchSnapshot) return matchSnapshot.tokens;

    return {
      mode: theme?.tokens?.mode || "dark",
      bg_primary: theme?.tokens?.bg_primary || "#0B0F17",
      bg_secondary: theme?.tokens?.bg_secondary || "#111827",
      card_bg: theme?.tokens?.card_bg || "#131D31",
      text_primary: theme?.tokens?.text_primary || "#F9FAFB",
      text_secondary: theme?.tokens?.text_secondary || "#94A3B8",
      accent: theme?.tokens?.accent || "#3B82F6",
      accent_hover: theme?.tokens?.accent_hover || "#2563EB",
      border: theme?.tokens?.border || "#1E293B",
      font_sans: theme?.tokens?.font_sans || "Inter, sans-serif",
      font_mono: theme?.tokens?.font_mono || "JetBrains Mono, monospace",
      radius: theme?.tokens?.radius || "0.75rem",
    };
  });

  const [activeThemeName, setActiveThemeName] = useState<string>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("portfolio_theme_name");
      if (saved) return saved;
    }
    return theme?.name || "Cyber Dark";
  });

  const [showThemeDropdown, setShowThemeDropdown] = useState(false);
  const themeDropdownRef = useRef<HTMLDivElement>(null);

  const handleThemeSelect = (preset: ThemePreset) => {
    setActiveTheme(preset.tokens);
    setActiveThemeName(preset.name);
    setShowThemeDropdown(false);
    if (typeof window !== "undefined") {
      localStorage.setItem("portfolio_theme_name", preset.name);
    }
  };

  const bgPrimary = activeTheme.bg_primary || "#0B0F17";
  const bgSecondary = activeTheme.bg_secondary || "#111827";
  const cardBg = activeTheme.card_bg || "#131D31";
  const textPrimary = activeTheme.text_primary || "#F9FAFB";
  const textSecondary = activeTheme.text_secondary || "#94A3B8";
  const accent = activeTheme.accent || "#3B82F6";
  const border = activeTheme.border || "#1E293B";
  const radius = activeTheme.radius || "0.75rem";
  const fontSans = activeTheme.font_sans || "Inter, sans-serif";

  // Sync root CSS vars for glowing accents and theme consistency
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty("--nav-glow", `${accent}66`);
    root.style.setProperty("--accent-glow", `${accent}33`);
    root.style.setProperty("--bg-base", bgPrimary);
    root.style.setProperty("--bg-surface", cardBg);
    root.style.setProperty("--text-primary", textPrimary);
  }, [accent, bgPrimary, cardBg, textPrimary]);

  // Click outside listener for theme dropdown
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (themeDropdownRef.current && !themeDropdownRef.current.contains(event.target as Node)) {
        setShowThemeDropdown(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Section Navigation & Hash Tracking
  const [activeSectionType, setActiveSectionType] = useState<string>(() => {
    if (typeof window !== "undefined" && window.location.hash) {
      const hashSec = window.location.hash.replace(/^#sec-/, "").replace(/^#/, "").toLowerCase();
      if (hashSec) return hashSec;
    }
    return "hero";
  });

  const navigateToSection = (type: string) => {
    const cleanType = type.toLowerCase().replace(/^sec-/, "").replace(/^#/, "");
    setActiveSectionType(cleanType);
    if (typeof window !== "undefined") {
      window.location.hash = `#sec-${cleanType}`;
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash.replace(/^#sec-/, "").replace(/^#/, "").toLowerCase();
      if (hash) {
        setActiveSectionType(hash);
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    };
    window.addEventListener("hashchange", handleHashChange);
    return () => window.removeEventListener("hashchange", handleHashChange);
  }, []);

  // Filter skills by category
  const skillCategories = ["All", ...Array.from(new Set(skills.map((s) => s.category)))];
  const filteredSkills =
    selectedSkillCategory === "All"
      ? skills
      : skills.filter((s) => s.category === selectedSkillCategory);

  // Visible sections in order
  const visibleSections = sections.filter((s) => s.is_visible).sort((a, b) => a.sort_order - b.sort_order);

  // Filter sections that have meaningful content or are structural
  const hasContentForSection = (type: string) => {
    switch (type.toLowerCase()) {
      case "hero":
      case "about":
      case "contact":
        return true;
      case "skills":
        return skills && skills.length > 0;
      case "projects":
        return projects && projects.length > 0;
      case "experience":
        return experiences && experiences.length > 0;
      case "education":
        return educations && educations.length > 0;
      case "publications":
        return publications && publications.length > 0;
      case "certifications":
        return certifications && certifications.length > 0;
      case "services":
        return services && services.length > 0;
      case "startup":
        return startup_showcases && startup_showcases.length > 0;
      case "blog":
        return blog_posts && blog_posts.length > 0;
      default:
        return false;
    }
  };

  const activeSections = visibleSections.filter((s) => hasContentForSection(s.section_type));

  // Synthesize sections if not in database yet but items exist
  const existingTypes = new Set(activeSections.map((s) => s.section_type.toLowerCase()));
  if (services.length > 0 && !existingTypes.has("services")) {
    activeSections.splice(2, 0, {
      id: "syn-services",
      section_type: "services",
      title: "Services & Offerings",
      subtitle: "High-impact architectural consulting and engineering advisory",
      is_visible: true,
      sort_order: 3,
      layout_variant: "default",
    });
  }
  if (startup_showcases.length > 0 && !existingTypes.has("startup")) {
    activeSections.splice(3, 0, {
      id: "syn-startup",
      section_type: "startup",
      title: "Venture Spotlight",
      subtitle: "High-impact technology ventures and platforms",
      is_visible: true,
      sort_order: 4,
      layout_variant: "default",
    });
  }
  if (blog_posts.length > 0 && !existingTypes.has("blog")) {
    activeSections.splice(activeSections.length - 1, 0, {
      id: "syn-blog",
      section_type: "blog",
      title: "Engineering Insights",
      subtitle: "Deep dives into distributed systems, scale, and reliability",
      is_visible: true,
      sort_order: 8,
      layout_variant: "default",
    });
  }

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactForm.name || !contactForm.email || !contactForm.message) return;

    setContactSubmitting(true);
    setContactError(null);

    const slug = data.metadata?.slug || "sahed";
    try {
      const res = await fetch(`/api/v1/public/contact/${slug}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(contactForm),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.detail || "Failed to dispatch message");
      }

      setContactSubmitted(true);
    } catch (err: unknown) {
      setContactError(err instanceof Error ? err.message : "Transmission failed. Please try again.");
    } finally {
      setContactSubmitting(false);
    }
  };

  const coreIdentityData = profile.core_identity || {
    card_title: "Core Identity",
    focus_label: "ENGINEERING FOCUS",
    focus_tags: [
      "Distributed Systems",
      "Database Internals",
      "Cloud Native",
      "AI Pipelines",
      "High-Throughput APIs",
    ],
  };

  const currentIndex = activeSections.findIndex(
    (s) => s.section_type.toLowerCase() === activeSectionType.toLowerCase()
  );
  const safeCurrentIndex = currentIndex >= 0 ? currentIndex : 0;
  const displayedSection = activeSections[safeCurrentIndex] || activeSections[0];
  const prevSection = safeCurrentIndex > 0 ? activeSections[safeCurrentIndex - 1] : null;
  const nextSection = safeCurrentIndex < activeSections.length - 1 ? activeSections[safeCurrentIndex + 1] : null;

  return (
    <div
      className="min-h-screen text-gray-100 flex flex-col selection:bg-blue-600 selection:text-white"
      style={{
        backgroundColor: bgPrimary,
        fontFamily: fontSans,
      }}
    >
      {/* Sticky Header */}
      <header
        className="sticky top-0 z-40 border-b backdrop-blur-md px-4 sm:px-6 py-3.5 transition-colors"
        style={{
          borderColor: border,
          backgroundColor: `${bgPrimary}CC`,
        }}
      >
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <a
            href="#sec-hero"
            onClick={(e) => {
              e.preventDefault();
              navigateToSection("hero");
            }}
            className="flex items-center space-x-3 group cursor-pointer"
          >
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center font-bold text-white text-sm shadow-md"
              style={{ backgroundColor: accent }}
            >
              SR
            </div>
            <div className="flex flex-col">
              <span className="text-sm font-bold text-white group-hover:text-blue-400 transition-colors">
                {profile.full_name}
              </span>
              <span className="text-[10px] text-gray-400 font-mono leading-none">
                {profile.location || "Systems Architect"}
              </span>
            </div>
          </a>

          {/* Navigation Links with Glow Active State & Interactive Hover */}
          <nav className="hidden md:flex items-center space-x-2 text-xs font-medium">
            {activeSections.map((sec) => {
              const isActive = activeSectionType.toLowerCase() === sec.section_type.toLowerCase();
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => navigateToSection(sec.section_type)}
                  className={`px-3 py-1.5 rounded-full text-xs transition-all duration-200 cursor-pointer ${
                    isActive
                      ? "active-nav-glow font-semibold text-white shadow-sm"
                      : "text-gray-400 hover:text-white hover:bg-white/5 hover:scale-105"
                  }`}
                  style={
                    isActive
                      ? {
                          backgroundColor: `${accent}25`,
                          borderColor: `${accent}80`,
                          borderWidth: "1px",
                          borderStyle: "solid",
                          color: textPrimary,
                        }
                      : {
                          borderWidth: "1px",
                          borderStyle: "solid",
                          borderColor: "transparent",
                        }
                  }
                >
                  {sec.title}
                </button>
              );
            })}
          </nav>

          {/* Action CTAs */}
          <div className="flex items-center space-x-2.5">
            {/* Theme Selector Dropdown */}
            <div className="relative" ref={themeDropdownRef}>
              <button
                type="button"
                onClick={() => setShowThemeDropdown((prev) => !prev)}
                className="inline-flex items-center space-x-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-all hover:bg-white/5 cursor-pointer shadow-sm"
                style={{
                  borderColor: border,
                  backgroundColor: cardBg,
                  color: textPrimary,
                  borderRadius: radius,
                }}
                title="Switch Theme"
                aria-label="Switch Theme"
              >
                <Palette className="w-3.5 h-3.5" style={{ color: accent }} />
                <span className="hidden xl:inline text-[11px] font-mono">{activeThemeName}</span>
              </button>

              {showThemeDropdown && (
                <div
                  className="absolute right-0 mt-2 w-56 rounded-xl border p-2 shadow-2xl z-50 animate-section-enter backdrop-blur-xl"
                  style={{
                    borderColor: border,
                    backgroundColor: `${bgSecondary}FA`,
                    borderRadius: radius,
                    boxShadow: `0 20px 40px -15px rgba(0,0,0,0.8), 0 0 15px ${accent}30`,
                  }}
                >
                  <div
                    className="px-2 py-1.5 text-[10px] uppercase font-mono tracking-wider font-semibold border-b mb-1 flex items-center justify-between"
                    style={{ borderColor: border, color: textSecondary }}
                  >
                    <span>Theme Selection</span>
                    <span className="text-[9px] text-gray-400 font-normal">Active</span>
                  </div>
                  <div className="space-y-1">
                    {THEME_PRESETS.map((preset) => {
                      const isSelected = activeThemeName.toLowerCase() === preset.name.toLowerCase();
                      return (
                        <button
                          key={preset.name}
                          type="button"
                          onClick={() => handleThemeSelect(preset)}
                          className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs font-medium transition-all text-left cursor-pointer ${
                            isSelected
                              ? "bg-white/10 text-white font-semibold"
                              : "text-gray-300 hover:bg-white/5 hover:text-white"
                          }`}
                        >
                          <div className="flex items-center space-x-2.5">
                            {/* Color preview swatches */}
                            <div className="flex -space-x-1">
                              <span
                                className="w-3 h-3 rounded-full border border-black/40 shadow-sm"
                                style={{ backgroundColor: preset.tokens.bg_primary }}
                              />
                              <span
                                className="w-3 h-3 rounded-full border border-black/40 shadow-sm"
                                style={{ backgroundColor: preset.tokens.card_bg }}
                              />
                              <span
                                className="w-3 h-3 rounded-full border border-black/40 shadow-sm"
                                style={{ backgroundColor: preset.tokens.accent }}
                              />
                            </div>
                            <span className="text-xs">{preset.name}</span>
                          </div>
                          {isSelected && (
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" style={{ color: preset.tokens.accent }} />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {profile.cv_url && (
              <a
                href={profile.cv_url}
                target="_blank"
                rel="noreferrer"
                className="hidden sm:inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all"
                style={{
                  borderColor: border,
                  backgroundColor: cardBg,
                  color: textPrimary,
                  borderRadius: radius,
                }}
              >
                <Download className="w-3.5 h-3.5" style={{ color: accent }} />
                <span>Resume / CV</span>
              </a>
            )}

            <button
              type="button"
              onClick={() => navigateToSection("contact")}
              className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-lg text-xs font-bold text-white shadow-md transition-all hover:opacity-90 cursor-pointer"
              style={{
                backgroundColor: accent,
                borderRadius: radius,
              }}
            >
              <span>Connect</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Horizontal Scrolling Section Navigation */}
      <div
        className="md:hidden overflow-x-auto no-scrollbar flex items-center space-x-2 px-4 py-2 border-b backdrop-blur-md sticky top-[57px] z-30"
        style={{
          borderColor: border,
          backgroundColor: `${bgPrimary}F2`,
        }}
      >
        {activeSections.map((sec) => {
          const isActive = activeSectionType.toLowerCase() === sec.section_type.toLowerCase();
          return (
            <button
              key={sec.id}
              type="button"
              onClick={() => navigateToSection(sec.section_type)}
              className={`shrink-0 px-3 py-1 rounded-full text-xs transition-all whitespace-nowrap cursor-pointer ${
                isActive
                  ? "active-nav-glow font-semibold text-white"
                  : "text-gray-400 hover:text-white hover:bg-white/5"
              }`}
              style={
                isActive
                  ? {
                      backgroundColor: `${accent}25`,
                      borderColor: `${accent}80`,
                      borderWidth: "1px",
                      borderStyle: "solid",
                      color: textPrimary,
                    }
                  : {
                      borderWidth: "1px",
                      borderStyle: "solid",
                      borderColor: "transparent",
                    }
              }
            >
              {sec.title}
            </button>
          );
        })}
      </div>

      {/* Dynamic Single-Section Renderer */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8">
        {[displayedSection].filter(Boolean).map((sec) => {
          const secType = sec.section_type.toLowerCase();

          return (
            <div
              key={`${sec.id}-${activeSectionType}`}
              className="animate-section-enter min-h-[60vh] flex flex-col justify-between"
            >
              <div>
                {(() => {
                  switch (secType) {
                    case "hero":
              return (
                <section
                  id={`sec-${secType}`}
                  key={sec.id}
                  className="py-12 sm:py-20 flex flex-col md:flex-row items-center justify-between gap-10 relative"
                >
                  <div className="flex-1 items-start">
                    {/* Editable Terminal Availability Badge */}
                    <div
                      className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full text-xs font-mono mb-6 border shadow-sm backdrop-blur-md"
                      style={{
                        borderColor: border,
                        backgroundColor: cardBg,
                      }}
                    >
                      <span className="w-2 h-2 rounded-full animate-ping" style={{ backgroundColor: accent }} />
                      <span style={{ color: accent }}>
                        ● {profile.hero_badge || "ARCHITECTING SCALABLE CLOUD SYSTEMS"}
                      </span>
                    </div>

                    {/* Editable Hero Title with Gradient Highlighting */}
                    {(() => {
                      const title = profile.hero_title || "Engineering Autonomous, Resilient Platforms";
                      const parts = title.split(",");
                      if (parts.length > 1) {
                        return (
                          <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight leading-tight max-w-3xl">
                            {parts[0]},{" "}
                            <span
                              className="bg-clip-text text-transparent bg-gradient-to-r"
                              style={{
                                backgroundImage: `linear-gradient(to right, ${accent}, #818cf8, #c084fc)`,
                              }}
                            >
                              {parts.slice(1).join(",")}
                            </span>
                          </h1>
                        );
                      }
                      const words = title.split(" ");
                      if (words.length > 2) {
                        const mid = Math.ceil(words.length / 2);
                        return (
                          <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight leading-tight max-w-3xl">
                            {words.slice(0, mid).join(" ")}{" "}
                            <span
                              className="bg-clip-text text-transparent bg-gradient-to-r"
                              style={{
                                backgroundImage: `linear-gradient(to right, ${accent}, #818cf8, #c084fc)`,
                              }}
                            >
                              {words.slice(mid).join(" ")}
                            </span>
                          </h1>
                        );
                      }
                      return (
                        <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight leading-tight max-w-3xl">
                          {title}
                        </h1>
                      );
                    })()}

                    <p
                      className="mt-6 text-base sm:text-lg max-w-2xl leading-relaxed"
                      style={{ color: textSecondary }}
                    >
                      {profile.headline} {profile.sub_headline && `— ${profile.sub_headline}`}
                    </p>

                    <div className="mt-8 flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={() => navigateToSection("projects")}
                        className="inline-flex items-center space-x-2 px-5 py-3 text-xs sm:text-sm font-bold text-white shadow-xl transition-all hover:scale-105 cursor-pointer"
                        style={{
                          backgroundColor: accent,
                          borderRadius: radius,
                        }}
                      >
                        <Terminal className="w-4 h-4" />
                        <span>Explore Engineering Work</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => navigateToSection("contact")}
                        className="inline-flex items-center space-x-2 px-5 py-3 text-xs sm:text-sm font-semibold border transition-all hover:bg-white/5 cursor-pointer"
                        style={{
                          borderColor: border,
                          backgroundColor: cardBg,
                          color: textPrimary,
                          borderRadius: radius,
                        }}
                      >
                        <Mail className="w-4 h-4" style={{ color: accent }} />
                        <span>Initiate Contact</span>
                      </button>
                    </div>

                    {/* Social Links Bar with Correct Platform Names & Icons */}
                    {profile.social_links && profile.social_links.length > 0 && (
                      <div className="mt-8 flex items-center space-x-3 pt-6 border-t flex-wrap gap-y-2" style={{ borderColor: border }}>
                        <span className="text-xs text-gray-500 font-mono">CONNECT:</span>
                        {profile.social_links.map((link, idx) => {
                          const displayLabel =
                            link.label || link.platform.charAt(0).toUpperCase() + link.platform.slice(1);
                          return (
                            <a
                              key={idx}
                              href={link.url}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-mono border hover:text-white hover:border-blue-500/50 transition-all"
                              style={{
                                borderColor: border,
                                backgroundColor: cardBg,
                                color: textSecondary,
                                borderRadius: radius,
                              }}
                            >
                              {renderSocialIcon(link.platform)}
                              <span>{displayLabel}</span>
                            </a>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Avatar Profile Image */}
                  {profile.avatar_url && (
                    <div className="shrink-0 relative group">
                      <div
                        className="absolute -inset-1 rounded-3xl blur-xl opacity-50 group-hover:opacity-80 transition-opacity"
                        style={{ backgroundColor: accent }}
                      />
                      <div
                        className="relative w-48 h-48 sm:w-64 sm:h-64 rounded-2xl overflow-hidden border-2 shadow-2xl"
                        style={{
                          borderColor: accent,
                          backgroundColor: cardBg,
                          borderRadius: radius,
                        }}
                      >
                        <img
                          src={profile.avatar_url}
                          alt={profile.full_name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      </div>

                      {/* Floating Job Availability Status Badge on Avatar */}
                      <div className="absolute -bottom-3 left-1/2 -translate-x-1/2 z-20 whitespace-nowrap">
                        <div
                          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold border backdrop-blur-md shadow-xl transition-all duration-300 ${
                            profile.job_availability === "Not Available"
                              ? "bg-gray-900/90 border-gray-700 text-gray-300 shadow-black/40"
                              : "bg-emerald-950/90 border-emerald-500/60 text-emerald-300 shadow-emerald-950/60"
                          }`}
                        >
                          <span
                            className={`w-2 h-2 rounded-full ${
                              profile.job_availability === "Not Available"
                                ? "bg-gray-400"
                                : "bg-emerald-400 animate-pulse"
                            }`}
                          />
                          <span>
                            {profile.job_availability === "Not Available"
                              ? "Not Available"
                              : "Available for Hire"}
                          </span>
                        </div>
                      </div>
                    </div>
                  )}
                </section>
              );

            case "about":
              return (
                <section id={`sec-${secType}`} key={sec.id} className="scroll-mt-24 space-y-8">
                  <div className="border-b pb-4" style={{ borderColor: border }}>
                    <h2 className="text-2xl sm:text-3xl font-bold">{sec.title}</h2>
                    {sec.subtitle && (
                      <p className="text-xs sm:text-sm mt-1" style={{ color: textSecondary }}>
                        {sec.subtitle}
                      </p>
                    )}
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <div
                      className="lg:col-span-2 p-6 rounded-2xl border leading-relaxed text-sm space-y-4"
                      style={{
                        backgroundColor: cardBg,
                        borderColor: border,
                        color: textPrimary,
                        borderRadius: radius,
                      }}
                    >
                      <div className="whitespace-pre-line">{profile.bio_markdown}</div>
                    </div>

                    {/* Editable Core Identity Card */}
                    <div
                      className="p-6 rounded-2xl border space-y-4 text-xs"
                      style={{
                        backgroundColor: bgSecondary,
                        borderColor: border,
                        borderRadius: radius,
                      }}
                    >
                      <h3 className="text-sm font-bold flex items-center gap-2">
                        <User className="w-4 h-4" style={{ color: accent }} />
                        <span>{coreIdentityData.card_title || "Core Identity"}</span>
                      </h3>

                      <div className="space-y-3 pt-2">
                        {profile.location && (
                          <div className="flex items-center space-x-2 text-gray-300">
                            <MapPin className="w-4 h-4 text-rose-400 shrink-0" />
                            <span>{profile.location}</span>
                          </div>
                        )}
                        {profile.contact_email && (
                          <div className="flex items-center space-x-2 text-gray-300 truncate">
                            <Mail className="w-4 h-4 text-blue-400 shrink-0" />
                            <a href={`mailto:${profile.contact_email}`} className="hover:underline truncate">
                              {profile.contact_email}
                            </a>
                          </div>
                        )}
                      </div>

                      <div className="pt-4 border-t space-y-2" style={{ borderColor: border }}>
                        <div className="text-[11px] font-mono text-gray-400">
                          {coreIdentityData.focus_label || "ENGINEERING FOCUS"}
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {(coreIdentityData.focus_tags || []).map((tag: string) => (
                            <span
                              key={tag}
                              className="px-2 py-0.5 rounded text-[10px] font-mono border"
                              style={{
                                borderColor: border,
                                backgroundColor: cardBg,
                                color: accent,
                              }}
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </section>
              );

            case "services":
              return (
                <section id={`sec-${secType}`} key={sec.id} className="scroll-mt-24 space-y-8">
                  <div className="border-b pb-4" style={{ borderColor: border }}>
                    <h2 className="text-2xl sm:text-3xl font-bold flex items-center gap-2">
                      <Briefcase className="w-6 h-6 text-emerald-400" />
                      <span>{sec.title || "Services & Consulting"}</span>
                    </h2>
                    {sec.subtitle && (
                      <p className="text-xs sm:text-sm mt-1" style={{ color: textSecondary }}>
                        {sec.subtitle}
                      </p>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {services.map((srv) => (
                      <div
                        key={srv.id}
                        className="p-6 rounded-2xl border transition-all hover:border-blue-500/40 flex flex-col justify-between"
                        style={{
                          backgroundColor: cardBg,
                          borderColor: border,
                          borderRadius: radius,
                        }}
                      >
                        <div className="space-y-4">
                          <div className="flex items-start justify-between">
                            <div className="flex items-center space-x-3">
                              <div
                                className="w-10 h-10 rounded-xl flex items-center justify-center border"
                                style={{
                                  backgroundColor: bgSecondary,
                                  borderColor: border,
                                }}
                              >
                                {renderServiceIcon(srv.icon)}
                              </div>
                              <div>
                                <h3 className="text-base font-bold text-white">{srv.title}</h3>
                                {srv.pricing_hint && (
                                  <span className="text-xs font-mono text-emerald-400 font-semibold">
                                    {srv.pricing_hint}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          <p className="text-xs leading-relaxed" style={{ color: textSecondary }}>
                            {srv.description}
                          </p>

                          {srv.features && srv.features.length > 0 && (
                            <ul className="space-y-2 pt-1 text-xs">
                              {srv.features.map((feat, idx) => (
                                <li key={idx} className="flex items-start space-x-2 text-gray-300">
                                  <CheckCircle2 className="w-3.5 h-3.5 text-blue-400 shrink-0 mt-0.5" />
                                  <span>{feat}</span>
                                </li>
                              ))}
                            </ul>
                          )}

                          {srv.technologies && srv.technologies.length > 0 && (
                            <div className="flex items-center gap-1.5 pt-2 flex-wrap">
                              {srv.technologies.map((t) => (
                                <span
                                  key={t}
                                  className="text-[10px] font-mono px-2 py-0.5 rounded border"
                                  style={{
                                    backgroundColor: bgSecondary,
                                    borderColor: border,
                                    color: textSecondary,
                                  }}
                                >
                                  {t}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>

                        <div className="mt-6 pt-4 border-t flex justify-end" style={{ borderColor: border }}>
                          <button
                            type="button"
                            onClick={() => navigateToSection("contact")}
                            className="inline-flex items-center space-x-1.5 text-xs font-semibold hover:underline cursor-pointer"
                            style={{ color: accent }}
                          >
                            <span>Request Service Inquiries</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              );

            case "startup":
              return (
                <section id={`sec-${secType}`} key={sec.id} className="scroll-mt-24 space-y-8">
                  <div className="border-b pb-4" style={{ borderColor: border }}>
                    <h2 className="text-2xl sm:text-3xl font-bold flex items-center gap-2">
                      <Rocket className="w-6 h-6 text-amber-400" />
                      <span>{sec.title || "Venture Spotlight"}</span>
                    </h2>
                    {sec.subtitle && (
                      <p className="text-xs sm:text-sm mt-1" style={{ color: textSecondary }}>
                        {sec.subtitle}
                      </p>
                    )}
                  </div>

                  <div className="space-y-6">
                    {startup_showcases.map((st) => (
                      <div
                        key={st.id}
                        className="p-8 rounded-3xl border relative overflow-hidden transition-all group"
                        style={{
                          backgroundColor: cardBg,
                          borderColor: border,
                          borderRadius: radius,
                        }}
                      >
                        {/* Background glow accent */}
                        <div
                          className="absolute -right-20 -top-20 w-80 h-80 rounded-full blur-3xl opacity-15 pointer-events-none"
                          style={{ backgroundColor: accent }}
                        />

                        <div className="relative z-10 space-y-4">
                          <div className="flex items-center justify-between flex-wrap gap-3">
                            <div className="flex items-center space-x-3">
                              <h3 className="text-2xl font-extrabold text-white">{st.name}</h3>
                              {st.badge_text && (
                                <span className="px-3 py-1 rounded-full text-xs font-mono font-semibold bg-amber-950/60 border border-amber-900/60 text-amber-300">
                                  {st.badge_text}
                                </span>
                              )}
                            </div>

                            <a
                              href={st.website_url}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center space-x-2 px-4 py-2 rounded-xl text-xs font-bold text-white shadow-lg transition-transform hover:scale-105"
                              style={{
                                backgroundColor: accent,
                                borderRadius: radius,
                              }}
                            >
                              <span>Explore Startup Platform</span>
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          </div>

                          {st.tagline && (
                            <p className="text-base font-medium text-blue-300">{st.tagline}</p>
                          )}

                          {st.description && (
                            <p className="text-sm leading-relaxed max-w-3xl" style={{ color: textSecondary }}>
                              {st.description}
                            </p>
                          )}

                          {/* Traction Metrics */}
                          {st.metrics && st.metrics.length > 0 && (
                            <div className="pt-4 flex items-center gap-4 flex-wrap">
                              {st.metrics.map((m, idx) => (
                                <div
                                  key={idx}
                                  className="px-4 py-2.5 rounded-xl border flex items-center space-x-2.5"
                                  style={{
                                    backgroundColor: bgSecondary,
                                    borderColor: border,
                                  }}
                                >
                                  <TrendingUp className="w-4 h-4 text-emerald-400" />
                                  <span className="text-base font-mono font-extrabold text-white">
                                    {m.value}
                                  </span>
                                  <span className="text-xs text-gray-400 font-medium">{m.label}</span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              );

            case "skills":
              return (
                <section id={`sec-${secType}`} key={sec.id} className="scroll-mt-24 space-y-8">
                  <div
                    className="border-b pb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-4"
                    style={{ borderColor: border }}
                  >
                    <div>
                      <h2 className="text-2xl sm:text-3xl font-bold flex items-center gap-2">
                        <Cpu className="w-6 h-6" style={{ color: accent }} />
                        <span>{sec.title}</span>
                      </h2>
                      {sec.subtitle && (
                        <p className="text-xs sm:text-sm mt-1" style={{ color: textSecondary }}>
                          {sec.subtitle}
                        </p>
                      )}
                    </div>

                    {/* Filter Tabs */}
                    <div className="flex flex-wrap gap-1.5">
                      {skillCategories.map((cat) => (
                        <button
                          key={cat}
                          onClick={() => setSelectedSkillCategory(cat)}
                          className={`px-3 py-1 rounded-lg text-xs font-mono transition-all ${
                            selectedSkillCategory === cat
                              ? "text-white font-bold shadow-md"
                              : "text-gray-400 hover:text-white"
                          }`}
                          style={{
                            backgroundColor: selectedSkillCategory === cat ? accent : cardBg,
                            borderRadius: radius,
                          }}
                        >
                          {cat}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                    {filteredSkills.map((sk) => (
                      <div
                        key={sk.id}
                        className="p-4 rounded-xl border transition-all hover:scale-[1.02] flex flex-col justify-between"
                        style={{
                          backgroundColor: cardBg,
                          borderColor: border,
                          borderRadius: radius,
                        }}
                      >
                        <div>
                          <div className="flex items-start justify-between">
                            <span className="text-xs font-bold text-white">{sk.name}</span>
                            <span className="text-[10px] font-mono text-gray-500 uppercase">{sk.category}</span>
                          </div>

                          {/* Optional Short Note */}
                          {sk.short_note && (
                            <p className="mt-1.5 text-[11px] text-gray-400 leading-snug line-clamp-2">
                              {sk.short_note}
                            </p>
                          )}
                        </div>

                        {sk.proficiency_percent && (
                          <div className="mt-4">
                            <div className="flex justify-between text-[10px] font-mono text-gray-400 mb-1">
                              <span>Proficiency</span>
                              <span>{sk.proficiency_percent}%</span>
                            </div>
                            <div className="w-full h-1.5 bg-black/40 rounded-full overflow-hidden">
                              <div
                                className="h-full rounded-full transition-all duration-500"
                                style={{
                                  width: `${sk.proficiency_percent}%`,
                                  backgroundColor: accent,
                                }}
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </section>
              );

            case "projects":
              return (
                <section id={`sec-${secType}`} key={sec.id} className="scroll-mt-24 space-y-8">
                  <div className="border-b pb-4" style={{ borderColor: border }}>
                    <h2 className="text-2xl sm:text-3xl font-bold flex items-center gap-2">
                      <Code2 className="w-6 h-6" style={{ color: accent }} />
                      <span>{sec.title}</span>
                    </h2>
                    {sec.subtitle && (
                      <p className="text-xs sm:text-sm mt-1" style={{ color: textSecondary }}>
                        {sec.subtitle}
                      </p>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {projects.map((proj) => (
                      <div
                        key={proj.id}
                        className="p-6 rounded-2xl border transition-all hover:border-blue-500/40 flex flex-col justify-between group"
                        style={{
                          backgroundColor: cardBg,
                          borderColor: border,
                          borderRadius: radius,
                        }}
                      >
                        <div>
                          {proj.cover_image_url && (
                            <div
                              className="mb-4 rounded-xl overflow-hidden aspect-video bg-black/50 border"
                              style={{ borderColor: border }}
                            >
                              <img
                                src={proj.cover_image_url}
                                alt={proj.title}
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                              />
                            </div>
                          )}

                          <div className="flex items-start justify-between gap-2">
                            <h3 className="text-base font-bold text-white group-hover:text-blue-400 transition-colors">
                              {proj.title}
                            </h3>
                            {proj.is_featured && (
                              <span
                                className="px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold"
                                style={{
                                  backgroundColor: `${accent}20`,
                                  color: accent,
                                  border: `1px solid ${accent}40`,
                                }}
                              >
                                Flagship
                              </span>
                            )}
                          </div>

                          <p className="mt-2 text-xs leading-relaxed" style={{ color: textSecondary }}>
                            {proj.summary}
                          </p>

                          {proj.tech_stack && proj.tech_stack.length > 0 && (
                            <div className="mt-4 flex flex-wrap gap-1.5">
                              {proj.tech_stack.map((tech) => (
                                <span
                                  key={tech}
                                  className="px-2 py-0.5 rounded text-[10px] font-mono border"
                                  style={{
                                    borderColor: border,
                                    backgroundColor: bgSecondary,
                                    color: textPrimary,
                                  }}
                                >
                                  {tech}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>

                        <div className="mt-6 pt-4 border-t flex items-center justify-between" style={{ borderColor: border }}>
                          <div className="flex items-center space-x-3">
                            {proj.repo_url && (
                              <a
                                href={proj.repo_url}
                                target="_blank"
                                rel="noreferrer"
                                className="text-xs flex items-center gap-1 hover:text-white transition-colors"
                                style={{ color: textSecondary }}
                              >
                                <Code2 className="w-3.5 h-3.5" />
                                <span>Source Code</span>
                              </a>
                            )}
                          </div>

                          {proj.demo_url && (
                            <a
                              href={proj.demo_url}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-xs font-bold hover:underline"
                              style={{ color: accent }}
                            >
                              <span>Live Preview</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              );

            case "experience":
              return (
                <section id={`sec-${secType}`} key={sec.id} className="scroll-mt-24 space-y-8">
                  <div className="border-b pb-4" style={{ borderColor: border }}>
                    <h2 className="text-2xl sm:text-3xl font-bold flex items-center gap-2">
                      <Briefcase className="w-6 h-6" style={{ color: accent }} />
                      <span>{sec.title}</span>
                    </h2>
                    {sec.subtitle && (
                      <p className="text-xs sm:text-sm mt-1" style={{ color: textSecondary }}>
                        {sec.subtitle}
                      </p>
                    )}
                  </div>

                  <div className="space-y-6">
                    {experiences.map((exp) => (
                      <div
                        key={exp.id}
                        className="p-6 rounded-2xl border transition-all"
                        style={{
                          backgroundColor: cardBg,
                          borderColor: border,
                          borderRadius: radius,
                        }}
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <div>
                            <h3 className="text-base font-bold text-white">{exp.role}</h3>
                            <div className="flex items-center space-x-2 text-xs font-medium" style={{ color: accent }}>
                              <span>{exp.company}</span>
                              {exp.location && (
                                <>
                                  <span className="text-gray-600">•</span>
                                  <span className="text-gray-400">{exp.location}</span>
                                </>
                              )}
                            </div>
                          </div>

                          {/* Month and Year with auto-calculated duration */}
                          <div className="flex items-center space-x-2 text-xs font-mono text-gray-400 flex-wrap">
                            <Calendar className="w-3.5 h-3.5" />
                            <span>
                              {formatMonthYear(exp.start_date)} — {exp.is_current ? "Present" : formatMonthYear(exp.end_date)}
                            </span>
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-sans font-bold bg-blue-950/60 border border-blue-800 text-blue-300">
                              {calculateExperienceDuration(exp.start_date, exp.end_date, exp.is_current)}
                            </span>
                            {exp.is_current && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-sans font-bold bg-emerald-950/60 border border-emerald-800 text-emerald-300">
                                Active
                              </span>
                            )}
                          </div>
                        </div>

                        {exp.description_markdown && (
                          <p className="mt-3 text-xs leading-relaxed" style={{ color: textSecondary }}>
                            {exp.description_markdown}
                          </p>
                        )}

                        {exp.highlights && exp.highlights.length > 0 && (
                          <ul className="mt-4 space-y-1.5 text-xs text-gray-300">
                            {exp.highlights.map((h, i) => (
                              <li key={i} className="flex items-start space-x-2">
                                <span className="font-bold text-base leading-none" style={{ color: accent }}>
                                  ›
                                </span>
                                <span>{h}</span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    ))}
                  </div>
                </section>
              );

            case "education":
              return (
                <section id={`sec-${secType}`} key={sec.id} className="scroll-mt-24 space-y-8">
                  <div className="border-b pb-4" style={{ borderColor: border }}>
                    <h2 className="text-2xl sm:text-3xl font-bold flex items-center gap-2">
                      <GraduationCap className="w-6 h-6" style={{ color: accent }} />
                      <span>{sec.title}</span>
                    </h2>
                    {sec.subtitle && (
                      <p className="text-xs sm:text-sm mt-1" style={{ color: textSecondary }}>
                        {sec.subtitle}
                      </p>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {educations.map((edu) => (
                      <div
                        key={edu.id}
                        className="p-5 rounded-xl border flex flex-col justify-between"
                        style={{
                          backgroundColor: cardBg,
                          borderColor: border,
                          borderRadius: radius,
                        }}
                      >
                        <div>
                          <div className="flex items-start justify-between">
                            <h3 className="text-sm font-bold text-white">{edu.degree}</h3>
                            {edu.grade_or_gpa && (
                              <span className="text-[11px] font-mono text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-800/60">
                                GPA: {edu.grade_or_gpa}
                              </span>
                            )}
                          </div>

                          <div className="text-xs font-medium mt-1" style={{ color: accent }}>
                            {edu.institution}
                          </div>

                          {edu.field_of_study && (
                            <div className="text-xs text-gray-400 mt-0.5">
                              Specialization: {edu.field_of_study}
                            </div>
                          )}
                        </div>

                        {/* Year-only interval display with Currently Studying */}
                        <div
                          className="mt-4 pt-3 border-t text-[11px] font-mono text-gray-400 flex items-center justify-between"
                          style={{ borderColor: border }}
                        >
                          <div className="flex items-center space-x-1.5">
                            <Calendar className="w-3.5 h-3.5 text-blue-400" />
                            <span>{formatEduYears(edu)}</span>
                          </div>
                          {edu.is_current && (
                            <span className="text-[10px] font-sans font-semibold text-cyan-300 bg-cyan-950/60 border border-cyan-800/60 px-2 py-0.5 rounded">
                              Currently Studying
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              );

            case "blog":
              return (
                <section id={`sec-${secType}`} key={sec.id} className="scroll-mt-24 space-y-8">
                  <div className="border-b pb-4" style={{ borderColor: border }}>
                    <h2 className="text-2xl sm:text-3xl font-bold flex items-center gap-2">
                      <FileText className="w-6 h-6 text-indigo-400" />
                      <span>{sec.title || "Engineering Insights"}</span>
                    </h2>
                    {sec.subtitle && (
                      <p className="text-xs sm:text-sm mt-1" style={{ color: textSecondary }}>
                        {sec.subtitle}
                      </p>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {blog_posts.map((post) => (
                      <div
                        key={post.id}
                        className="p-6 rounded-2xl border transition-all hover:border-indigo-500/40 flex flex-col justify-between"
                        style={{
                          backgroundColor: cardBg,
                          borderColor: border,
                          borderRadius: radius,
                        }}
                      >
                        <div className="space-y-3">
                          <div className="flex items-center justify-between text-[11px] text-gray-500 font-mono">
                            <span className="flex items-center gap-1">
                              <Clock className="w-3 h-3 text-indigo-400" />
                              {post.reading_time_minutes} min read
                            </span>
                            {post.published_at && (
                              <span>{formatMonthYear(post.published_at)}</span>
                            )}
                          </div>

                          <h3 className="text-base font-bold text-white line-clamp-2 hover:text-indigo-300 transition-colors">
                            {post.title}
                          </h3>

                          {post.summary && (
                            <p className="text-xs leading-relaxed line-clamp-3" style={{ color: textSecondary }}>
                              {post.summary}
                            </p>
                          )}

                          {post.tags && post.tags.length > 0 && (
                            <div className="flex flex-wrap gap-1.5 pt-1">
                              {post.tags.map((t) => (
                                <span
                                  key={t}
                                  className="text-[10px] font-mono px-2 py-0.5 rounded border text-indigo-300"
                                  style={{
                                    backgroundColor: bgSecondary,
                                    borderColor: border,
                                  }}
                                >
                                  #{t}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>

                        <div className="mt-6 pt-4 border-t flex justify-end" style={{ borderColor: border }}>
                          <button
                            type="button"
                            onClick={() => setActiveArticleModal(post)}
                            className="inline-flex items-center space-x-1.5 text-xs font-bold text-indigo-400 hover:text-indigo-300 transition-colors cursor-pointer"
                          >
                            <span>Read Article</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              );

            case "publications":
              return (
                <section id={`sec-${secType}`} key={sec.id} className="scroll-mt-24 space-y-8">
                  <div className="border-b pb-4" style={{ borderColor: border }}>
                    <h2 className="text-2xl sm:text-3xl font-bold flex items-center gap-2">
                      <BookOpen className="w-6 h-6" style={{ color: accent }} />
                      <span>{sec.title}</span>
                    </h2>
                    {sec.subtitle && (
                      <p className="text-xs sm:text-sm mt-1" style={{ color: textSecondary }}>
                        {sec.subtitle}
                      </p>
                    )}
                  </div>

                  <div className="space-y-4">
                    {publications.map((pub) => (
                      <div
                        key={pub.id}
                        className="p-5 rounded-xl border flex flex-col justify-between"
                        style={{
                          backgroundColor: cardBg,
                          borderColor: border,
                          borderRadius: radius,
                        }}
                      >
                        <div>
                          <div className="flex items-start justify-between gap-3">
                            <h3 className="text-sm font-bold text-white">{pub.title}</h3>
                            {pub.is_featured && (
                              <span
                                className="px-2 py-0.5 rounded text-[10px] font-mono shrink-0"
                                style={{
                                  backgroundColor: `${accent}20`,
                                  color: accent,
                                  border: `1px solid ${accent}40`,
                                }}
                              >
                                Selected
                              </span>
                            )}
                          </div>

                          <p className="text-xs text-gray-400 mt-1">{pub.authors}</p>
                          {pub.venue && (
                            <p className="text-xs font-medium mt-0.5" style={{ color: accent }}>
                              {pub.venue}
                            </p>
                          )}
                        </div>

                        <div className="mt-4 pt-3 border-t flex items-center justify-between" style={{ borderColor: border }}>
                          <span className="text-[11px] font-mono text-gray-500">
                            {pub.publication_date || "Peer Reviewed"}
                          </span>

                          <div className="flex items-center space-x-3">
                            {pub.doi && (
                              <a
                                href={`https://doi.org/${pub.doi}`}
                                target="_blank"
                                rel="noreferrer"
                                className="text-[11px] font-mono text-gray-400 hover:text-white"
                              >
                                DOI: {pub.doi}
                              </a>
                            )}
                            {pub.paper_url && (
                              <a
                                href={pub.paper_url}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 text-xs font-bold hover:underline"
                                style={{ color: accent }}
                              >
                                <span>Read Paper</span>
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              );

            case "certifications":
              return (
                <section id={`sec-${secType}`} key={sec.id} className="scroll-mt-24 space-y-8">
                  <div className="border-b pb-4" style={{ borderColor: border }}>
                    <h2 className="text-2xl sm:text-3xl font-bold flex items-center gap-2">
                      <Award className="w-6 h-6" style={{ color: accent }} />
                      <span>{sec.title}</span>
                    </h2>
                    {sec.subtitle && (
                      <p className="text-xs sm:text-sm mt-1" style={{ color: textSecondary }}>
                        {sec.subtitle}
                      </p>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                    {certifications.map((c) => (
                      <div
                        key={c.id}
                        className="p-5 rounded-xl border flex flex-col justify-between"
                        style={{
                          backgroundColor: cardBg,
                          borderColor: border,
                          borderRadius: radius,
                        }}
                      >
                        <div>
                          <div
                            className="w-8 h-8 rounded-lg flex items-center justify-center mb-3"
                            style={{ backgroundColor: `${accent}20`, color: accent }}
                          >
                            <Award className="w-4 h-4" />
                          </div>
                          <h3 className="text-xs font-bold text-white">{c.name}</h3>
                          <p className="text-[11px] mt-1 font-medium" style={{ color: accent }}>
                            {c.issuing_organization}
                          </p>

                          {/* Achievement Year Only */}
                          <div className="mt-3 flex items-center gap-1.5 text-[11px] font-mono text-gray-400">
                            <Calendar className="w-3 h-3 text-blue-400" />
                            <span>
                              Achieved{" "}
                              {c.issue_year ||
                                (c.issue_date ? c.issue_date.split("-")[0] : "")}
                            </span>
                          </div>
                        </div>

                        {c.credential_url && (
                          <div className="mt-4 pt-3 border-t" style={{ borderColor: border }}>
                            <a
                              href={c.credential_url}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-[11px] font-bold hover:underline"
                              style={{ color: accent }}
                            >
                              <span>Verify Credential</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </section>
              );

            case "contact":
              return (
                <section id={`sec-${secType}`} key={sec.id} className="scroll-mt-24 space-y-8">
                  <div className="border-b pb-4" style={{ borderColor: border }}>
                    <h2 className="text-2xl sm:text-3xl font-bold flex items-center gap-2">
                      <Mail className="w-6 h-6" style={{ color: accent }} />
                      <span>{sec.title}</span>
                    </h2>
                    {sec.subtitle && (
                      <p className="text-xs sm:text-sm mt-1" style={{ color: textSecondary }}>
                        {sec.subtitle}
                      </p>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    {/* Left: Contact Info */}
                    <div className="space-y-6">
                      <p className="text-sm leading-relaxed" style={{ color: textSecondary }}>
                        Interested in discussing systems architecture, enterprise scale, or collaborative technical opportunities? Reach out directly.
                      </p>

                      <div className="space-y-3">
                        {profile.contact_email && (
                          <div
                            className="p-4 rounded-xl border flex items-center space-x-3"
                            style={{
                              backgroundColor: cardBg,
                              borderColor: border,
                              borderRadius: radius,
                            }}
                          >
                            <Mail className="w-5 h-5" style={{ color: accent }} />
                            <div>
                              <div className="text-[11px] text-gray-400 font-mono">PRIMARY INBOX</div>
                              <a href={`mailto:${profile.contact_email}`} className="text-xs font-bold text-white hover:underline">
                                {profile.contact_email}
                              </a>
                            </div>
                          </div>
                        )}

                        {profile.location && (
                          <div
                            className="p-4 rounded-xl border flex items-center space-x-3"
                            style={{
                              backgroundColor: cardBg,
                              borderColor: border,
                              borderRadius: radius,
                            }}
                          >
                            <MapPin className="w-5 h-5 text-rose-400" />
                            <div>
                              <div className="text-[11px] text-gray-400 font-mono">LOCATION & TIMEZONE</div>
                              <div className="text-xs font-bold text-white">{profile.location}</div>
                            </div>
                          </div>
                        )}

                        <div
                          className="p-4 rounded-xl border space-y-1 text-xs"
                          style={{
                            backgroundColor: bgSecondary,
                            borderColor: border,
                            borderRadius: radius,
                          }}
                        >
                          <div className="font-semibold text-blue-400 flex items-center gap-1.5">
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>Where do inquiries go?</span>
                          </div>
                          <p className="text-[11px] text-gray-400 leading-relaxed">
                            Messages submitted here are routed directly into S. R. Sahed's verified Studio Inbox with audit logging. You will receive a direct reply to your submitted email address.
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Right: Direct Outreach Form with Live Ingestion */}
                    <div
                      className="p-6 rounded-2xl border"
                      style={{
                        backgroundColor: cardBg,
                        borderColor: border,
                        borderRadius: radius,
                      }}
                    >
                      {contactSubmitted ? (
                        <div className="text-center py-10 space-y-3">
                          <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto" />
                          <h4 className="text-base font-bold text-white">Message Delivered to Studio Inbox</h4>
                          <p className="text-xs text-gray-300 max-w-sm mx-auto leading-relaxed">
                            Thank you for reaching out, {contactForm.name}! Your inquiry has been securely stored in S. R. Sahed's Studio Inbox. S. R. Sahed will review and respond directly to <span className="font-mono text-blue-400">{contactForm.email}</span>.
                          </p>
                          <button
                            type="button"
                            onClick={() => {
                              setContactSubmitted(false);
                              setContactForm({ name: "", email: "", subject: "", message: "" });
                            }}
                            className="mt-4 px-4 py-2 rounded-lg text-xs font-semibold bg-gray-800 hover:bg-gray-700 text-white"
                          >
                            Send Another Message
                          </button>
                        </div>
                      ) : (
                        <form onSubmit={handleContactSubmit} className="space-y-4 text-xs">
                          {contactError && (
                            <div className="p-3 rounded-lg bg-rose-950/40 border border-rose-800 text-rose-300 text-xs">
                              {contactError}
                            </div>
                          )}

                          <div>
                            <label className="block text-gray-400 mb-1 font-medium">Your Name *</label>
                            <input
                              type="text"
                              required
                              value={contactForm.name}
                              onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                              placeholder="e.g. Alex Mercer"
                              className="w-full px-3.5 py-2.5 rounded-lg border text-white placeholder-gray-500 focus:outline-none"
                              style={{
                                backgroundColor: bgSecondary,
                                borderColor: border,
                                borderRadius: radius,
                              }}
                            />
                          </div>

                          <div>
                            <label className="block text-gray-400 mb-1 font-medium">Email Address *</label>
                            <input
                              type="email"
                              required
                              value={contactForm.email}
                              onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                              placeholder="alex@company.com"
                              className="w-full px-3.5 py-2.5 rounded-lg border text-white placeholder-gray-500 focus:outline-none"
                              style={{
                                backgroundColor: bgSecondary,
                                borderColor: border,
                                borderRadius: radius,
                              }}
                            />
                          </div>

                          <div>
                            <label className="block text-gray-400 mb-1 font-medium">Subject</label>
                            <input
                              type="text"
                              value={contactForm.subject}
                              onChange={(e) => setContactForm({ ...contactForm, subject: e.target.value })}
                              placeholder="e.g. Distributed Systems Advisory / Cloud Consulting"
                              className="w-full px-3.5 py-2.5 rounded-lg border text-white placeholder-gray-500 focus:outline-none"
                              style={{
                                backgroundColor: bgSecondary,
                                borderColor: border,
                                borderRadius: radius,
                              }}
                            />
                          </div>

                          <div>
                            <label className="block text-gray-400 mb-1 font-medium">Message *</label>
                            <textarea
                              rows={4}
                              required
                              value={contactForm.message}
                              onChange={(e) => setContactForm({ ...contactForm, message: e.target.value })}
                              placeholder="Detail your inquiry, project scope, or opportunity..."
                              className="w-full px-3.5 py-2.5 rounded-lg border text-white placeholder-gray-500 focus:outline-none"
                              style={{
                                backgroundColor: bgSecondary,
                                borderColor: border,
                                borderRadius: radius,
                              }}
                            />
                          </div>

                          <button
                            type="submit"
                            disabled={contactSubmitting}
                            className="w-full py-2.5 text-xs font-bold text-white shadow-lg transition-all hover:opacity-90 flex items-center justify-center space-x-2 disabled:opacity-50 cursor-pointer"
                            style={{
                              backgroundColor: accent,
                              borderRadius: radius,
                            }}
                          >
                            {contactSubmitting ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Send className="w-3.5 h-3.5" />
                            )}
                            <span>{contactSubmitting ? "Transmitting..." : "Transmit to Studio Inbox"}</span>
                          </button>
                        </form>
                      )}
                    </div>
                  </div>
                </section>
              );

            default:
              return null;
          }
        })()}
      </div>

      {/* Interactive Section Step / Pagination Bar */}
      <div
        className="mt-16 pt-8 border-t flex flex-col sm:flex-row items-center justify-between gap-4"
        style={{ borderColor: border }}
      >
        {prevSection ? (
          <button
            type="button"
            onClick={() => navigateToSection(prevSection.section_type)}
            className="inline-flex items-center space-x-2 px-4 py-2 rounded-lg text-xs font-semibold border transition-all hover:bg-white/5 group cursor-pointer"
            style={{
              borderColor: border,
              backgroundColor: cardBg,
              color: textPrimary,
              borderRadius: radius,
            }}
          >
            <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-1 transition-transform" style={{ color: accent }} />
            <span>Previous: {prevSection.title}</span>
          </button>
        ) : (
          <div className="hidden sm:block" />
        )}

        {/* Step dots indicator */}
        <div className="flex items-center space-x-2">
          {activeSections.map((s) => {
            const isCur = s.section_type.toLowerCase() === activeSectionType.toLowerCase();
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => navigateToSection(s.section_type)}
                title={`Go to ${s.title}`}
                className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                  isCur ? "w-6" : "w-2 bg-gray-600 hover:bg-gray-400"
                }`}
                style={isCur ? { backgroundColor: accent } : {}}
              />
            );
          })}
        </div>

        {nextSection ? (
          <button
            type="button"
            onClick={() => navigateToSection(nextSection.section_type)}
            className="inline-flex items-center space-x-2 px-4 py-2 rounded-lg text-xs font-semibold border transition-all hover:bg-white/5 group cursor-pointer"
            style={{
              borderColor: border,
              backgroundColor: cardBg,
              color: textPrimary,
              borderRadius: radius,
            }}
          >
            <span>Next: {nextSection.title}</span>
            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" style={{ color: accent }} />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => navigateToSection(activeSections[0].section_type)}
            className="inline-flex items-center space-x-2 px-4 py-2 rounded-lg text-xs font-semibold border transition-all hover:bg-white/5 cursor-pointer"
            style={{
              borderColor: border,
              backgroundColor: cardBg,
              color: textPrimary,
              borderRadius: radius,
            }}
          >
            <span>Back to Overview</span>
            <ArrowRight className="w-3.5 h-3.5" style={{ color: accent }} />
          </button>
        )}
      </div>
    </div>
  );
})}
</main>

      {/* Article Reader Modal */}
      {activeArticleModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
          <div
            className="w-full max-w-2xl border rounded-2xl shadow-2xl p-6 sm:p-8 max-h-[90vh] overflow-y-auto space-y-6"
            style={{
              backgroundColor: cardBg,
              borderColor: border,
              borderRadius: radius,
            }}
          >
            <div className="flex items-start justify-between gap-4 pb-4 border-b" style={{ borderColor: border }}>
              <div>
                <div className="flex items-center space-x-2 text-xs font-mono text-gray-400 mb-2">
                  <Clock className="w-3.5 h-3.5 text-indigo-400" />
                  <span>{activeArticleModal.reading_time_minutes} min read</span>
                  {activeArticleModal.published_at && (
                    <>
                      <span>•</span>
                      <span>{formatMonthYear(activeArticleModal.published_at)}</span>
                    </>
                  )}
                </div>
                <h2 className="text-xl sm:text-2xl font-extrabold text-white">
                  {activeArticleModal.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setActiveArticleModal(null)}
                className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {activeArticleModal.summary && (
              <div
                className="p-4 rounded-xl border text-xs leading-relaxed font-medium text-blue-200"
                style={{
                  backgroundColor: bgSecondary,
                  borderColor: border,
                }}
              >
                {activeArticleModal.summary}
              </div>
            )}

            <div className="prose prose-invert max-w-none text-xs sm:text-sm text-gray-200 leading-relaxed whitespace-pre-wrap font-sans">
              {activeArticleModal.content_markdown}
            </div>

            <div className="pt-4 border-t flex justify-end" style={{ borderColor: border }}>
              <button
                type="button"
                onClick={() => setActiveArticleModal(null)}
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-gray-800 hover:bg-gray-700 text-white"
              >
                Close Article
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Footer */}
      <footer
        className="mt-20 border-t py-8 px-6 text-center text-xs"
        style={{
          borderColor: border,
          backgroundColor: bgSecondary,
          color: textSecondary,
        }}
      >
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center space-x-2">
            <span className="font-bold text-white">{profile.full_name}</span>
            <span>•</span>
            <span className="font-mono text-[11px]">SR Portfolio OS</span>
            {data.version_number && (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-blue-950/60 border border-blue-800 text-blue-300">
                v{data.version_number}
              </span>
            )}
          </div>

          <div className="flex items-center space-x-4">
            <a href="/admin" className="text-gray-400 hover:text-white transition-colors">
              Studio Portal
            </a>
            <span>•</span>
            <span>Zero-Redeployment Headless Architecture</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
