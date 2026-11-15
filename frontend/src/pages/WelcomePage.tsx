import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ShieldCheck,
  Database,
  ArrowRight,
  Lock,
  Layers,
  Sparkles,
  ExternalLink,
} from "lucide-react";

interface HealthData {
  status: string;
  app_name: string;
  environment: string;
  version: string;
  database: string;
}

export function WelcomePage() {
  const [health, setHealth] = useState<HealthData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/v1/health")
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data: HealthData) => {
        setHealth(data);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message);
        setLoading(false);
      });
  }, []);

  return (
    <div className="min-h-screen bg-[#0B0F17] text-gray-100 flex flex-col justify-between relative overflow-hidden font-sans selection:bg-blue-500 selection:text-white">
      {/* Background ambient lighting */}
      <div className="absolute top-[-10%] left-[20%] w-[500px] h-[500px] rounded-full bg-blue-600/10 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[15%] w-[600px] h-[600px] rounded-full bg-indigo-600/10 blur-[150px] pointer-events-none" />
      <div className="absolute inset-0 bg-[radial-gradient(#1e2638_1px,transparent_1px)] [background-size:24px_24px] opacity-40 pointer-events-none" />

      {/* Header Bar */}
      <header className="relative z-10 border-b border-gray-800/80 bg-[#0B0F17]/70 backdrop-blur-md px-6 py-4">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-9 h-9 rounded-lg bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center font-bold text-white shadow-md shadow-blue-500/20">
              SR
            </div>
            <div>
              <span className="font-semibold tracking-tight text-white text-base">
                SR Portfolio OS
              </span>
              <span className="ml-2 text-xs font-mono text-blue-400 bg-blue-950/60 border border-blue-800/50 px-2 py-0.5 rounded-full">
                v0.1.0-alpha
              </span>
            </div>
          </div>

          <div className="flex items-center space-x-4">
            {/* Live Backend Indicator */}
            <div className="flex items-center space-x-2 text-xs font-mono px-3 py-1.5 rounded-full bg-gray-900/90 border border-gray-800">
              <span
                className={`w-2 h-2 rounded-full ${
                  loading
                    ? "bg-amber-400 animate-pulse"
                    : error
                    ? "bg-rose-500"
                    : "bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.6)]"
                }`}
              />
              <span className="text-gray-300">
                {loading
                  ? "Probing API..."
                  : error
                  ? "API Offline"
                  : `API & DB Online (${health?.environment})`}
              </span>
            </div>

            <Link
              to="/admin/login"
              className="flex items-center space-x-1.5 text-xs font-medium text-gray-300 hover:text-white bg-gray-800/80 hover:bg-gray-700/80 border border-gray-700/60 px-3.5 py-1.5 rounded-md transition-all duration-150"
            >
              <Lock className="w-3.5 h-3.5 text-blue-400" />
              <span>Admin Login</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Main Hero Section */}
      <main className="relative z-10 max-w-5xl mx-auto px-6 py-16 flex-1 flex flex-col justify-center items-center text-center">
        {/* Top Feature Pill */}
        <div className="inline-flex items-center space-x-2 text-xs font-medium text-blue-300 bg-blue-950/50 border border-blue-800/40 px-3.5 py-1.5 rounded-full mb-8 shadow-inner">
          <Sparkles className="w-3.5 h-3.5 text-blue-400" />
          <span>Database-Driven • Zero Redeployments • Immutable Snapshots</span>
        </div>

        {/* Hero Title */}
        <h1 className="text-4xl sm:text-6xl font-bold tracking-tight text-white max-w-3xl leading-[1.15]">
          Welcome to <span className="bg-gradient-to-r from-blue-400 via-indigo-300 to-purple-400 bg-clip-text text-transparent">S. R.'s Portfolio OS</span>
        </h1>

        <p className="mt-5 text-lg sm:text-xl text-gray-400 max-w-2xl font-normal leading-relaxed">
          A high-performance portfolio management platform engineered with decoupled content authoring, PostgreSQL ACID publishing, and instant public snapshot delivery.
        </p>

        {/* Primary Action Buttons */}
        <div className="mt-10 flex flex-col sm:flex-row items-center gap-4 w-full justify-center max-w-md">
          <a
            href="#explore"
            className="w-full sm:w-auto inline-flex items-center justify-center space-x-2 px-6 py-3.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-medium shadow-lg shadow-blue-600/30 transition-all duration-200 hover:scale-[1.02] active:scale-[0.98]"
          >
            <span>Enter Portfolio</span>
            <ArrowRight className="w-4 h-4" />
          </a>

          <Link
            to="/admin/login"
            className="w-full sm:w-auto inline-flex items-center justify-center space-x-2 px-6 py-3.5 rounded-lg bg-gray-900/90 hover:bg-gray-800/90 text-gray-200 border border-gray-800 hover:border-gray-700 font-medium transition-all duration-200"
          >
            <Lock className="w-4 h-4 text-blue-400" />
            <span>Studio Dashboard</span>
          </Link>
        </div>

        {/* Feature Cards Grid */}
        <div className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-5 w-full text-left">
          <div className="p-5 rounded-xl bg-gray-900/40 border border-gray-800/80 backdrop-blur-sm hover:border-gray-700/80 transition-colors">
            <div className="w-10 h-10 rounded-lg bg-blue-500/10 border border-blue-500/20 flex items-center justify-center mb-4">
              <Layers className="w-5 h-5 text-blue-400" />
            </div>
            <h3 className="font-semibold text-white text-base">Modular Section Registry</h3>
            <p className="mt-2 text-sm text-gray-400 leading-relaxed">
              Dynamically toggle, reorder, and switch layout variants for Hero, Projects, Skills, Research, and Career timelines without touching code.
            </p>
          </div>

          <div className="p-5 rounded-xl bg-gray-900/40 border border-gray-800/80 backdrop-blur-sm hover:border-gray-700/80 transition-colors">
            <div className="w-10 h-10 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center mb-4">
              <Database className="w-5 h-5 text-indigo-400" />
            </div>
            <h3 className="font-semibold text-white text-base">Atomic Snapshots & Rollback</h3>
            <p className="mt-2 text-sm text-gray-400 leading-relaxed">
              Edit in private drafts, preview safely, and publish immutable JSONB snapshots backed by ACID database transactions and instant rollback.
            </p>
          </div>

          <div className="p-5 rounded-xl bg-gray-900/40 border border-gray-800/80 backdrop-blur-sm hover:border-gray-700/80 transition-colors">
            <div className="w-10 h-10 rounded-lg bg-purple-500/10 border border-purple-500/20 flex items-center justify-center mb-4">
              <ShieldCheck className="w-5 h-5 text-purple-400" />
            </div>
            <h3 className="font-semibold text-white text-base">Enterprise Security Core</h3>
            <p className="mt-2 text-sm text-gray-400 leading-relaxed">
              Argon2id hashing, secure HttpOnly session cookies, CSRF defense, rate limiting, and strict isolation between draft and live data.
            </p>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="relative z-10 border-t border-gray-900 bg-[#0B0F17]/90 px-6 py-6 text-xs text-gray-500">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          <p>© {new Date().getFullYear()} S. R. Sahed. All rights reserved.</p>
          <div className="flex items-center space-x-6">
            <a
              href="https://github.com/sr-sahed"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-gray-300 transition-colors flex items-center gap-1"
            >
              <span>GitHub</span>
              <ExternalLink className="w-3 h-3" />
            </a>
            <a
              href="https://linkedin.com/in/sr-sahed"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-gray-300 transition-colors flex items-center gap-1"
            >
              <span>LinkedIn</span>
              <ExternalLink className="w-3 h-3" />
            </a>
            <span className="text-gray-600">|</span>
            <span className="font-mono text-gray-400">PostgreSQL 16 • FastAPI 0.115 • React 19</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
