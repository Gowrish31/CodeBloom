/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#10251d', // text
        soft: '#4d6259', // secondary text
        line: '#d3dfd8', // borders
        mist: '#eff5f1', // quiet surfaces
        // Brand greens
        leaf: { DEFAULT: '#0d3b2e', deep: '#082a20', light: '#1b5543' },
        stem: { DEFAULT: '#0b6b4f', dark: '#085a42', pale: '#d8ece2' },
        // Reserved for the bloom and for progress
        petal: { DEFAULT: '#ff7d9f', deep: '#c4275a', pale: '#ffe6ed' },
        pollen: '#ffcb52'
      },
      fontFamily: {
        display: ['"Funnel Display Variable"', 'system-ui', 'sans-serif'],
        sans: ['"Funnel Sans Variable"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono Variable"', 'ui-monospace', 'monospace']
      },
      maxWidth: { page: '76rem', prose: '42rem' }
    }
  },
  plugins: []
}
