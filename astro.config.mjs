import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://carambi.com',
  trailingSlash: 'always',
  build: { inlineStylesheets: 'always' },
  devToolbar: { enabled: false },
});
