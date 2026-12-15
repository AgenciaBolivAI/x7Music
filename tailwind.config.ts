import type { Config } from 'tailwindcss';

// Colors are CSS variables (RGB triplets) so the X7 HUB (admin + portals) can
// re-theme every existing page from one place: `.hub` (light) and `.hub.dark`
// in globals.css. Outside `.hub` the values are the public site's dark brand.
const v = (name: string) => `rgb(var(--c-${name}) / <alpha-value>)`;

export default {
  darkMode: 'class',
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        white: v('white'),
        brand: {
          black: v('black'),
          red: v('red'),
          'red-light': v('red-light'),
          'red-dark': v('red-dark'),
          white: v('white'),
          gray: v('gray'),
          'gray-light': v('gray-light'),
          'gray-muted': v('gray-muted'),
        },
        hub: {
          nav: v('nav'),
          'nav-text': v('nav-text'),
          accent: v('red'),
          'accent-soft': v('accent-soft'),
          line: v('line'),
        },
      },
      fontFamily: {
        heading: ['var(--font-heading)', 'serif'],
        body: ['var(--font-body)', 'sans-serif'],
        hub: ['"Plus Jakarta Sans"', 'Inter', 'sans-serif'],
      },
      backgroundImage: {
        'hero-gradient':
          'linear-gradient(135deg, rgb(var(--c-black)) 0%, rgb(var(--c-accent-soft)) 50%, rgb(var(--c-black)) 100%)',
      },
      boxShadow: {
        hub: '0 1px 2px rgba(15, 23, 42, 0.04), 0 1px 3px rgba(15, 23, 42, 0.06)',
      },
    },
  },
  plugins: [],
} satisfies Config;
