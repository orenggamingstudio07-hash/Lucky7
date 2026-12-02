/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        crimson: {
          950: '#240508',
          900: '#3D080E',
          800: '#5C0E16',
          700: '#7E141F',
        },
        gold: {
          300: '#FFE082',
          400: '#FFD54F',
          500: '#F5B82E',
          600: '#D99414',
        },
      },
      boxShadow: {
        gold: '0 10px 30px -5px rgba(245, 184, 46, 0.35)',
        emeraldGlow: '0 0 25px rgba(16, 185, 129, 0.65)',
      },
    },
  },
  plugins: [],
};
