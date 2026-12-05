/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        accent: {
          orange: '#ea580c',
          pink: '#db2777',
          rose: '#e11d48'
        }
      },
      boxShadow: {
        soft: '0 12px 36px rgba(15, 23, 42, 0.06)'
      }
    }
  },
  plugins: []
}