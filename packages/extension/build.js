import { cp, readFile, rm, writeFile } from 'node:fs/promises';
import { build } from 'esbuild';

await rm('dist', { recursive: true, force: true });
await cp('static', 'dist', { recursive: true });

// package.json is the single source of truth for the version.
const { version } = JSON.parse(await readFile('package.json', 'utf8'));
const manifest = JSON.parse(await readFile('static/manifest.json', 'utf8'));
await writeFile('dist/manifest.json', JSON.stringify({ ...manifest, version }, null, 2));

await build({
  entryPoints: ['src/content.ts', 'src/popup.ts'],
  bundle: true,
  format: 'iife',
  target: 'chrome120',
  outdir: 'dist',
});
