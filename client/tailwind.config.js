/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        apple: {
          bg: 'var(--apple-bg)',
          card: 'var(--apple-card)',
          elevated: 'var(--apple-surface)',
          pill: 'var(--apple-pill)',
          border: 'var(--apple-border)',
          blue: '#0A66FF',
          pink: '#EE3170',
          green: '#22C55E',
        },
      },
      fontFamily: {
        sans: [
          '-apple-system',
          'BlinkMacSystemFont',
          'SF Pro Display',
          'Inter',
          'system-ui',
          'sans-serif',
        ],
      },
    },
  },
  plugins: [],
};
