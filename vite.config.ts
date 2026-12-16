import { defineConfig } from 'vitest/config';
import { fontPreloadPlugin, sitePlugin } from './plugins/site.ts';

export default defineConfig({
  plugins: [sitePlugin(), fontPreloadPlugin()],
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
