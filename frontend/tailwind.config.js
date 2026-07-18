/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        // "Pipeline" palette: cool neutral surface, deep pine as the primary
        // signal color (growth / conversion), burnt amber as the warm counter-accent
        // for priority & attention states. Deliberately not indigo/violet.
        surface: {
          DEFAULT: "#F6F7F5",
          raised: "#FFFFFF",
          dark: "#12161B",
          "dark-raised": "#1A2027",
        },
        ink: {
          DEFAULT: "#161B1E",
          soft: "#4A5459",
          faint: "#8A9298",
        },
        pine: {
          50: "#EEF5F1",
          100: "#D6E7DD",
          300: "#8FBBA3",
          500: "#2F6F5E",
          600: "#25594B",
          700: "#1C4438",
        },
        amber: {
          50: "#FBF0E6",
          100: "#F3D9BE",
          300: "#DE9A5E",
          500: "#C2571B",
          600: "#9E4515",
        },
        danger: {
          500: "#B3261E",
        },
      },
      fontFamily: {
        display: ["Sora", "system-ui", "sans-serif"],
        body: ["Inter", "system-ui", "sans-serif"],
        mono: ["JetBrains Mono", "ui-monospace", "monospace"],
      },
      borderRadius: {
        card: "10px",
      },
      boxShadow: {
        card: "0 1px 2px rgba(22,27,30,0.06), 0 1px 1px rgba(22,27,30,0.04)",
      },
    },
  },
  plugins: [],
};
