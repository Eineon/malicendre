import typography from "@tailwindcss/typography";

/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      maxWidth: {
        prose: "65ch",
      },
      transitionDuration: {
        160: "160ms",
        220: "220ms",
        280: "280ms",
      },
    },
  },
  plugins: [typography],
};
