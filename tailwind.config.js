/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      colors: {
        white: "#e5e0ed",
        cyan: { 50:"#eee8f8",100:"#e3d9f4",200:"#d0c0ed",300:"#c0ace6",400:"#ab94d7",500:"#917bbd",600:"#78649f",700:"#635280",800:"#493c60",900:"#342b46",950:"#211b2d" },
        neon: {
          cyan: "#ae99de",
          purple: "#ae99de",
          blue: "#8e83bc",
        },
      },
      boxShadow: {
        cyan: "0 2px 8px rgba(0,0,0,0.14)",
        violet: "0 2px 8px rgba(0,0,0,0.14)",
        rose: "0 2px 8px rgba(0,0,0,0.14)",
      },
    },
  },
  plugins: [],
};
