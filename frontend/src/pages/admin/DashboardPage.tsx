import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import {
  Layers,
  LogOut,
  FolderGit2,
  Cpu,
  Briefcase,
  GraduationCap,
  BookOpen,
  Award,
  Palette,
  Send,
  UserCheck,
  Eye,
  CheckCircle2,
  ExternalLink,
  Sparkles,
  ArrowRight,
  Rocket,
  FileText,
  Inbox,
  Wrench,
  Users,
  KeyRound,
} from "lucide-react";
import { ProfileTab } from "./tabs/ProfileTab";
import { ProjectsTab } from "./tabs/ProjectsTab";
import { SkillsTab } from "./tabs/SkillsTab";
import { ExperienceTab } from "./tabs/ExperienceTab";
import { EducationTab } from "./tabs/EducationTab";
import { PublicationsTab } from "./tabs/PublicationsTab";
import { CertificationsTab } from "./tabs/CertificationsTab";
import { BlogTab } from "./tabs/BlogTab";
import { StartupTab } from "./tabs/StartupTab";
import { ServicesTab } from "./tabs/ServicesTab";
import { MessagesTab } from "./tabs/MessagesTab";
import { SectionsTab } from "./tabs/SectionsTab";
import { ThemesTab } from "./tabs/ThemesTab";
import { PublishTab } from "./tabs/PublishTab";
import { UsersTab } from "./tabs/UsersTab";
import { SecurityTab } from "./tabs/SecurityTab";

