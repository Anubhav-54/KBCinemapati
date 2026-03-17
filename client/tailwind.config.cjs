/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      fontFamily: {
        poppins: ["Poppins", "ui-sans-serif", "system-ui", "sans-serif"]
      },
      colors: {
        ink: {
          950: "#07060a"
        },
        slateInk: "#0B0F1A",
        accoladeGray: "#E5E7EB",
        accoladePurple: "#A78BFA",
        gold: {
          400: "#f7d774",
          500: "#f0c54a"
        },
        accent: {
          red: "#e50914"
        }
      },
      boxShadow: {
        glow: "0 0 0 1px rgba(255,255,255,.10), 0 18px 60px rgba(0,0,0,.55)",
        gold: "0 0 0 1px rgba(247,215,116,.25), 0 18px 60px rgba(0,0,0,.55)"
      },
      backgroundImage: {
        cinematic:
          "radial-gradient(1100px 700px at 30% 20%, rgba(229,9,20,.10), transparent 60%), radial-gradient(900px 650px at 75% 30%, rgba(247,215,116,.10), transparent 60%), radial-gradient(900px 700px at 50% 90%, rgba(255,255,255,.06), transparent 65%), linear-gradient(180deg, #05040a, #000000)"
      },
      keyframes: {
        fadeInUp: {
          "0%": { opacity: 0, transform: "translateY(10px)" },
          "100%": { opacity: 1, transform: "translateY(0px)" }
        },
        pulseSoft: {
          "0%,100%": { opacity: 0.55 },
          "50%": { opacity: 1 }
        }
      },
      animation: {
        fadeInUp: "fadeInUp 400ms ease-out both",
        pulseSoft: "pulseSoft 1.8s ease-in-out infinite"
      }
    }
  },
  plugins: []
};

