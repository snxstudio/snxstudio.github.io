// @ts-check
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://wearesnx.studio',
  integrations: [sitemap({ filter: (page) => !page.includes('/people-at-snx') })],
  redirects: {
    '/sitekitab': '/products/sitekitab',
    '/sitekitab/privacy': '/products/sitekitab/privacy',
    '/tiffinkit': '/products/tiffinkit',
    '/krishikitab': 'https://krishikitab.vercel.app/',
    '/krishikitab/portal': 'https://krishikitab.vercel.app/portal/',
    '/products/krishikitab/privacy': 'https://krishikitab.vercel.app/privacy.html',
    '/blog/building-resilient-data-pipelines': '/blog',
    '/blog/design-systems-that-actually-scale': '/blog',
    '/blog/edge-computing-industrial-iot': '/blog',
  },
  vite: {
    plugins: [tailwindcss()],
  },
});
