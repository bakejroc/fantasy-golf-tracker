/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        fairway: {
          50: '#eefaf2',
          100: '#d7f2df',
          500: '#238452',
          700: '#17603d',
          900: '#123823',
        },
        pin: '#f8c24a',
        ink: '#17211b',
      },
      boxShadow: {
        soft: '0 18px 40px rgba(23, 33, 27, 0.12)',
        glow: '0 22px 70px rgba(37, 99, 235, 0.20)',
      },
    },
  },
  plugins: [],
};
