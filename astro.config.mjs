import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://carambi.com',
  trailingSlash: 'always',
  build: { inlineStylesheets: 'always' },
  devToolbar: { enabled: false },
  integrations: [
    {
      name: 'carambi-work-cards',
      hooks: {
        'astro:build:done': async ({ dir }) => {
          const { renderWorkCards } = await import('./scripts/social/work.mjs');
          await renderWorkCards(dir);
        },
      },
    },
  ],
});
