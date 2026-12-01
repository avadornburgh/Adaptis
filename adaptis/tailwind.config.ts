import type { Config } from "tailwindcss";

// Adaptis brand palette (see build prompt "Brand and design")
const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: "#FAFAF7",
        brand: { DEFAULT: "#67B860", dark: "#24632C", pale: "#DCECD8", muted: "#799F7D" },
        rule: "#C9D6C9",
        ink: { DEFAULT: "#2E3A2F", sub: "#5d6b5f" },
        // Mastery colors. Always paired with an icon + label in the UI.
        mastered: "#24632C",
        emerging: { DEFAULT: "#D9A441", bg: "#FBEFD3", ink: "#7A5410" },
        notyet: { DEFAULT: "#C0604D", bg: "#F6DDD7", ink: "#8A3424" },
      },
      fontFamily: { sans: ['"Segoe UI"', "Inter", "system-ui", "sans-serif"] },
    },
  },
  plugins: [],
};
export default config;
