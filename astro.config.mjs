// @ts-check
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://wearesnx.studio',
  integrations: [sitemap()],
  redirects: {
    '/sitekitab': '/products/sitekitab',
    '/sitekitab/privacy': '/products/sitekitab/privacy',
    '/tiffinkit': '/products/tiffinkit',
  },
  vite: {
    plugins: [tailwindcss()],
  },
});
