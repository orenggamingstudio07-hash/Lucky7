/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        obsidian: {
          950: '#0b0a0c',
          900: '#141115',
          800: '#1f191e',
          700: '#2d232a',
        },
        crimson: {
          700: '#8b1523',
          600: '#ab1c2d',
        },
        gold: {
          300: '#ffe082',
          400: '#ffd54f',
          500: '#f5b82e',
        },
      },
    },
  },
  plugins: [],
};
