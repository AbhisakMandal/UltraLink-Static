import type { Config } from "tailwindcss";

export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // Legacy utility keys remapped seamlessly to layered ivory / charcoal + muted lavender tokens
        navy: {
          950: "rgb(var(--ul-canvas) / <alpha-value>)",
          900: "rgb(var(--ul-chrome) / <alpha-value>)",
          850: "rgb(var(--ul-card) / <alpha-value>)",
          800: "rgb(var(--ul-elevated) / <alpha-value>)",
          700: "rgb(var(--ul-border) / <alpha-value>)",
          600: "rgb(var(--ul-border-strong) / <alpha-value>)",
        },
        signal: {
          blue: "rgb(var(--ul-accent) / <alpha-value>)",
          cyan: "rgb(var(--ul-accent) / <alpha-value>)",
          bright: "rgb(var(--ul-accent-strong) / <alpha-value>)",
        },
        ul: {
          canvas: "rgb(var(--ul-canvas) / <alpha-value>)",
          chrome: "rgb(var(--ul-chrome) / <alpha-value>)",
          surface: "rgb(var(--ul-card) / <alpha-value>)",
          well: "rgb(var(--ul-well) / <alpha-value>)",
          wash: "rgb(var(--ul-elevated) / <alpha-value>)",
          pill: "rgb(var(--ul-pill) / <alpha-value>)",
          border: "rgb(var(--ul-border) / <alpha-value>)",
          "border-strong": "rgb(var(--ul-border-strong) / <alpha-value>)",
          accent: "rgb(var(--ul-accent) / <alpha-value>)",
          "accent-strong": "rgb(var(--ul-accent-strong) / <alpha-value>)",
          cta: "rgb(var(--ul-cta-bg) / <alpha-value>)",
          "cta-ink": "rgb(var(--ul-cta-fg) / <alpha-value>)",
        },
      },
      fontFamily: {
        sans: [
          "Inter",
          "-apple-system",
          "BlinkMacSystemFont",
          "Segoe UI",
          "system-ui",
          "sans-serif",
        ],
        mono: [
          "JetBrains Mono",
          "Cascadia Code",
          "ui-monospace",
          "SFMono-Regular",
          "monospace",
        ],
      },
      boxShadow: {
        soft: "var(--ul-shadow)",
      },
    },
  },
  plugins: [],
} satisfies Config;
