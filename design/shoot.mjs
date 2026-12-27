// Headless check: measures each mockup, saves heights.json, writes screenshots to the folder given as argument 1.
import { chromium } from 'playwright-core';
import { readFileSync, writeFileSync } from 'node:fs';
const dir = new URL('./project/', import.meta.url), idx = JSON.parse(readFileSync(new URL('canvas.json', dir)));
const b = await chromium.launch({ channel: 'chrome', headless: true }), H = {};
const jobs = Object.entries(idx.boards);
const work = async () => { for (let j; (j = jobs.shift());) { const [f, e] = j;
  const p = await b.newPage({ viewport: { width: e.w, height: 800 } });
  await p.goto(new URL(f, dir).href, { waitUntil: 'networkidle' }); await p.evaluate(() => document.fonts.ready);
  const r = await p.evaluate(() => { const root = document.querySelector('[data-root]'); root.style.minHeight = 0; const W = root.clientWidth, bad = [];
    for (const n of root.querySelectorAll('*')) { if (n.closest('svg') && n.tagName !== 'svg') continue; const q = n.getBoundingClientRect(); if (q.right > W + 1 || q.left < -1 || (n.scrollWidth > n.clientWidth + 8 && n.clientWidth)) bad.push(n.tagName + ':' + n.textContent.slice(0, 30)); if (n.tagName === 'BUTTON' && q.height < 44) bad.push('small ' + n.textContent); }
    return { h: Math.ceil(root.getBoundingClientRect().height), bad, font: document.fonts.size && [...document.fonts].some(x => x.status === 'loaded') }; });
  H[f.replace('.dc.html', '')] = r.h; console.log(f, JSON.stringify(r));
  await p.screenshot({ path: `${process.argv[2]}/${f.replace('.dc.html', '')}.png`, fullPage: true }); await p.close();
} };
await Promise.all([1, 2, 3, 4].map(work)); // four pages at a time
await b.close(); writeFileSync(new URL('./heights.json', import.meta.url), JSON.stringify(H));
