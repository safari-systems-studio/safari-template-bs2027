import { fileURLToPath } from 'node:url';
import config from '../tailwind.config.mjs';

const srcDir = fileURLToPath(new URL('./src', import.meta.url));

/** @type {import('tailwindcss').Config} */
export default {
  ...config,
  content: [`${srcDir}/**/*.{astro,html,js,jsx,md,mdx,svelte,ts,tsx,vue}`],
};
