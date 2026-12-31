import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://postro75.github.io/old-world/',
  // GitHub Pages (projekt w podścieżce): /old-world/; Vercel/VPS w korzeniu domeny: ASTRO_BASE=/
  base: process.env.ASTRO_BASE ?? '/old-world/',
});
