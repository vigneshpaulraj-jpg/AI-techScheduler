/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#3B82F6',
          dark: '#1D4ED8',
        },
        leave: '#FB923C',
        success: '#22C55E',
        surface: '#FFFFFF',
        'app-bg': '#F8FAFC',
        'row-alt': '#F1F5F9',
        border: '#E2E8F0',
        'text-primary': '#0F172A',
        'text-muted': '#64748B',
        'today-line': '#3B82F6',
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
