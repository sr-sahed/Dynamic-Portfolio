export interface ThemeTokens {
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

export interface ThemePreset {
  name: string;
  tokens: ThemeTokens;
}

export const THEME_PRESETS: ThemePreset[] = [
  {
    name: "Cyber Dark",
    tokens: {
      mode: "dark",
      bg_primary: "#0B0F17",
      bg_secondary: "#111827",
      card_bg: "#131D31",
      text_primary: "#F9FAFB",
      text_secondary: "#94A3B8",
      accent: "#3B82F6",
      accent_hover: "#2563EB",
      border: "#1E293B",
      font_sans: "Inter, sans-serif",
      font_mono: "JetBrains Mono, monospace",
      radius: "0.75rem",
      badge: "bg-blue-950/60 text-blue-300 border-blue-800/60",
    },
  },
  {
    name: "Synthwave Sunset",
    tokens: {
      mode: "dark",
      bg_primary: "#12072B",
      bg_secondary: "#1E0B38",
      card_bg: "#2A114E",
      text_primary: "#FDF2F8",
      text_secondary: "#F472B6",
      accent: "#EC4899",
      accent_hover: "#F43F5E",
      border: "#4A1856",
      font_sans: "Inter, sans-serif",
      font_mono: "JetBrains Mono, monospace",
      radius: "0.75rem",
      badge: "bg-pink-950/60 text-pink-300 border-pink-800/60",
    },
  },
  {
    name: "Pure Noir (B&W)",
    tokens: {
      mode: "dark",
      bg_primary: "#000000",
      bg_secondary: "#0A0A0A",
      card_bg: "#121212",
      text_primary: "#FFFFFF",
      text_secondary: "#A3A3A3",
      accent: "#FFFFFF",
      accent_hover: "#E5E5E5",
      border: "#262626",
      font_sans: "Inter, sans-serif",
      font_mono: "JetBrains Mono, monospace",
      radius: "0.5rem",
      badge: "bg-zinc-900 text-white border-zinc-700",
    },
  },
  {
    name: "Emerald Terminal",
    tokens: {
      mode: "dark",
      bg_primary: "#041510",
      bg_secondary: "#082019",
      card_bg: "#0D2C23",
      text_primary: "#ECFDF5",
      text_secondary: "#6EE7B7",
      accent: "#10B981",
      accent_hover: "#059669",
      border: "#134E39",
      font_sans: "JetBrains Mono, monospace",
      font_mono: "JetBrains Mono, monospace",
      radius: "0.375rem",
      badge: "bg-emerald-950/60 text-emerald-300 border-emerald-800/60",
    },
  },
  {
    name: "Violet Twilight",
    tokens: {
      mode: "dark",
      bg_primary: "#0D0A1A",
      bg_secondary: "#17122C",
      card_bg: "#201A3D",
      text_primary: "#FAF5FF",
      text_secondary: "#C084FC",
      accent: "#8B5CF6",
      accent_hover: "#7C3AED",
      border: "#3B2D71",
      font_sans: "Inter, sans-serif",
      font_mono: "JetBrains Mono, monospace",
      radius: "1rem",
      badge: "bg-purple-950/60 text-purple-300 border-purple-800/60",
    },
  },
];
