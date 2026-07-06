/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      colors: {
        neon: {
          cyan: "#00f2ff",
          purple: "#a855f7",
          blue: "#3b82f6",
        },
      },
      boxShadow: {
        cyan: "0 0 20px -5px rgba(6,182,212,0.55)",
        violet: "0 0 20px -5px rgba(168,85,247,0.5)",
        rose: "0 0 20px -5px rgba(244,63,94,0.45)",
      },
    },
  },
  plugins: [],
};
