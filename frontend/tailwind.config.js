/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Plus Jakarta Sans"', '"Noto Sans Kannada"', 'system-ui', 'sans-serif'],
        sans: ['"DM Sans"', '"Noto Sans Kannada"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      colors: {
        canvas: '#070a11',
        'canvas-elevated': '#0d121d',
        accent: { DEFAULT: '#3b82f6', soft: 'rgba(59,130,246,0.14)', dark: '#2563eb' },
        ok: '#34d399',
        warn: '#fbbf24',
        bad: '#fb7185',
      },
      borderRadius: { '2xl': '1rem', '3xl': '1.5rem' },
    },
  },
  plugins: [],
}
