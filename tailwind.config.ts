import type { Config } from "tailwindcss";
export default {
  content: ["./src/**/*.{ts,tsx}"],
  theme: { extend: { colors: { void: "#07050f", panel: "#120c24", violet: { glow: "#a855f7" }, ice: "#60a5fa" },
    fontFamily: { display: ["Space Grotesk", "system-ui", "sans-serif"], sans: ["Inter", "system-ui", "sans-serif"] } } },
  plugins: [],
} satisfies Config;
