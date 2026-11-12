/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // Crimson + Rose Theme
        primary: {
          DEFAULT: '#F05270',
          hover: '#d93c5c',
          light: '#FB9AA9',
          50: '#fff1f3',
          100: '#ffe4e7',
          200: '#fecdd4',
          300: '#FB9AA9',
          400: '#FB9AA9',
          500: '#F05270',
          600: '#d93c5c',
          700: '#b62744',
          800: '#97223b',
          900: '#7e2035',
        },
        crimson: {
          DEFAULT: '#F05270',
          hover: '#d93c5c',
          500: '#F05270',
          600: '#d93c5c',
        },
        rose: {
          DEFAULT: '#FB9AA9',
          300: '#fcaec0',
          400: '#FB9AA9',
          500: '#F05270',
          600: '#d93c5c',
        },
        // Re-map emerald so all existing green elements transition to Crimson + Rose
        emerald: {
          50: '#fff1f3',
          100: '#ffe4e7',
          200: '#fecdd4',
          300: '#FB9AA9',
          400: '#FB9AA9',
          500: '#F05270',
          600: '#d93c5c',
          700: '#b62744',
          800: '#97223b',
          900: '#7e2035',
        },
        // Deep purple-black background #100B12 and harmonious dark slate palette
        slate: {
          700: '#422f4b',
          750: '#35253d',
          800: '#2d2033',
          850: '#221827',
          900: '#18111c',
          950: '#100B12',
        },
      },
    },
  },
  plugins: [],
};

