/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        canvas: "#FFFFFF",
        subtle: "#F8FAFC",
        muted: "#F1F5F9",
        line: { DEFAULT: "#E2E8F0", strong: "#CBD5E1" },
        ink: {
          DEFAULT: "#0F172A",
          soft: "#475569",
          muted: "#64748B",
          faint: "#94A3B8",
        },
        accent: {
          DEFAULT: "#2563EB",
          hover: "#1D4ED8",
          soft: "#EFF6FF",
        },
        up: { DEFAULT: "#0F766E", soft: "#ECFDF5" },
        down: { DEFAULT: "#DC2626", soft: "#FEF2F2" },
        warn: { DEFAULT: "#B45309", soft: "#FFFBEB" },
        /* Semantic remapping of legacy palette classes */
        navy: { DEFAULT: "#0F172A", mid: "#334155", soft: "#F1F5F9" },
        burgundy: { DEFAULT: "#DC2626", soft: "#FEF2F2" },
        gold: { DEFAULT: "#B45309", light: "#FEF3C7" },
        ivory: { DEFAULT: "#F8FAFC", dark: "#F1F5F9", line: "#E2E8F0" },
      },
      fontFamily: {
        sans: [
          '"Pretendard Variable"',
          '"Pretendard"',
          "-apple-system",
          "BlinkMacSystemFont",
          '"Apple SD Gothic Neo"',
          "system-ui",
          "sans-serif",
        ],
        serif: [
          '"Pretendard Variable"',
          '"Pretendard"',
          "-apple-system",
          "BlinkMacSystemFont",
          "system-ui",
          "sans-serif",
        ],
      },
    },
  },
  plugins: [],
};
