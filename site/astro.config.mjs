// @ts-check
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import svelte from '@astrojs/svelte';
import { BASE, REPO, SITE } from './site.config.mjs';

// `credentialless` (not `require-corp`) keeps CDN scripts and images loading
const ISOLATION_HEADERS = {
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Embedder-Policy': 'credentialless',
};

/** In `astro dev`, regenerates a chapter whenever a file in its deck folder changes. */
function deckWatcher() {
  return {
    name: 'deck-watcher',
    hooks: {
      'astro:server:setup': async ({ logger }) => {
        const { watchDecks } = await import('./scripts/sync-decks.mjs');
        watchDecks(logger);
      },
    },
  };
}

/** Adds ISOLATION_HEADERS to every response of `astro dev` and `astro preview`. */
function isolationHeaders() {
  const middleware = (_req, res, next) => {
    for (const [k, v] of Object.entries(ISOLATION_HEADERS)) res.setHeader(k, v);
    next();
  };
  return {
    name: 'isolation-headers',
    configureServer: (server) => { server.middlewares.use(middleware); },
    configurePreviewServer: (server) => { server.middlewares.use(middleware); },
  };
}

export default defineConfig({
  site: SITE,
  base: BASE,
  vite: {
    // prebundle at startup: discovered lazily, the dev server answers 504 "Outdated Optimize Dep"
    optimizeDeps: { include: ['@stackblitz/sdk'] },
    // cross-origin isolation, required by embedded StackBlitz (WebContainers) projects
    plugins: [isolationHeaders()],
  },
  integrations: [
    starlight({
      title: 'IS · Software Engineering Lab',
      social: [{ icon: 'github', label: 'GitHub', href: `https://github.com/${REPO}` }],
      components: {
        MarkdownContent: './src/components/MarkdownContent.astro',
      },
    }),
    svelte(),
    deckWatcher(),
  ],
});
