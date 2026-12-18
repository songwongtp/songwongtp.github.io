import { defineConfig } from 'astro/config';
import tailwind from '@tailwindcss/vite';

export default defineConfig({
  site: 'https://songwongtp.github.io',
  output: 'static',
  outDir: process.env.CAREER_PREVIEW === '1' && process.env.CAREER_PREVIEW_OUT_DIR
    ? process.env.CAREER_PREVIEW_OUT_DIR : './dist',
  vite: { plugins: [tailwind()] },
});
