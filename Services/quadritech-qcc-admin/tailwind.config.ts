import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        "qcc-blue": {
          50: "#f0f5fb",
          100: "#e1ebf7",
          200: "#c3d7f0",
          300: "#a5c3e8",
          400: "#87afe0",
          500: "#4682d8",
          600: "#3366cc",
          700: "#1f4a99",
          800: "#163d7a",
          900: "#0d2d5a",
        },
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
        mono: ["Fira Code", "monospace"],
      },
    },
  },
  plugins: [],
};

export default config;
