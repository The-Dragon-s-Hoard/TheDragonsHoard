import { defineConfig } from 'vitest/config';
import {
  devUnstyledFlashPlugin,
  fontPreloadPlugin,
  SITE_BASE,
  sitePlugin,
} from './plugins/site.ts';

export default defineConfig({
  // Follows src/content/profile.ts → site.url, so a GitHub Pages project path just works.
  base: SITE_BASE,
  plugins: [sitePlugin(), fontPreloadPlugin(), devUnstyledFlashPlugin()],
  build: {
    target: 'es2022',
    cssMinify: true,
    assetsInlineLimit: 0,
  },
  test: {
    include: ['src/**/*.test.ts'],
    environment: 'node',
  },
});
