import { fileURLToPath } from 'node:url';

const srcDir = fileURLToPath(new URL('./astro/src', import.meta.url));

/** @type {import('tailwindcss').Config} */
export default {
  content: [`${srcDir}/**/*.{astro,html,js,jsx,md,mdx,svelte,ts,tsx,vue}`],
  theme: {
    extend: {
      colors: {
        brand: {
          dark: "#1A2F22",
          gold: "#C19B6C",
          bg: "#F7F4EB",
          gray: "#6B7280",
          lightGray: "#E5E7EB",
          offWhite: "#FAF9F6",
        },
      },
      fontFamily: {
        serif: ['"Playfair Display"', "Georgia", "serif"],
        sans: ["Lato", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};
