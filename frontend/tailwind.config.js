/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
    "./jobs/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#effaf8',
          100: '#d3f2eb',
          200: '#a7e4d9',
          300: '#71cfc2',
          400: '#3cb4a5',
          500: '#128f84',
          600: '#08776e',
          700: '#08635f',
          800: '#104b50',
          900: '#103840',
        },
        success: {
          500: '#10B981',
        },
        warning: {
          500: '#F59E0B',
        },
        error: {
          500: '#EF4444',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      }
    },
  },
  plugins: [],
}