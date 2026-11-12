/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // Cyberpunk / Neon FinTech palette from dashboard image
        cyan: {
          300: '#67e8f9',
          400: '#22d3ee',
          500: '#00D2FF',
          600: '#0891b2',
        },
        purple: {
          400: '#c084fc',
          500: '#A855F7',
          600: '#9333EA',
          700: '#7e22ce',
        },
        primary: {
          DEFAULT: '#00D2FF',
          hover: '#00b4db',
          50: '#ecfeff',
          100: '#cffafe',
          200: '#a5f3fc',
          300: '#67e8f9',
          400: '#22d3ee',
          500: '#00D2FF',
          600: '#00b4db',
          700: '#0891b2',
          800: '#0e7490',
          900: '#155e75',
        },
        // Re-map emerald to Electric Cyan #00D2FF
        emerald: {
          50: '#ecfeff',
          100: '#cffafe',
          200: '#a5f3fc',
          300: '#67e8f9',
          400: '#00D2FF',
          500: '#00D2FF',
          600: '#00b4db',
          700: '#0891b2',
          800: '#0e7490',
          900: '#155e75',
        },
        // Deep obsidian midnight navy background (#0B0E17) and card surfaces (#121626)
        slate: {
          700: '#2A3454',
          750: '#232C47',
          800: '#1D243B',
          850: '#171D30',
          900: '#121626',
          950: '#0B0E17',
        },
      },
    },
  },
  plugins: [],
};

