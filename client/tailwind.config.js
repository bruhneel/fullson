/** @type {import('tailwindcss').Config} */
// VitalSync design tokens — source of truth: Google Stitch project "VitalSync Fitness Dashboard".
// Themeable surfaces/text are CSS variables (see src/index.css :root / .dark) exposed as
// rgb(var(--x) / <alpha-value>) so opacity utilities (bg-canvas/50, border-ink/10) still work and
// auto-invert between light and dark. Brand greens + danger stay constant across themes.
// Components consume tokens only (bg-canvas, text-ink, text-accent, rounded-card...), never raw hex.
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        // themeable
        canvas: 'rgb(var(--c-canvas) / <alpha-value>)', // app background
        card: 'rgb(var(--c-card) / <alpha-value>)', // card surface
        ink: 'rgb(var(--c-ink) / <alpha-value>)', // primary text + (via /alpha) borders
        muted: 'rgb(var(--c-muted) / <alpha-value>)', // meta, units, axes, inactive
        accent: 'rgb(var(--c-accent) / <alpha-value>)', // green text/icons ON surfaces (readable both themes)
        // text/icons ON green fills — constant light in both themes
        'on-primary': '#F1F2EF',
        // brand greens (constant)
        primary: {
          DEFAULT: '#2F5D3A', // brand green — active metrics, focal points, focus border
          dark: '#1E4327', // deep forest — button/badge fills
          deep: '#244C2E', // avatar background
        },
        sage: {
          DEFAULT: '#8FB39A', // secondary sage (borders, hover) — constant
          soft: 'rgb(var(--c-sage-soft) / <alpha-value>)', // active chip / nav bg (themed)
          mist: 'rgb(var(--c-sage-mist) / <alpha-value>)', // input bg, icon buttons, bubbles (themed)
        },
        danger: '#E5484D', // alerts, notification dot, error text
        body: {
          DEFAULT: '#C0392B', // red anatomical figure tones (badges/dots)
          light: '#E57373',
        },
      },
      fontFamily: {
        display: ['Manrope', 'system-ui', 'sans-serif'],
        body: ['Inter', 'system-ui', 'sans-serif'],
      },
      fontSize: {
        display: ['44px', { lineHeight: '52px', letterSpacing: '-0.03em', fontWeight: '700' }],
        'headline-lg': ['32px', { lineHeight: '40px', letterSpacing: '-0.02em', fontWeight: '600' }],
        'headline-md': ['24px', { lineHeight: '32px', letterSpacing: '-0.015em', fontWeight: '600' }],
        'headline-sm': ['20px', { lineHeight: '28px', letterSpacing: '-0.01em', fontWeight: '600' }],
        'metric-xl': ['36px', { lineHeight: '44px', letterSpacing: '-0.03em', fontWeight: '700' }],
        'body-lg': ['16px', { lineHeight: '24px', letterSpacing: '-0.005em' }],
        'body-md': ['14px', { lineHeight: '20px' }],
        'body-sm': ['13px', { lineHeight: '18px' }],
        'label-md': ['14px', { lineHeight: '20px', letterSpacing: '0.01em', fontWeight: '500' }],
        'label-sm': ['12px', { lineHeight: '16px', letterSpacing: '0.02em', fontWeight: '500' }],
        'label-xs': ['11px', { lineHeight: '14px', letterSpacing: '0.04em', fontWeight: '600' }],
      },
      borderRadius: {
        sm: '0.5rem',
        DEFAULT: '1rem',
        card: '1.5rem', // 24px structural cards
        lg: '2rem',
        xl: '3rem',
      },
      boxShadow: {
        card: '0 4px 20px -2px rgba(36, 76, 46, 0.04), 0 2px 6px -1px rgba(0, 0, 0, 0.02)',
        'card-hover': '0 10px 24px -4px rgba(36, 76, 46, 0.08), 0 4px 10px -2px rgba(0, 0, 0, 0.03)',
        modal: '0 20px 32px -6px rgba(30, 67, 39, 0.12), 0 8px 16px -4px rgba(0, 0, 0, 0.04)',
      },
      spacing: {
        gutter: '1.5rem',
        'gutter-sm': '1rem',
        margin: '2rem',
      },
      maxWidth: { app: '1440px' },
      ringColor: { focus: 'rgba(47, 93, 58, 0.35)' },
      // Landing day-cycle figure: idle breathing + drifting sleep "z"s
      keyframes: {
        breathe: { '50%': { transform: 'translateY(-1.5px)' } },
        float: {
          '0%': { opacity: '0', transform: 'translate(0, 0)' },
          '30%': { opacity: '1' },
          '100%': { opacity: '0', transform: 'translate(6px, -12px)' },
        },
        chew: { '50%': { transform: 'scaleY(0.35)' } },
        sip: { '50%': { transform: 'rotate(-14deg)' } },
        snore: { '50%': { transform: 'scaleY(1.08)' } },
      },
      animation: {
        breathe: 'breathe 3s ease-in-out infinite',
        float: 'float 2.4s ease-out infinite',
        chew: 'chew 0.5s ease-in-out infinite',
        sip: 'sip 2.2s ease-in-out infinite',
        snore: 'snore 3s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
