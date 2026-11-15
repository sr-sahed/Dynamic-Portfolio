import { useEffect, useState } from "react";
import {
  Palette,
  CheckCircle2,
  Sparkles,
  Loader2,
} from "lucide-react";

interface ThemeTokens {
  mode: string;
  bg_primary: string;
  bg_secondary?: string;
  card_bg: string;
  text_primary: string;
  text_secondary?: string;
  accent: string;
  accent_hover?: string;
  border: string;
  font_sans: string;
  font_mono?: string;
  radius: string;
  badge?: string;
}

interface Theme {
  id: string;
  name: string;
  is_active: boolean;
  tokens: ThemeTokens;
}

export function ThemesTab({ onSaved }: { onSaved?: () => void }) {
  const [themes, setThemes] = useState<Theme[]>([]);
  const [loading, setLoading] = useState(true);
  const [activatingId, setActivatingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const fetchThemes = async () => {
    try {
      const res = await fetch("/api/v1/admin/themes", { credentials: "include" });
      if (!res.ok) throw new Error("Failed to load themes");
      const data = await res.json();
      setThemes(data);
      setLoading(false);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Error fetching themes");
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchThemes();
  }, []);

  const handleActivate = async (theme: Theme) => {
    if (theme.is_active) return;
    setActivatingId(theme.id);
    setError(null);
    try {
      const res = await fetch(`/api/v1/admin/themes/${theme.id}/activate`, {
        method: "POST",
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to activate theme");
      await fetchThemes();
      setStatusMessage(`Theme "${theme.name}" activated for draft version`);
      setTimeout(() => setStatusMessage(null), 3000);
      if (onSaved) onSaved();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Error activating theme");
    } finally {
      setActivatingId(null);
    }
  };

  const activeTheme = themes.find((t) => t.is_active) || themes[0];

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-gray-400">
        <Loader2 className="w-6 h-6 animate-spin text-blue-500 mr-2" />
        <span>Loading design themes & design tokens...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-gray-800">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <Palette className="w-5 h-5 text-indigo-400" />
            Theme Presets & Design System Tokens
          </h2>
          <p className="text-xs text-gray-400 mt-1">
            Dynamic theme engine with curated color tokens, typography, and live component previews.
          </p>
        </div>
        {statusMessage && (
          <div className="inline-flex items-center space-x-2 px-3 py-1.5 rounded-lg bg-emerald-950/60 border border-emerald-800 text-emerald-300 text-xs font-medium">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>{statusMessage}</span>
          </div>
        )}
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-rose-950/40 border border-rose-800 text-rose-300 text-xs">
          {error}
        </div>
      )}

      {/* Live Active Theme Preview Card */}
      {activeTheme && (
        <div className="p-6 rounded-2xl border border-gray-800/80 bg-gray-900/30 backdrop-blur-md">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-2">
              <Sparkles className="w-4 h-4 text-amber-400" />
              <h3 className="text-sm font-bold text-white">Active Theme Preview: {activeTheme.name}</h3>
            </div>
            <div className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-full bg-emerald-950/60 border border-emerald-800/60 text-emerald-300 text-xs font-mono">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              <span>Active</span>
            </div>
          </div>

          {/* Render miniature sandbox with tokens */}
          <div
            className="p-6 rounded-xl border transition-all"
            style={{
              backgroundColor: activeTheme.tokens.bg_primary,
              borderColor: activeTheme.tokens.border,
              fontFamily: activeTheme.tokens.font_sans,
            }}
          >
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <span
                  className="inline-block text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded-md mb-2"
                  style={{
                    backgroundColor: `${activeTheme.tokens.accent}20`,
                    color: activeTheme.tokens.accent,
                    border: `1px solid ${activeTheme.tokens.accent}40`,
                  }}
                >
                  SYSTEM CORE // v2.0
                </span>
                <h4
                  className="text-lg font-bold"
                  style={{ color: activeTheme.tokens.text_primary }}
                >
                  S. R. Sahed — Systems Architect
                </h4>
                <p
                  className="text-xs mt-1 max-w-lg"
                  style={{ color: activeTheme.tokens.text_secondary || "#94A3B8" }}
                >
                  Scalable Distributed Systems • Cloud Native • Headless Portfolio OS
                </p>
              </div>

              <div className="flex items-center space-x-2">
                <button
                  type="button"
                  className="px-3.5 py-1.5 text-xs font-semibold rounded-lg shadow-sm transition-all"
                  style={{
                    backgroundColor: activeTheme.tokens.accent,
                    color: "#ffffff",
                    borderRadius: activeTheme.tokens.radius,
                  }}
                >
                  Explore Work
                </button>
                <div
                  className="p-2 border rounded-lg text-xs"
                  style={{
                    backgroundColor: activeTheme.tokens.card_bg,
                    borderColor: activeTheme.tokens.border,
                    color: activeTheme.tokens.text_primary,
                    borderRadius: activeTheme.tokens.radius,
                  }}
                >
                  Terminal
                </div>
              </div>
            </div>

            {/* Token Chips */}
            <div className="mt-5 pt-4 border-t flex flex-wrap gap-2 text-[11px] font-mono" style={{ borderColor: activeTheme.tokens.border }}>
              <span className="text-gray-400">Tokens:</span>
              <span className="px-2 py-0.5 rounded bg-black/40 text-gray-300">bg: {activeTheme.tokens.bg_primary}</span>
              <span className="px-2 py-0.5 rounded bg-black/40 text-gray-300">card: {activeTheme.tokens.card_bg}</span>
              <span className="px-2 py-0.5 rounded bg-black/40" style={{ color: activeTheme.tokens.accent }}>accent: {activeTheme.tokens.accent}</span>
              <span className="px-2 py-0.5 rounded bg-black/40 text-gray-300">font: {activeTheme.tokens.font_sans}</span>
              <span className="px-2 py-0.5 rounded bg-black/40 text-gray-300">radius: {activeTheme.tokens.radius}</span>
            </div>
          </div>
        </div>
      )}

      {/* Available Presets Grid */}
      <div>
        <h3 className="text-sm font-semibold text-white mb-3">Curated Design Presets</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {themes.map((theme) => {
            const isSelected = theme.is_active;
            const isActivating = activatingId === theme.id;

            return (
              <div
                key={theme.id}
                className={`p-5 rounded-2xl border transition-all flex flex-col justify-between ${
                  isSelected
                    ? "bg-blue-950/20 border-blue-500/50 shadow-lg shadow-blue-500/10"
                    : "bg-gray-900/40 border-gray-800 hover:border-gray-700"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center space-x-2">
                      <div
                        className="w-4 h-4 rounded-full border"
                        style={{
                          backgroundColor: theme.tokens.accent,
                          borderColor: theme.tokens.border,
                        }}
                      />
                      <h4 className="text-sm font-bold text-white">{theme.name}</h4>
                    </div>
                    {isSelected && (
                      <span className="inline-flex items-center space-x-1 text-[11px] font-semibold text-blue-400 bg-blue-950/80 border border-blue-800/80 px-2 py-0.5 rounded-full">
                        <CheckCircle2 className="w-3 h-3 text-blue-400" />
                        <span>Active Preset</span>
                      </span>
                    )}
                  </div>

                  {/* Swatches */}
                  <div className="flex items-center space-x-2 my-3">
                    <div
                      className="flex-1 h-7 rounded border flex items-center justify-center text-[10px] font-mono text-gray-300"
                      style={{
                        backgroundColor: theme.tokens.bg_primary,
                        borderColor: theme.tokens.border,
                      }}
                      title="Background"
                    >
                      BG
                    </div>
                    <div
                      className="flex-1 h-7 rounded border flex items-center justify-center text-[10px] font-mono text-gray-300"
                      style={{
                        backgroundColor: theme.tokens.card_bg,
                        borderColor: theme.tokens.border,
                      }}
                      title="Card Surface"
                    >
                      CARD
                    </div>
                    <div
                      className="flex-1 h-7 rounded border flex items-center justify-center text-[10px] font-mono font-bold text-white"
                      style={{
                        backgroundColor: theme.tokens.accent,
                        borderColor: theme.tokens.border,
                      }}
                      title="Accent Color"
                    >
                      ACCENT
                    </div>
                    <div
                      className="flex-1 h-7 rounded border flex items-center justify-center text-[10px] font-mono text-gray-300"
                      style={{
                        backgroundColor: theme.tokens.border,
                        borderColor: theme.tokens.border,
                      }}
                      title="Border"
                    >
                      BORDER
                    </div>
                  </div>

                  <div className="text-[11px] font-mono text-gray-400 space-y-0.5 mt-2">
                    <div>Font: {theme.tokens.font_sans}</div>
                    <div>Radius: {theme.tokens.radius}</div>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-gray-800/80 flex items-center justify-end">
                  <button
                    onClick={() => handleActivate(theme)}
                    disabled={isSelected || isActivating}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                      isSelected
                        ? "bg-gray-800/60 text-gray-500 cursor-default"
                        : "bg-blue-600 hover:bg-blue-500 text-white shadow-md shadow-blue-600/20"
                    }`}
                  >
                    {isActivating ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : isSelected ? (
                      "Active on Draft"
                    ) : (
                      "Activate Theme"
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
