/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        paper: '#F5F2EA',
        surface: '#FBF9F4',
        subtle: '#EDE9DE',
        ink: '#16150F',
        muted: '#6B675C',
        line: '#D9D4C7',
        'line-strong': '#C4BEB0',
        signal: {
          DEFAULT: '#E8471C',
          fill: '#CF3C14',
          hover: '#B3310E',
          text: '#B3310E',
          soft: '#FAE9E3',
        },
        good: {
          DEFAULT: '#3E6B4A',
          bg: '#E8F0EA',
          border: '#C6DACB',
        },
        watch: {
          DEFAULT: '#B7791F',
          text: '#7D510D',
          bg: '#F6EEDD',
          border: '#E5D3AE',
        },
      },
      fontFamily: {
        display: ['"Instrument Serif"', 'Georgia', 'serif'],
        sans: ['"Geist"', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        mono: ['"Geist Mono"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      borderRadius: {
        sm: '4px',
        md: '6px',
        lg: '8px',
      },
      transitionTimingFunction: {
        expo: 'cubic-bezier(0.16, 1, 0.3, 1)',
      },
    },
  },
  plugins: [],
}
