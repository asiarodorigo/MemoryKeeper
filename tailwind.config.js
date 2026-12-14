/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        archive: {
          bg: 'var(--bg-primary)',
          surface: 'var(--bg-surface)',
          elevated: 'var(--bg-elevated)',
          card: 'var(--bg-card)',
          border: 'var(--border-glass)',
          indigo: 'var(--accent-ui)',
          indigoSoft: 'var(--accent-ui-soft)',
          amber: 'var(--accent-memory)',
          amberSoft: 'var(--accent-memory-soft)',
          text: 'var(--text-primary)',
          muted: 'var(--text-secondary)',
          subtle: 'var(--text-muted)',
        },
        adaptive: {
          primary: 'var(--accent-primary)',
          primaryFg: 'var(--accent-primary-fg)',
          sidebar: 'var(--bg-sidebar)',
          surface: 'var(--bg-surface)',
          card: 'var(--bg-card)',
          hairline: 'var(--border-hairline)',
          strong: 'var(--border-strong)',
        }
      },
      fontFamily: {
        sans: ['var(--font-sans)'],
        serif: ['var(--font-serif)'],
      },
      boxShadow: {
        'glass': '0 16px 40px -12px rgba(0, 0, 0, 0.7), inset 0 1px 0 0 rgba(255, 255, 255, 0.08)',
        'poster': '0 20px 38px -15px rgba(0, 0, 0, 0.85), 0 0 0 1px rgba(255, 255, 255, 0.1)',
        'amber-glow': '0 0 32px -6px rgba(212, 163, 89, 0.28)',
        'indigo-glow': '0 0 32px -6px rgba(124, 106, 242, 0.32)',
      }
    },
  },
  plugins: [],
}
