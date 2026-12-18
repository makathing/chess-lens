/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        canvas: "#f6f5f1",
        paper: "#fbfaf7",
        card: "#ffffff",
        ink: "#11263c",
        "ink-2": "#4a5868",
        "ink-3": "#606b78",
        line: "#e1e4e8",
        accent: "#2563eb",
        "accent-soft": "#eff6ff",
        loss: "#ea580c",
        "loss-ink": "#9a3412",
        "loss-soft": "#fff7ed",
        "sq-light": "#eef1f4",
        "sq-dark": "#b9c6d4",
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "-apple-system", "Segoe UI", "sans-serif"],
        mono: ["JetBrains Mono", "ui-monospace", "SFMono-Regular", "Consolas", "monospace"],
      },
      boxShadow: {
        block: "0 8px 0 #11263c",
        "block-sm": "0 5px 0 #11263c",
      },
      letterSpacing: { display: "-0.045em" },
    },
  },
  plugins: [],
};