export function DashboardPage() {
  const { user, portfolio, logout, refreshSession } = useAuth();
  const [activeTab, setActiveTab] = useState("overview");
  const [unreadCount, setUnreadCount] = useState(0);

  const isSuperAdmin = Boolean(user?.is_superuser || user?.role === "superadmin");

  useEffect(() => {
    fetch("/api/v1/admin/messages/unread-count", { credentials: "include" })
      .then((res) => (res.ok ? res.json() : { unread_count: 0 }))
      .then((data) => setUnreadCount(data.unread_count || 0))
      .catch(() => {});
  }, [activeTab]);

  const navigationItems = [
    { id: "overview", label: "Studio Overview", icon: Layers, group: "general" },
    ...(isSuperAdmin
      ? [{ id: "users", label: "User Management", icon: Users, group: "admin" }]
      : []),
    { id: "profile", label: "Profile & Bio", icon: UserCheck, group: "content" },
    { id: "services", label: "Services & Offerings", icon: Wrench, group: "content" },
    { id: "startup", label: "Startup Showcase", icon: Rocket, group: "content" },
    { id: "blog", label: "Blog & Articles", icon: FileText, group: "content" },
    { id: "projects", label: "Projects & Repos", icon: FolderGit2, group: "content" },
    { id: "skills", label: "Skills & Stack", icon: Cpu, group: "content" },
    { id: "experience", label: "Work Experience", icon: Briefcase, group: "content" },
    { id: "education", label: "Education & Research", icon: GraduationCap, group: "content" },
    { id: "publications", label: "Publications", icon: BookOpen, group: "content" },
    { id: "certifications", label: "Certifications", icon: Award, group: "content" },
    { id: "messages", label: "Studio Inbox", icon: Inbox, group: "inbox", badge: unreadCount },
    { id: "sections", label: "Section Registry", icon: Layers, group: "layout" },
    { id: "themes", label: "Themes & Design", icon: Palette, group: "layout" },
    { id: "publish", label: "Publish & Rollback", icon: Send, group: "delivery" },
    { id: "security", label: "Account & Security", icon: KeyRound, group: "account" },
  ];

  return (
    <div className="min-h-screen bg-[#0B0F17] text-gray-100 flex flex-col font-sans selection:bg-blue-500 selection:text-white">
      {/* Top Navbar */}
      <header className="border-b border-gray-800/80 bg-[#0B0F17]/90 backdrop-blur-md sticky top-0 z-50 px-6 py-3.5">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <div className="w-9 h-9 rounded-lg bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center font-bold text-white shadow-md shadow-blue-500/20">
              SR
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="font-semibold text-white text-sm">SR Portfolio OS</span>
                <span className="text-[11px] font-mono text-blue-400 bg-blue-950/70 border border-blue-800/60 px-2 py-0.5 rounded-full">
                  Studio
                </span>
              </div>
              <p className="text-xs text-gray-400">
                Active: <span className="text-gray-200 font-medium">{portfolio?.title}</span> (/{portfolio?.slug})
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-3">
            {/* Draft Status Badge */}
            <div className="hidden sm:flex items-center space-x-1.5 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs font-mono">
              <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
              <span>Draft Revision #{portfolio?.draft_version}</span>
            </div>

            {/* Quick Preview Link */}
            <Link
              to="/preview"
              className="hidden md:flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-gray-900 border border-gray-800 hover:border-gray-700 text-xs text-gray-300 hover:text-white transition-colors"
            >
              <Eye className="w-3.5 h-3.5 text-blue-400" />
              <span>Private Preview</span>
            </Link>

            {/* User Details & Logout */}
            <div className="flex items-center space-x-3 pl-3 border-l border-gray-800">
              <div className="text-right hidden sm:block">
                <div className="flex items-center justify-end space-x-1.5">
                  <span className="text-xs font-medium text-white">{user?.full_name}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded text-[10px] font-mono uppercase font-semibold ${
                      isSuperAdmin
                        ? "bg-rose-950/80 text-rose-300 border border-rose-800/60"
                        : "bg-blue-950/80 text-blue-300 border border-blue-800/60"
                    }`}
                  >
                    {isSuperAdmin ? "SuperAdmin" : "Owner"}
                  </span>
                </div>
                <div className="text-[11px] text-gray-500 font-mono">{user?.email}</div>
              </div>

              <button
                onClick={() => logout()}
                className="p-2 rounded-lg bg-gray-900 border border-gray-800 hover:bg-rose-950/30 hover:border-rose-900 hover:text-rose-400 text-gray-400 transition-colors"
                title="Sign Out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Studio Body with Sidebar */}
      <div className="flex-1 max-w-7xl w-full mx-auto flex flex-col md:flex-row px-4 sm:px-6 py-6 gap-6">
        {/* Sidebar Tabs */}
        <aside className="w-full md:w-64 shrink-0">
          <nav className="space-y-1 bg-gray-900/40 border border-gray-800/80 rounded-xl p-2.5 backdrop-blur-sm sticky top-20">
            <div className="px-3 py-1.5 text-[10px] uppercase tracking-wider font-semibold text-gray-500">
              Workspace
            </div>
            {navigationItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium transition-all ${
                    isActive
                      ? "bg-blue-600 text-white shadow-md shadow-blue-600/30"
                      : "text-gray-400 hover:text-white hover:bg-gray-800/60"
                  }`}
                >
                  <div className="flex items-center space-x-3 truncate">
                    <Icon className={`w-4 h-4 shrink-0 ${isActive ? "text-white" : "text-gray-500"}`} />
                    <span className="truncate">{item.label}</span>
                  </div>
                  {item.badge !== undefined && item.badge > 0 && (
                    <span className="ml-2 px-1.5 py-0.5 rounded-full bg-blue-500 text-white text-[10px] font-bold">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Content Area */}
        <main className="flex-1 min-w-0">
          {activeTab === "overview" && (
            <div className="space-y-6">
              {/* Banner Card */}
              <div className="p-6 rounded-2xl bg-gradient-to-r from-blue-900/30 via-indigo-900/20 to-purple-900/10 border border-blue-500/20 backdrop-blur-md">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="inline-flex items-center space-x-2 text-xs font-medium text-emerald-300 bg-emerald-950/60 border border-emerald-800/50 px-2.5 py-1 rounded-full mb-3">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Studio Ready: Content Management & Media Storage Active</span>
                    </div>
                    <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
                      Welcome, {user?.full_name}
                    </h2>
                    <p className="mt-1 text-sm text-gray-300 max-w-2xl leading-relaxed">
                      All changes are drafted in real-time in isolated revision tables. Publishing generates an atomic, immutable snapshot for zero-join public delivery.
                    </p>
                  </div>
                  <Link
                    to="/"
                    target="_blank"
                    className="hidden sm:inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-blue-600/20 hover:bg-blue-600/30 border border-blue-500/30 text-blue-300 text-xs font-medium transition-colors"
                  >
                    <span>View Live Site</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>

              {/* Status Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="p-5 rounded-xl bg-gray-900/40 border border-gray-800/80">
                  <div className="text-xs text-gray-400 font-medium">Session Identity</div>
                  <div className="mt-2 text-lg font-bold text-white truncate">{user?.email}</div>
                  <div className="mt-1 text-xs text-emerald-400 font-mono flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                    <span>{isSuperAdmin ? "Platform SuperAdmin" : "Portfolio Owner"}</span>
                  </div>
                </div>

                <div className="p-5 rounded-xl bg-gray-900/40 border border-gray-800/80">
                  <div className="text-xs text-gray-400 font-medium">Active Portfolio</div>
                  <div className="mt-2 text-lg font-bold text-white">/{portfolio?.slug}</div>
                  <div className="mt-1 text-xs text-blue-400 font-mono">
                    Revision: #{portfolio?.draft_version}
                  </div>
                </div>

                <div className="p-5 rounded-xl bg-gray-900/40 border border-gray-800/80">
                  <div className="text-xs text-gray-400 font-medium">Inbound Inquiries</div>
                  <div className="mt-2 text-lg font-bold text-amber-300">{unreadCount} Unread</div>
                  <div className="mt-1 text-xs text-gray-400 font-mono">
                    Direct Contact Form Ingestion
                  </div>
                </div>
              </div>

              {/* Fast Jump Grid */}
              <div className="p-6 rounded-2xl bg-gray-900/40 border border-gray-800/80">
                <h3 className="font-semibold text-white text-sm mb-4 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-blue-400" />
                  <span>Content Management Hub</span>
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {[
                    ...(isSuperAdmin
                      ? [
                          {
                            id: "users",
                            title: "User Management",
                            desc: "Provision tenant accounts, reset credentials, & audit portfolios",
                            icon: Users,
                          },
                        ]
                      : []),
                    { id: "profile", title: "Profile & Bio", desc: "Hero titles, Core Identity, & social links", icon: UserCheck },
                    { id: "services", title: "Services & Offerings", desc: "Architectural advisory & consulting services", icon: Wrench },
                    { id: "startup", title: "Startup Showcase", desc: "Promote your venture with links & traction", icon: Rocket },
                    { id: "blog", title: "Blog & Articles", desc: "Engineering deep-dives & architectural insights", icon: FileText },
                    { id: "projects", title: "Projects & Demos", desc: "Featured repositories, tags, & live links", icon: FolderGit2 },
                    { id: "skills", title: "Skills & Stack", desc: "Categorized competencies with optional notes", icon: Cpu },
                    { id: "experience", title: "Work Experience", desc: "Month/Year timeline & auto-calculated duration", icon: Briefcase },
                    { id: "education", title: "Education & Research", desc: "Academic credentials & graduation years", icon: GraduationCap },
                    { id: "certifications", title: "Certifications", desc: "Mandatory issue dates & cloud accreditations", icon: Award },
                    { id: "messages", title: "Studio Inbox", desc: "View inquiries sent from contact form", icon: Inbox },
                    { id: "sections", title: "Section Registry", desc: "Toggle, reorder, & configure sections", icon: Layers },
                    { id: "publish", title: "Publish & Delivery", desc: "Generate immutable release snapshots", icon: Send },
                    { id: "security", title: "Account & Security", desc: "Update password & manage session authentication", icon: KeyRound },
                  ].map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.id}
                        onClick={() => setActiveTab(item.id)}
                        className="p-4 rounded-xl bg-gray-950/60 border border-gray-800/80 hover:border-blue-500/40 hover:bg-gray-900/50 transition-all text-left group flex items-start justify-between"
                      >
                        <div className="flex items-start gap-3">
                          <div className="w-8 h-8 rounded-lg bg-gray-900 border border-gray-800 group-hover:border-blue-500/30 flex items-center justify-center text-gray-400 group-hover:text-blue-400 shrink-0">
                            <Icon className="w-4 h-4" />
                          </div>
                          <div>
                            <div className="text-xs font-semibold text-white group-hover:text-blue-400 transition-colors">
                              {item.title}
                            </div>
                            <div className="text-[11px] text-gray-400 mt-0.5 leading-tight">
                              {item.desc}
                            </div>
                          </div>
                        </div>
                        <ArrowRight className="w-3.5 h-3.5 text-gray-600 group-hover:text-blue-400 shrink-0 ml-2" />
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {activeTab === "users" && isSuperAdmin && <UsersTab />}
          {activeTab === "security" && <SecurityTab />}
          {activeTab === "profile" && <ProfileTab onSaved={refreshSession} />}
          {activeTab === "services" && <ServicesTab onSaved={refreshSession} />}
          {activeTab === "startup" && <StartupTab onSaved={refreshSession} />}
          {activeTab === "blog" && <BlogTab onSaved={refreshSession} />}
          {activeTab === "projects" && <ProjectsTab onSaved={refreshSession} />}
          {activeTab === "skills" && <SkillsTab onSaved={refreshSession} />}
          {activeTab === "experience" && <ExperienceTab onSaved={refreshSession} />}
          {activeTab === "education" && <EducationTab onSaved={refreshSession} />}
          {activeTab === "publications" && <PublicationsTab onSaved={refreshSession} />}
          {activeTab === "certifications" && <CertificationsTab onSaved={refreshSession} />}
          {activeTab === "messages" && <MessagesTab />}
          {activeTab === "sections" && <SectionsTab onSaved={refreshSession} />}
          {activeTab === "themes" && <ThemesTab onSaved={refreshSession} />}
          {activeTab === "publish" && <PublishTab onSaved={refreshSession} />}
        </main>
      </div>
    </div>
  );
}
