// The engine must stay free of bread: it may import only its own files.
import { readdirSync, readFileSync } from 'node:fs';
const rules = { 'packages/engine/src': /^\.\//, 'packages/pantry/src': /^\.\//, 'packs/bread/src': /^(\.\/|\.\.\/\.\.\/\.\.\/packages\/)/ };
let bad = 0;
for (const [dir, ok] of Object.entries(rules))
  for (const f of readdirSync(dir).filter(f => f.endsWith('.ts')))
    for (const [, p] of readFileSync(`${dir}/${f}`, 'utf8').matchAll(/from\s+'([^']+)'/g))
      if (!ok.test(p)) { console.error(`${dir}/${f} may not import ${p}`); bad++; }
process.exit(bad ? 1 : 0);
