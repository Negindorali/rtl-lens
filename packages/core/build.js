import { rm } from 'node:fs/promises';
import { build } from 'esbuild';

await rm('dist', { recursive: true, force: true });

const shared = { entryPoints: ['src/index.ts'], bundle: true, target: 'es2022' };

await Promise.all([
  build({ ...shared, format: 'esm', outfile: 'dist/index.js' }),
  // Script-tag build, for injecting into a page from Playwright, Cypress or Puppeteer.
  build({
    ...shared,
    format: 'iife',
    globalName: 'RtlLens',
    minify: true,
    outfile: 'dist/rtl-lens.global.js',
  }),
]);
