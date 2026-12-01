// @ts-check
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import svelte from '@astrojs/svelte';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { AUTHOR, BASE, REPO, SITE } from './site.config.mjs';

const ISOLATED_PAGES = fileURLToPath(new URL('./src/generated/isolated-pages.json', import.meta.url));
const REPO_ROOT = fileURLToPath(new URL('..', import.meta.url)).replace(/\/$/, '');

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

/**
 * Adds ISOLATION_HEADERS in `astro dev` (`astro preview` has its own server), only to the pages
 * with StackBlitz embeds (listed by the sync script): on the other pages they
 * would block cross-origin iframes such as Learn Git Branching.
 */
function isolationHeaders() {
  const middleware = (req, res, next) => {
    let slugs = [];
    try { slugs = JSON.parse(readFileSync(ISOLATED_PAGES, 'utf8')); } catch { /* not synced yet */ }
    const url = req.url ?? '';
    if (slugs.some((s) => url.startsWith(`${BASE}/${s}/`))) {
      for (const [k, v] of Object.entries(ISOLATION_HEADERS)) res.setHeader(k, v);
    }
    next();
  };
  return {
    name: 'isolation-headers',
    configureServer: (server) => { server.middlewares.use(middleware); },
  };
}

export default defineConfig({
  site: SITE,
  base: BASE,
  vite: {
    // `astro dev` only: absolute path of the repo, for the "open in VS Code" links
    // (src/components/MarkdownContent.astro); empty in builds, nothing local is published
    define: { __REPO_ROOT__: JSON.stringify(process.argv.includes('dev') ? REPO_ROOT : '') },
    // prebundle at startup: discovered lazily, the dev server answers 504 "Outdated Optimize Dep"
    optimizeDeps: { include: ['@stackblitz/sdk'] },
    // cross-origin isolation, required by embedded StackBlitz (WebContainers) projects
    plugins: [isolationHeaders()],
  },
  integrations: [
    starlight({
      title: 'IS · Software Engineering Lab',
      customCss: ['./src/styles/custom.css'],
      head: [{ tag: 'meta', attrs: { name: 'author', content: AUTHOR } }],
      routeMiddleware: './src/routeData.ts',
      // deck headings are shifted down one level (`#` → h2): show them all, down to `#####`
      tableOfContents: { minHeadingLevel: 2, maxHeadingLevel: 6 },
      social: [{ icon: 'github', label: 'GitHub', href: `https://github.com/${REPO}` }],
      components: {
        MarkdownContent: './src/components/MarkdownContent.astro',
        TableOfContents: './src/components/SlideTimeline.astro',
        Header: './src/components/Header.astro',
        Footer: './src/components/Footer.astro',
      },
    }),
    svelte(),
    deckWatcher(),
  ],
});
