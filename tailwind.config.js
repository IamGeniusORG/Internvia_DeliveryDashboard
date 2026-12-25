/** @type {import('tailwindcss').Config} */
export default {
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
          surface: '#0B0D12',
          lowest: '#07080C',
          card: '#13161F',
          high: '#1B1F2B',
          outline: '#374151',
          hairline: '#242936',
          text: '#F4F5F7',
          muted: '#9CA3AF',
          crimson: '#E23744',
          'crimson-tint': '#231217',
          'on-crimson-tint': '#FFDAD8',
          emerald: '#10B981',
          'emerald-tint': '#0B2920',
          'on-emerald': '#6FFBBE',
          amber: '#F59E0B',
          'amber-tint': '#2B1E08',
          'on-amber': '#FFDDB8',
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
