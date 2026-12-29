import { defineConfig } from 'vite';
import { twd, removeMockServiceWorker } from 'twd-js/vite-plugin';
import istanbul from 'vite-plugin-istanbul';

// Coverage is opt-in: `npm run dev:ci` sets COVERAGE=true, which adds Istanbul
// instrumentation so the app exposes `window.__coverage__`. `npm run dev` is the
// normal, un-instrumented server. twd-cli collects `window.__coverage__` as it
// already does (no TWD/twd-cli changes) and `npx nyc report` turns it into a
// coverage report.
const withCoverage = process.env.COVERAGE === 'true';

export default defineConfig({
  plugins: [
    // TWD sidebar and request mocking, only in the dev server. rootSelector is
    // the Open Cells main node: queries look for elements inside it.
    twd({
      testFilePattern: '/**/*.twd.test.js',
      search: true, // filter box
      pace: true, // speed selector
      rootSelector: '#app-content',
    }),
    removeMockServiceWorker(),
    withCoverage &&
      istanbul({
        include: 'src/**/*',
        exclude: ['node_modules', 'src/twd-tests/**'],
        extension: ['.ts', '.js'],
        checkProd: false,
      }),
  ],
  server: {
    // twd-cli writes its report here, and an HTML change would reload the page
    watch: { ignored: ['**/.twd/**'] },
  },
});
