/** @type {import('tailwindcss').Config} */
const withAlpha = (v) => `rgb(var(${v}) / <alpha-value>)`

export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: withAlpha('--c-bg'),
        surface: withAlpha('--c-surface'),
        'surface-2': withAlpha('--c-surface-2'),
        ink: withAlpha('--c-ink'),
        muted: withAlpha('--c-muted'),
        line: withAlpha('--c-border'),
        brand: {
          DEFAULT: withAlpha('--c-brand'),
          strong: withAlpha('--c-brand-strong'),
          soft: withAlpha('--c-brand-soft'),
        },
        'on-brand': withAlpha('--c-on-brand'),
        terracotta: withAlpha('--c-terracotta'),
        olive: withAlpha('--c-olive'),
        honey: withAlpha('--c-honey'),
        danger: withAlpha('--c-danger'),
        'on-danger': withAlpha('--c-on-danger'),
      },
      fontFamily: {
        sans: ['"Hanken Grotesk Variable"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        display: ['"Fraunces Variable"', 'ui-serif', 'Georgia', 'serif'],
      },
      borderRadius: {
        '4xl': '2rem',
      },
      boxShadow: {
        soft: '0 1px 2px rgb(31 42 34 / 0.04), 0 10px 30px -14px rgb(31 42 34 / 0.16)',
        lift: '0 2px 6px rgb(31 42 34 / 0.06), 0 18px 40px -18px rgb(31 42 34 / 0.24)',
        plate: '0 20px 48px -20px rgb(16 74 44 / 0.55)',
      },
      transitionTimingFunction: {
        'out-expo': 'cubic-bezier(0.16, 1, 0.3, 1)',
      },
    },
  },
  plugins: [],
}
