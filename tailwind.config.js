/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: '#E23744',
          hover: '#D12434',
          soft: '#FEF2F2',
        },
        fp: {
          surface: 'rgb(var(--fp-surface) / <alpha-value>)',
          lowest: 'rgb(var(--fp-lowest) / <alpha-value>)',
          card: 'rgb(var(--fp-card) / <alpha-value>)',
          high: 'rgb(var(--fp-high) / <alpha-value>)',
          outline: 'rgb(var(--fp-outline) / <alpha-value>)',
          hairline: 'rgb(var(--fp-hairline) / <alpha-value>)',
          text: 'rgb(var(--fp-text) / <alpha-value>)',
          muted: 'rgb(var(--fp-muted) / <alpha-value>)',
          crimson: '#E23744',
          'crimson-tint': 'rgb(var(--fp-crimson-tint) / <alpha-value>)',
          'on-crimson-tint': 'rgb(var(--fp-on-crimson-tint) / <alpha-value>)',
          emerald: '#10B981',
          'emerald-tint': 'rgb(var(--fp-emerald-tint) / <alpha-value>)',
          'on-emerald': 'rgb(var(--fp-on-emerald) / <alpha-value>)',
          amber: '#F59E0B',
          'amber-tint': 'rgb(var(--fp-amber-tint) / <alpha-value>)',
          'on-amber': 'rgb(var(--fp-on-amber) / <alpha-value>)',
        },
      },
      fontFamily: {
        sans: [
          '"Plus Jakarta Sans"',
          'ui-sans-serif',
          'system-ui',
          '-apple-system',
          'sans-serif',
        ],
        display: [
          '"Playfair Display"',
          'Georgia',
          'Cambria',
          'serif',
        ],
        accent: [
          '"Cormorant Garamond"',
          'Georgia',
          'serif',
        ],
      },
    },
  },
  plugins: [],
};
