import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const srcDir = fileURLToPath(new URL('./astro/src', import.meta.url));
const tokensPath = fileURLToPath(new URL('./astro/src/data/site/tokens.json', import.meta.url));
const tokens = JSON.parse(readFileSync(tokensPath, 'utf8'));

// W3C design tokens: use $value, do not duplicate the palette here.
const tokenValue = (token) => token?.$value ?? token;
const color = (name) => tokenValue(tokens?.color?.[name]);
const font = (name, fallback) => {
  const value = tokenValue(tokens?.fontFamily?.[name]) ?? fallback;
  return value.includes(' ') ? `"${value}"` : value;
};

/** @type {import('tailwindcss').Config} */
export default {
  content: [`${srcDir}/**/*.{astro,html,js,jsx,md,mdx,svelte,ts,tsx,vue}`],
  theme: {
    extend: {
      colors: {
        brand: {
          dark: color('dark'),
          gold: color('gold'),
          bg: color('bg'),
          gray: color('gray'),
          lightGray: color('lightGray'),
          offWhite: color('offWhite'),
          // semantic aliases; same values, no visual change
          surface: color('bg'),
          ink: color('dark'),
          accent: color('gold'),
          muted: color('gray'),
          line: color('lightGray'),
        },
      },
      fontFamily: {
        serif: [font('serif', 'Playfair Display'), 'Georgia', 'serif'],
        sans: [font('sans', 'Lato'), 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        card: '0.125rem',
      },
      boxShadow: {
        card: '0 1px 2px 0 rgb(0 0 0 / 0.05)',
        'card-hover': '0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)',
      },
      transitionDuration: {
        card: '300ms',
      },
    },
  },
  plugins: [],
};
