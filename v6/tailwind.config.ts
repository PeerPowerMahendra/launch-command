import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./pages/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./app/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  theme: {
    container: { center: true, padding: "1.5rem", screens: { "2xl": "1200px" } },
    extend: {
      colors: {
        bg: { DEFAULT: "#faf9f6", soft: "#f3f1ec", raised: "#ffffff" },
        line: "#e8e6e1",
        ink: { DEFAULT: "#1f1e1c", muted: "#625f59", faint: "#8a857c" },
        accent: { DEFAULT: "#2563d9", cyan: "#b96b11", hot: "#3b2115" },
      },
      fontFamily: {
        sans: ["var(--font-geist)", "Inter", "system-ui", "sans-serif"],
      },
      backgroundImage: {
        "accent-gradient": "linear-gradient(100deg, #26251f, #3b2115)",
        "grid-pattern":
          "linear-gradient(rgba(31,30,28,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(31,30,28,0.04) 1px, transparent 1px)",
      },
      boxShadow: {
        glow: "0 10px 30px rgba(31,30,28,0.14)",
        "glow-lg": "0 16px 44px rgba(31,30,28,0.18)",
      },
      keyframes: {
        "accordion-down": { from: { height: "0" }, to: { height: "var(--radix-accordion-content-height)" } },
        "accordion-up": { from: { height: "var(--radix-accordion-content-height)" }, to: { height: "0" } },
        marquee: { from: { transform: "translateX(0)" }, to: { transform: "translateX(-50%)" } },
        "gradient-flow": { to: { backgroundPosition: "250% center" } },
        "aurora-drift": { "0%": { transform: "translate(-50%,0) scale(1)" }, "100%": { transform: "translate(-48%,16px) scale(1.06)" } },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
        marquee: "marquee 32s linear infinite",
        "gradient-flow": "gradient-flow 8s linear infinite",
        "aurora-drift": "aurora-drift 22s ease-in-out infinite alternate",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
};
export default config;
