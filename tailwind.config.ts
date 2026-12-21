import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#fdf8f3",
          100: "#f9ecdd",
          200: "#f2d5b8",
          300: "#e8b689",
          400: "#dd9159",
          500: "#d4753b",
          600: "#c25e2f",
          700: "#a14929",
          800: "#813c27",
          900: "#693324",
        },
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;
