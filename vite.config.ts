import monkey from 'vite-plugin-monkey';
import { defineConfig } from 'vitest/config';

// Only blacklist2 is built. tag-preview is abandoned: its dist/ output is frozen
// and its source is kept only for linting and typechecking.

const REPO_URL = 'https://github.com/hdk5/danbooru.user.js';
const DIST_URL = `${REPO_URL}/raw/master/dist`;

// UTC timestamp, e.g. 20261213154501
const version = new Date().toISOString().replace(/\D/g, '').slice(0, 14);

export default defineConfig({
  build: {
    outDir: 'dist',
    // dist/ holds the hand-written scripts too: never wipe it
    emptyOutDir: false,
    target: 'es2022',
    // vite-plugin-monkey turns minification off unless it's set explicitly
    minify: true,
  },
  plugins: [
    monkey({
      entry: 'src/blacklist2.user.ts',
      userscript: {
        name: 'Danbooru - Blacklist2',
        namespace: REPO_URL,
        version,
        author: 'hdk5',
        match: ['*://*.donmai.us/*'],
        grant: 'none',
        homepageURL: REPO_URL,
        supportURL: `${REPO_URL}/issues`,
        downloadURL: `${DIST_URL}/blacklist2.user.js`,
        updateURL: `${DIST_URL}/blacklist2.meta.js`,
      },
      build: {
        fileName: 'blacklist2.user.js',
        metaFileName: true,
        autoGrant: false,
      },
    }),
  ],
  test: {
    include: ['test/**/*.test.ts'],
  },
});
