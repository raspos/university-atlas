/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        navy: { DEFAULT: "#1B2A4A", mid: "#33456B", soft: "#E3E7EF" },
        burgundy: { DEFAULT: "#7A2531", soft: "#F2E4E6" },
        gold: { DEFAULT: "#A8854A", light: "#E9DDC4" },
        ivory: { DEFAULT: "#F8F5EE", dark: "#EFEADF", line: "#DDD6C6" },
        ink: { DEFAULT: "#1D1F24", soft: "#4E525B", muted: "#7A7E87" },
      },
      fontFamily: {
        serif: ['"Source Serif 4"', '"Noto Serif KR"', "Georgia", "serif"],
        sans: ['"Pretendard"', '"Noto Sans KR"', "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};
