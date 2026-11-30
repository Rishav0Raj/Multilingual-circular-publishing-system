module.exports = {
  content: ["./app/**/*.{js,jsx}", "./components/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        navy: { DEFAULT: "#16275a", 700: "#1f3470", 100: "#e4e9f5", 50: "#f1f4fb" },
        saffron: "#f59a2e",
        india: "#138808",
      },
      fontFamily: {
        sans: ['"Noto Sans"', '"Noto Sans Devanagari"', '"Noto Sans Gurmukhi"', '"Noto Sans Bengali"', '"Noto Sans Tamil"', '"Noto Sans Telugu"', '"Noto Sans Gujarati"', '"Noto Sans Kannada"', '"Noto Sans Malayalam"', '"Noto Sans Oriya"', '"Noto Nastaliq Urdu"', "system-ui", "sans-serif"],
      },
    },
  },
};
