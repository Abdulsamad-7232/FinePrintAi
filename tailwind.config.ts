import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      fontFamily: { sans: ["var(--font-inter)", "sans-serif"] },
      colors: {
        ink: "#18231f",
        muted: "#69756f",
        canvas: "#f6f7f4",
        accent: "#34765b"
      },
      boxShadow: { card: "0 12px 40px rgba(27, 47, 37, .07)" }
    }
  },
  plugins: []
};
export default config;
