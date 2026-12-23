import type { Config } from "tailwindcss";

// A pale ground, graphite and ink, all flat. The photos are the only real color.
const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ground: "#E3E4E2",
        paper: "#EFF0EE",
        ink: "#141516",
        stone: "#585B5E",
        rule: "#C5C7C8",
        graphite: "#17181A",
        "graphite-rule": "#34363A",
        rice: "#ECEDEB",
        silver: "#A7ABAF",
        "chrome-light": "#C9CDD1",
        alu: "#D4D7DA",
        steel: "#4A4D50",
      },
      fontFamily: {
        display: ["var(--font-display)", "'Hiragino Mincho ProN'", "Georgia", "serif"],
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "monospace"],
      },
      maxWidth: { page: "84rem" },
    },
  },
  plugins: [],
};

export default config;
