import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        ink: "#111827",
        surface: "#f6f8fb",
        azure: "#2563eb",
        success: "#0f9f6e",
        warning: "#d97706",
        danger: "#dc2626",
      },
      boxShadow: {
        panel: "0 1px 2px rgba(15, 23, 42, 0.07)",
        floating: "0 18px 44px rgba(15, 23, 42, 0.12)",
      },
      borderRadius: {
        panel: "8px",
      },
    },
  },
  plugins: [],
};

export default config;
