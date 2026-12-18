/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        malva: {
          DEFAULT: '#4D1D20',
          dark: '#361214',
          soft: '#F3E6E3',
        },
        cream: {
          DEFAULT: '#F6EFE2',
          deep: '#ECE0CE',
        },
        cacao: '#7A4B3A',
      },
      fontFamily: {
        display: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
