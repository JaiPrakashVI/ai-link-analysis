/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        canvas: '#F9F9F8',
        surface: '#FFFFFF',
        subtle: '#F2F2EF',
        rail: '#E4E4DF',
        'rail-strong': '#CFCFC8',
        orange: {
          50: '#FFF4ED',
          100: '#FFE6D5',
          200: '#FCC9AA',
          300: '#FA9E6D',
          400: '#F86D2E',
          500: '#FF4F00',
          600: '#E04600',
          700: '#BA3800',
          800: '#942E05',
          900: '#782809',
        },
        ink: {
          900: '#111111',
          800: '#242422',
          700: '#3B3B38',
          600: '#5C5C58',
          500: '#757570',
          400: '#8A8A84',
          300: '#CFCFC8',
          200: '#E4E4DF',
          100: '#F2F2EF',
          50: '#F9F9F8',
        },
        jade: {
          700: '#0D7A48',
          100: '#E8F5EE',
          200: '#C5E6D3',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', '"Inter"', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      boxShadow: {
        'subtle': '0 1px 2px rgba(17, 17, 17, 0.04), inset 0 1px 0 rgba(255, 255, 255, 0.9)',
        'ios': '0 1px 3px rgba(17, 17, 17, 0.05), inset 0 1px 0 rgba(255, 255, 255, 0.9)',
        'ios-hover': '0 4px 12px rgba(17, 17, 17, 0.06), inset 0 1px 0 rgba(255, 255, 255, 0.9)',
      },
      transitionTimingFunction: {
        'expo': 'cubic-bezier(0.16, 1, 0.3, 1)',
      },
    },
  },
  plugins: [],
}
