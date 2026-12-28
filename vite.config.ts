import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { defineConfig, type Plugin } from 'vite';
import solid from 'vite-plugin-solid';

/** Compressed JavaScript may not grow past this. */
const MOST = 200 * 1024;
/** Lists every built file for offline use, and stops a build that has grown too big. */
const offline = (): Plugin => ({
  name: 'offline', apply: 'build',
  closeBundle() {
    const out = 'dist', files = (readdirSync(out, { recursive: true, withFileTypes: true }).filter(f => f.isFile()).map(f => `${f.parentPath}/${f.name}`.slice(out.length + 1))).filter(f => f !== 'sw.js').sort();
    const size = files.filter(f => f.endsWith('.js')).reduce((n, f) => n + gzipSync(readFileSync(`${out}/${f}`)).length, 0);
    if (size > MOST) throw new Error(`JavaScript is ${Math.round(size / 1024)} KB compressed. The limit is ${MOST / 1024} KB.`);
    const hash = createHash('sha256'); for (const f of files) hash.update(f).update(readFileSync(`${out}/${f}`));
    writeFileSync(`${out}/sw.js`, readFileSync('app/sw.js', 'utf8').replace('__VERSION__', hash.digest('hex').slice(0, 12)).replace('__FILES__', JSON.stringify(['./', ...files.filter(f => f !== 'index.html')])));
    console.log(`JavaScript ${Math.round(size / 1024)} KB compressed, ${files.length} files kept for offline use`);
  },
});

// The site lives at thealetree.github.io/metarecipes/. Override with BASE for anywhere else.
export default defineConfig({
  root: 'app',
  base: process.env['BASE'] ?? '/metarecipes/',
  // While developing, reload the page on every change. Patching it in place can leave a button talking to an old copy of the window it opens.
  plugins: [solid({ hot: false }), offline()],
  worker: { format: 'es' },
  build: { outDir: '../dist', emptyOutDir: true, target: 'es2022' },
});
