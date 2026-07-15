/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        healthcare: {
          50: '#f0fdfa', // Light cyan background
          100: '#ccfbf1',
          500: '#0ea5e9', // Blue/cyan primary
          600: '#0284c7',
          700: '#0369a1',
          800: '#075985',
        }
      }
    },
  },
  plugins: [],
}
