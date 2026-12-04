/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        navy: { DEFAULT: "#202B42", mid: "#384A70", soft: "#E9EEF8" },
        burgundy: { DEFAULT: "#A13A4C", soft: "#FBECEF" },
        gold: { DEFAULT: "#4267B2", light: "#E6EDF9" },
        ivory: { DEFAULT: "#F7F8FA", dark: "#EFF1F5", line: "#E0E4EB" },
        ink: { DEFAULT: "#171B25", soft: "#475467", muted: "#667085" },
      },
      fontFamily: {
        serif: ['"Source Serif 4"', '"Noto Serif KR"', "Georgia", "serif"],
        sans: ['"Pretendard"', '"Noto Sans KR"', "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};
