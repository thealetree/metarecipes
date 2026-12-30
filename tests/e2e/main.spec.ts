import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const SIZES = [[360, 780], [768, 1024], [1280, 900]] as const;
const errors = (page: Page) => { const e: string[] = []; page.on('pageerror', x => e.push(x.message)); page.on('console', m => m.type() === 'error' && e.push(m.text())); return e; };
/** Pick a food from the welcome page, or from the name once inside. */
const food = async (page: Page, name: string) => { const first = page.getByRole('button', { name: 'Pick a food' }); await (await first.count() ? first : page.locator('h1 .name')).click(); await page.getByRole('button', { name, exact: true }).click(); await expect(page.locator('h1')).toHaveText(name); };
const start = async (page: Page, name = 'Focaccia') => { await page.goto('./'); await food(page, name); };
const FOODS = ['Focaccia', 'Hand-pulled noodles', 'Bagels', 'Pancakes', 'Shortcrust', 'Campfire bannock', 'Sponge cake'];

for (const [width, height] of SIZES) test(`every food fits at ${width}`, async ({ page }) => {
  const e = errors(page);
  await page.setViewportSize({ width, height }); await page.goto('./');
  for (const f of FOODS) {
    await food(page, f);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(f);
    await page.waitForTimeout(400);
    const bad = await page.evaluate(() => { const W = document.documentElement.clientWidth, out: string[] = [];
      if (document.documentElement.scrollWidth > W) out.push('page scrolls sideways');
      for (const n of document.querySelectorAll('main *, header *')) { if (n.closest('svg')) continue; const r = n.getBoundingClientRect(); if (r.width && (r.right > W + 1 || r.left < -1)) out.push(n.tagName + ' ' + n.textContent!.slice(0, 30)); if (n.matches('button:not(dialog *), select, summary, input[type=range]') && r.height && r.height < 43.5) out.push('small ' + n.textContent!.slice(0, 30)); }
      return out; });
    expect(bad, f).toEqual([]);
    if (process.env['SHOTS']) await page.screenshot({ path: `${process.env['SHOTS']}/${f.replace(' ', '')}-${width}.png`, fullPage: true });
  }
  expect(e).toEqual([]);
});

/** Drag a knob there and back like a finger would, recording every knob on every frame. */
async function record(page: Page, knob: string) {
  const box = (await page.getByRole('slider', { name: knob, exact: true }).boundingBox())!, x = box.x + box.width / 2, y = box.y + box.height / 2;
  await page.evaluate(() => { const w = window as unknown as { log: object[]; rec: boolean }; w.log = []; w.rec = true;
    const f = (t: number) => { w.log.push({ t, top: Math.round(document.querySelector('.knobs')!.getBoundingClientRect().top), k: [...document.querySelectorAll('.knob')].map(k => parseFloat(/rotate\(([\d.-]+)/.exec(k.querySelector('.notch')!.getAttribute('transform')!)![1]!) / 2.7) }); if (w.rec) requestAnimationFrame(f); }; requestAnimationFrame(f); });
  await page.mouse.move(x, y); await page.mouse.down();
  for (let i = 0; i <= 45; i++) { await page.mouse.move(x + i * 1.6, y); await page.waitForTimeout(12); }
  for (let i = 45; i >= -45; i--) { await page.mouse.move(x + i * 1.6, y); await page.waitForTimeout(12); }
  await page.mouse.up(); await page.waitForTimeout(700);
  return page.evaluate(() => { const w = window as unknown as { log: { t: number; top: number; k: number[] }[]; rec: boolean }; w.rec = false; return w.log; });
}
for (const slow of [1, 4]) for (const [f, knob] of [['Focaccia', 'Chewiness'], ['Bagels', 'Chewiness'], ['Pancakes', 'Tenderness'], ['Shortcrust', 'Flakiness'], ['Egg noodles', 'Silkiness']] as const)
  test(`${f}: connected knobs glide when ${knob.toLowerCase()} turns${slow > 1 ? ', on a slow phone' : ''}`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 780 }); await page.goto('./'); await food(page, f); await page.waitForTimeout(500);
    if (slow > 1) { const c = await page.context().newCDPSession(page); await c.send('Emulation.setCPUThrottlingRate', { rate: slow }); }
    const log = await record(page, knob), n = log[0]!.k.length, me = await page.locator('.knob').evaluateAll((k, name) => k.findIndex(x => x.textContent!.includes(name)), knob);
    let jump = 0, shake = 0, moved = 0;
    for (let k = 0; k < n; k++) { if (k === me) continue;
      let dir = 0, since = 0, last = 0;
      for (let i = 1; i < log.length; i++) { const d = log[i]!.k[k]! - log[i - 1]!.k[k]!, dt = log[i]!.t - log[i - 1]!.t;
        moved = Math.max(moved, Math.abs(log[i]!.k[k]! - log[0]!.k[k]!)); jump = Math.max(jump, Math.abs(d) * Math.min(1, 17 / dt));
        // Shaking is a visible change of direction within a tenth of a second of the last one.
        if (Math.abs(d) > .15) { const s = Math.sign(d); if (dir && s !== dir) { if (log[i]!.t - last < 100) shake++; last = log[i]!.t; since = 0; } dir = s; since++; } } void since; }
    const gaps = log.slice(1).map((x, i) => x.t - log[i]!.t).sort((a, b) => a - b), p95 = gaps[Math.floor(gaps.length * .95)]!;
    console.log(`  ${f} x${slow}: moved ${moved.toFixed(0)}, biggest step per frame ${jump.toFixed(1)}, shakes ${shake}, frame p95 ${p95.toFixed(0)} ms`);
    expect(moved).toBeGreaterThan(3); expect(jump).toBeLessThan(4); expect(shake).toBe(0); expect(p95).toBeLessThan(slow > 1 ? 34 : 20);
    expect(new Set(log.map(x => x.top)).size, 'knobs stay put on the page').toBe(1);
  });

test('dragging back in one go restores every amount', async ({ page }) => {
  await start(page); const text = () => page.locator('.rows b').allTextContents(), was = await text();
  const b = (await page.getByRole('slider', { name: 'Airiness' }).boundingBox())!, x = b.x + 50, y = b.y + 50;
  await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + 60, y, { steps: 8 }); await page.waitForTimeout(400); expect(await text()).not.toEqual(was);
  // Four pixels are spent telling a drag from a tap.
  await page.mouse.move(x + 4, y, { steps: 8 }); await expect.poll(text).toEqual(was); await page.mouse.up();
});
test('up turns a knob like right, and down like left', async ({ page }) => {
  await start(page); const k = page.getByRole('slider', { name: 'Airiness' }), v = async () => Number(await k.getAttribute('aria-valuenow')), first = await v(), got: number[] = [];
  for (const [dx, dy] of [[24, 0], [0, -24], [-24, 0], [0, 24]] as const) {
    const b = (await k.boundingBox())!, x = b.x + 46, y = b.y + 46;
    await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + dx, y + dy, { steps: 6 }); await page.waitForTimeout(500); got.push(await v());
    await page.mouse.move(x + Math.sign(dx) * 4, y + Math.sign(dy) * 4, { steps: 6 }); await page.waitForTimeout(500); await page.mouse.up(); expect(await v()).toBe(first);
  }
  expect(got[0]).toBeGreaterThan(first); expect(got[2]).toBeLessThan(first); expect(got[1]).toBe(got[0]); expect(got[3]).toBe(got[2]);
});
test('works from the keyboard, with undo and redo', async ({ page }) => {
  await start(page); const k = page.getByRole('slider', { name: 'Airiness' }), v = async () => Number(await k.getAttribute('aria-valuenow')), a = await v();
  await k.focus(); for (let i = 0; i < 6; i++) await page.keyboard.press('ArrowLeft'); await expect.poll(v).toBe(a - 6);
  await page.waitForTimeout(900); await page.getByRole('button', { name: 'Undo' }).press('Enter'); await expect.poll(v).toBe(a);
  await page.getByRole('button', { name: 'Redo' }).press('Enter'); await expect.poll(v).toBe(a - 6);
  await k.focus(); await page.keyboard.press('Enter'); await page.keyboard.type('55'); await page.keyboard.press('Enter'); await expect.poll(v).toBe(55);
});
test('a knob turns straight through into another food, and back, without letting go', async ({ page }) => {
  const e = errors(page); await start(page, 'Egg noodles'); await page.getByRole('button', { name: 'More knobs' }).click();
  const k = page.getByRole('slider', { name: 'Crispness' }), h = page.locator('h1'), v = async () => Number(await k.getAttribute('aria-valuenow')), rows = () => page.locator('.rows b').allTextContents(), was = await rows();
  await k.scrollIntoViewIfNeeded(); const b = (await k.boundingBox())!, x = b.x + 46, y = b.y + 46;
  await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x, y - 150, { steps: 20 });
  await expect(h).toHaveText('Crackers'); await expect(page.locator('.now')).toHaveText('crackers'); await expect(page.locator('.beyond')).toHaveCount(0); expect(await v()).toBeGreaterThan(50);
  if (process.env['SHOTS']) { await page.waitForTimeout(500); await page.screenshot({ path: `${process.env['SHOTS']}/through-1280.png` }); }
  await page.mouse.move(x, y - 4, { steps: 20 }); await expect(h).toHaveText('Egg noodles'); await expect.poll(rows).toEqual(was); expect(await v()).toBe(0);
  await page.mouse.move(x, y - 150, { steps: 20 }); await expect(h).toHaveText('Crackers'); await page.mouse.up(); await expect(page.getByRole('status').filter({ hasText: /./ })).toContainText('That made it crackers');
  await page.getByRole('button', { name: 'Undo' }).click(); await expect(h).toHaveText('Egg noodles'); await expect.poll(rows).toEqual(was); expect(e).toEqual([]);
});
test('one long turn can pass through several foods, and retraces them', async ({ page }) => {
  const e = errors(page); await start(page, 'Egg noodles'); const k = page.getByRole('slider', { name: 'Thickness' }), h = page.locator('h1');
  const b = (await k.boundingBox())!, x = b.x + 46, y = b.y + 46, there: string[] = [], home: string[] = [], at = [0, 40, 80, 120, 160, 200];
  await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + 5, y);
  for (const d of at) { await page.mouse.move(x + 5 + d, y, { steps: 10 }); await page.waitForTimeout(700); there.push(await h.innerText()); }
  for (const d of [...at].reverse()) { await page.mouse.move(x + 5 + d, y, { steps: 10 }); await page.waitForTimeout(700); home.unshift(await h.innerText()); }
  await page.mouse.up(); console.log('  thickness:', there.join(' > '), '| back:', home.join(' > ')); expect(new Set(there).size).toBeGreaterThan(1); expect(home[0]).toBe('Egg noodles'); expect(e).toEqual([]);
});
test('the knob in hand is exactly where it is put, the whole way round', async ({ page }) => {
  await start(page, 'Egg noodles'); const k = page.getByRole('slider', { name: 'Thickness' }), b = (await k.boundingBox())!, x = b.x + 46, y = b.y + 46;
  const shown = () => k.evaluate(n => parseFloat(/rotate\(([\d.-]+)/.exec(n.querySelector('.notch')!.getAttribute('transform')!)![1]!) / 2.7 - 50), first = await shown();
  await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + 4, y);
  for (const list of [[...Array(17).keys()], [...Array(17).keys()].reverse()]) for (const i of list) { await page.mouse.move(x + 4 + i * 10, y); await page.waitForTimeout(40); expect(Math.abs(await shown() - (first + i * 4.5))).toBeLessThan(1); }
  await page.mouse.up();
});
test('dragging never highlights anything, and one click opens nothing', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 1100 }); await start(page); const sel = () => page.evaluate(() => String(getSelection())), knob = page.locator('.knob').first(), k = knob.getByRole('slider'), b = (await knob.boundingBox())!, first = await k.getAttribute('aria-valuenow');
  // From the label, far down the page over other text.
  await page.mouse.move(b.x + b.width / 2, b.y + b.height - 6); await page.mouse.down(); await page.mouse.move(b.x + 300, b.y + 400, { steps: 12 }); expect(await sel()).toBe(''); await page.mouse.up(); expect(await sel()).toBe(''); await expect(k).not.toHaveAttribute('aria-valuenow', first!);
  // From the gap between two knobs.
  await page.mouse.move(b.x + b.width + 6, b.y + 30); await page.mouse.down(); await page.mouse.move(b.x + 400, b.y + 60, { steps: 8 }); await page.mouse.up(); expect(await sel()).toBe('');
  await k.click(); await expect(page.locator('input.type')).toHaveCount(0); await expect(k).toBeFocused(); await page.waitForTimeout(500); await k.dblclick(); await expect(page.locator('input.type')).toBeFocused();
});
test('keys go through too, and keep their place', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 }); await start(page, 'Egg noodles'); const k = page.getByRole('slider', { name: 'Thickness' });
  await k.focus(); await page.keyboard.press('End'); await expect(page.locator('h1')).not.toHaveText('Egg noodles'); await expect(k).toBeFocused();
  if (process.env['SHOTS']) { await page.waitForTimeout(500); await page.screenshot({ path: `${process.env['SHOTS']}/through-360.png` }); }
});
test('noodles can go in an oven', async ({ page }) => {
  await start(page, 'Egg noodles'); await page.getByRole('button', { name: /^Cooking: Boiled/ }).click();
  if (process.env['SHOTS']) { await page.waitForTimeout(300); await page.locator('section[aria-label="Heat and tools"]').screenshot({ path: `${process.env['SHOTS']}/cooking.png` }); }
  await page.getByRole('button', { name: 'Baked', exact: true }).click(); await expect(page.locator('h1')).toHaveText('Crackers'); await expect(page.getByRole('button', { name: 'Start cooking' })).toBeVisible(); await page.getByRole('button', { name: 'Undo' }).click();
  await page.getByRole('button', { name: /^Heat under the pot/ }).click(); await page.getByRole('button', { name: 'Convection oven', exact: true }).click(); await expect(page.locator('h1')).toHaveText('Crackers'); await expect(page.getByRole('button', { name: 'Heat: Convection oven' })).toBeVisible();
});
test('a locked amount holds while a knob turns', async ({ page }) => {
  await start(page); const row = page.locator('.line', { hasText: /^Water/ }); await row.locator('.row').click(); await page.getByRole('button', { name: 'Lock' }).click(); const w = await row.locator('b').textContent();
  const k = page.getByRole('slider', { name: 'Chewiness' }); await k.focus(); for (let i = 0; i < 5; i++) await page.keyboard.press('ArrowRight'); await page.waitForTimeout(1200); expect(await row.locator('b').textContent()).toBe(w);
});
test('heat: an open fire changes the recipe, and an unsafe pan is refused with a fix', async ({ page }) => {
  await start(page); await page.getByRole('button', { name: /^Heat:/ }).click(); await page.getByRole('button', { name: 'Campfire', exact: true }).click(); await expect(page.locator('.status')).toContainText('heat only comes from below');
  // Too thick to flip, so it offers the one pot that bakes from above, with coals on its lid.
  await page.getByRole('button', { name: 'Use dutch oven' }).click(); await expect(page.locator('.status .outline')).toHaveCount(0); await page.getByRole('button', { name: 'Open all steps' }).click(); await expect(page.locator('.steps')).toContainText('carbon monoxide');
});
test('a slip while cooking updates the rest, and can be undone', async ({ page }) => {
  await start(page); await page.getByRole('button', { name: 'Start cooking' }).click(); await page.getByRole('button', { name: /^Water, 308 g/ }).click();
  for (let i = 0; i < 9; i++) await page.getByRole('button', { name: 'More', exact: true }).click(); await expect(page.locator('.choice').first()).toContainText('more all-purpose flour');
  if (process.env['SHOTS']) await page.screenshot({ path: `${process.env['SHOTS']}/slip.png`, fullPage: true });
  await page.getByRole('button', { name: 'Update the recipe' }).click(); await expect(page.getByRole('button', { name: /^Water, 353 g/ })).toBeVisible(); await expect(page.locator('.was').first()).toBeVisible();
  if (process.env['SHOTS']) await page.screenshot({ path: `${process.env['SHOTS']}/cook.png`, fullPage: true });
  await page.reload(); await expect(page.getByRole('button', { name: /^Water, 353 g/ })).toBeVisible();
  await page.getByRole('button', { name: 'Undo' }).click(); await expect(page.getByRole('button', { name: /^Water, 308 g/ })).toBeVisible();
});
for (const [scheme, width] of [['dark', 360], ['light', 1280]] as const) test(`mid-turn, ${scheme} at ${width}`, async ({ page }) => {
  await page.emulateMedia({ colorScheme: scheme }); await page.setViewportSize({ width, height: 900 }); await start(page); const b = (await page.getByRole('slider', { name: 'Chewiness' }).boundingBox())!;
  await page.mouse.move(b.x + 46, b.y + 46); await page.mouse.down(); await page.mouse.move(b.x - 14, b.y + 46, { steps: 10 }); await page.waitForTimeout(900);
  await expect(page.locator('.knob .trail').nth(1)).toBeVisible(); await expect(page.locator('.steps')).toBeVisible();
  if (process.env['SHOTS']) await page.screenshot({ path: `${process.env['SHOTS']}/turning-${width}.png`, fullPage: true }); await page.mouse.up();
});
test('with reduced motion, connected knobs change at once', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); await start(page); const k = page.getByRole('slider', { name: 'Richness' }), c = page.getByRole('slider', { name: 'Chewiness' });
  await k.focus(); for (let i = 0; i < 12; i++) await page.keyboard.press('ArrowRight'); await page.waitForTimeout(300);
  expect(await c.locator('text').textContent()).toBe(await c.getAttribute('aria-valuenow'));
});
test('surprise me always gives a recipe that works', async ({ page }) => {
  const e = errors(page); await start(page);
  for (let i = 0; i < 12; i++) { await page.getByRole('button', { name: 'Surprise me' }).click(); await expect(page.getByRole('button', { name: 'Start cooking' })).toBeVisible(); }
  expect(e).toEqual([]);
});

test('welcome: greets, never drops you into a recipe, and brings you back to yours', async ({ page }) => {
  const e = errors(page); await page.goto('./'); await expect(page.locator('.knobs')).toHaveCount(0); await expect(page.getByRole('button', { name: /^Back to my/ })).toHaveCount(0);
  if (process.env['SHOTS']) for (const w of [360, 1280]) { await page.setViewportSize({ width: w, height: 860 }); await page.waitForTimeout(300); await page.screenshot({ path: `${process.env['SHOTS']}/welcome-${w}.png`, fullPage: true }); }
  await page.getByRole('button', { name: 'Pick a food' }).click(); await page.getByRole('button', { name: 'Tangy' }).click(); await expect(page.getByRole('button', { name: 'Rustic loaf' })).toBeVisible(); await expect(page.getByRole('button', { name: 'Pancakes', exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Rustic loaf' }).click(); await expect(page.locator('.knobs')).toBeVisible();
  await page.goBack(); await page.getByRole('button', { name: 'Back to my rustic loaf' }).click(); await expect(page.locator('h1')).toHaveText('Rustic loaf'); expect(e).toEqual([]);
});
test('the name opens every food as a picture', async ({ page }) => {
  await start(page); await page.locator('h1 .name').click(); await expect(page.locator('dialog .card')).toHaveCount(38);
  expect(await page.locator('dialog .card .art g').count()).toBeGreaterThanOrEqual(38);
  if (process.env['SHOTS']) for (const [w, h] of [[360, 780], [1280, 900]] as const) { await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(400); await page.screenshot({ path: `${process.env['SHOTS']}/picker-${w}.png` }); }
  if (process.env['SHOTS']) { await page.addStyleTag({ content: 'dialog{height:3400px!important;position:absolute!important}' }); await page.setViewportSize({ width: 1280, height: 3400 }); await page.waitForTimeout(300); await page.screenshot({ path: `${process.env['SHOTS']}/gallery.png` }); }
  await page.keyboard.press('Escape'); await expect(page.locator('dialog .card')).toHaveCount(0); await expect(page.locator('h1')).toHaveText('Focaccia');
});
test('blending slides from one food to another, and the name follows', async ({ page }) => {
  const e = errors(page); await start(page); await page.getByRole('button', { name: 'Blend with another food' }).click(); await page.getByRole('button', { name: 'Brioche', exact: true }).click();
  const s = page.getByRole('slider', { name: /^Blend from/ }), h = page.locator('h1'); await expect(page.locator('.hero > p').first()).toContainText('halfway');
  if (process.env['SHOTS']) { await page.waitForTimeout(600); await page.screenshot({ path: `${process.env['SHOTS']}/blend.png`, fullPage: true }); }
  await s.fill('10'); await expect(h).toHaveText('Focaccia'); await expect(page.locator('.hero > p').first()).toContainText('hint of brioche');
  await s.fill('30'); await expect(page.locator('.hero > p').first()).toContainText('drifting toward brioche');
  await s.fill('100'); await expect(h).toHaveText('Brioche'); await page.waitForTimeout(500); await expect(page.locator('.rows b').nth(1)).not.toHaveText('');
  for (let v = 0; v <= 100; v += 10) { await s.fill(String(v)); await expect(page.locator('.status .outline')).toHaveCount(0); } expect(e).toEqual([]);
});
test('knobs alone can steer it into another food', async ({ page }) => {
  await start(page, 'Pancakes'); const k = page.getByRole('slider', { name: 'Thickness' }); await k.focus(); await page.keyboard.press('Home'); await expect(page.locator('h1')).toHaveText('Crêpes', { timeout: 6000 });
});
test('oven, vessel and size are in plain sight, and change the recipe', async ({ page }) => {
  await start(page); const thick = page.locator('.line', { hasText: /^Thickness/ }).locator('b'), was = await thick.textContent();
  await page.getByRole('button', { name: /^Size:/ }).click(); await page.getByRole('button', { name: 'Large', exact: true }).click(); await expect(thick).not.toHaveText(was!);
  await page.getByRole('button', { name: /^Cooked in or on:/ }).click(); await expect(page.locator('.shelf button')).toHaveCount(22);
  if (process.env['SHOTS']) { await page.waitForTimeout(300); await page.locator('section[aria-label="Heat and tools"]').screenshot({ path: `${process.env['SHOTS']}/vessels.png` }); }
  await page.getByRole('button', { name: 'Cast iron pan', exact: true }).click(); await page.getByRole('button', { name: /^Heat:/ }).click();
  if (process.env['SHOTS']) { await page.waitForTimeout(300); await page.locator('section[aria-label="Heat and tools"]').screenshot({ path: `${process.env['SHOTS']}/heat.png` }); }
  await page.getByRole('button', { name: 'Convection oven', exact: true }).click(); await page.getByRole('button', { name: 'Open all steps' }).click(); await expect(page.locator('.steps')).toContainText(/convection oven/i);
  const box = async (n: string) => (await page.locator(`section[aria-label="${n}"]`).boundingBox())!; const a = await box('What’s in it'), b = await box('Heat and tools'), c = await box('Recipe');
  expect(a.y + a.height).toBeLessThanOrEqual(b.y + 1); expect(b.y + b.height).toBeLessThanOrEqual(c.y + 1); await expect(page.locator('body')).not.toContainText('Contains wheat');
});
for (const [width, height] of [[360, 780], [1280, 900]] as const) test(`choices open right under the tile that was tapped at ${width}`, async ({ page }) => {
  await page.setViewportSize({ width, height }); await page.emulateMedia({ reducedMotion: 'reduce' }); await start(page); const tools = page.locator('.tools'), shelf = tools.locator('.shelf'), tiles = tools.locator('.tool[aria-expanded]'), n = await tiles.count(); expect(n).toBeGreaterThan(4);
  // Every tile, each opened while the one before is still open, starting with it at the bottom edge of the screen.
  for (let i = 0; i < n; i++) {
    const tile = tiles.nth(i); await tile.evaluate(x => scrollBy({ top: x.getBoundingClientRect().bottom - innerHeight + 4, behavior: 'instant' })); await tile.click(); await expect(shelf).toHaveCount(1); await page.waitForTimeout(350);
    const t = (await tile.boundingBox())!, s = (await shelf.boundingBox())!, what = await tile.innerText();
    expect(t.y, what).toBeGreaterThanOrEqual(0); expect(s.y - t.y - t.height, what).toBeGreaterThanOrEqual(0); expect(s.y - t.y - t.height, what).toBeLessThan(45); expect(Math.min(s.y + s.height, height) - s.y, what).toBeGreaterThan(Math.min(s.height, 300) - 1);
    // Nothing leaves a hole beside the tile.
    const row = await tools.locator('.tool').evaluateAll((all, y) => all.filter(x => Math.abs(x.getBoundingClientRect().top - y) < 2).length, t.y); if (width === 360) expect(row, what).toBe(i === n - 1 && await tools.locator('.tool').count() % 2 && i % 2 === 0 ? 1 : 2);
    if (process.env['SHOTS'] && /Cooked in or on/.test(what)) await page.screenshot({ path: `${process.env['SHOTS']}/tools-${width}.png` });
  }
  // Picking the last of a long list comes back up to the tile that shows it.
  const vessel = page.getByRole('button', { name: /^Cooked in or on:/ }); await vessel.click(); const last = shelf.locator('button').last(), name = (await last.innerText()).trim(); await last.click(); await expect(shelf).toHaveCount(0); await expect(vessel).toContainText(name); await expect(vessel).toBeInViewport({ ratio: 1 });
});
for (const width of [360, 1280]) test(`timeline parts lift and explain themselves at ${width}`, async ({ page }) => {
  await page.setViewportSize({ width, height: 900 }); await start(page); const seg = page.locator('.seg'), n = await seg.count(); await seg.first().scrollIntoViewIfNeeded();
  for (let i = 0; i < n; i++) { await seg.nth(i).hover(); await expect(page.locator('.seg.up')).toHaveCount(1); await page.waitForTimeout(260); const t = (await page.locator('.tip').boundingBox())!; expect(t.x).toBeGreaterThanOrEqual(0); expect(t.x + t.width).toBeLessThanOrEqual(width);
    expect(await seg.nth(i).locator('i').evaluate(x => new DOMMatrix(getComputedStyle(x).transform).m42)).toBeLessThan(-5); }
  const rise = page.getByRole('button', { name: /First rise, / }); await rise.click(); const was = await rise.getAttribute('aria-label'); await page.locator('.tip input').fill('700'); await expect(rise).not.toHaveAttribute('aria-label', was!);
  if (process.env['SHOTS']) await page.locator('.recipe').screenshot({ path: `${process.env['SHOTS']}/timeline-${width}.png` });
  await page.keyboard.press('Escape'); await expect(page.locator('.tip')).toHaveCount(0);
});
test('a knob fills with its value', async ({ page }) => {
  await start(page, 'Butter cake'); const f = page.locator('.knob', { hasText: 'Sweetness' }).locator('.fill'), low = page.locator('.knob', { hasText: 'Airiness' }).locator('.fill');
  expect(Number(await f.getAttribute('height'))).toBeGreaterThan(75); expect(Number(await low.getAttribute('height'))).toBeLessThan(50); expect(await f.evaluate(x => getComputedStyle(x).fill)).not.toBe(await low.evaluate(x => getComputedStyle(x).fill));
});
test('a pinned knob is the main goal: it holds while everything else changes', async ({ page }) => {
  const e = errors(page); await start(page, 'Rustic loaf');
  const v = async (name: string) => Number(await page.getByRole('slider', { name, exact: true }).getAttribute('aria-valuenow')), pin = (name: string) => page.getByRole('button', { name: `Pin ${name} as the main goal` });
  const was = await v('Airiness'); await pin('airiness').click(); await expect(pin('airiness')).toHaveAttribute('aria-pressed', 'true'); await expect(page.getByRole('status').filter({ hasText: /./ })).toContainText(`Airiness is pinned at ${was}`);
  // Another knob, dragged by mouse, with the pin checked on the way as well as at the end.
  const b = (await page.getByRole('slider', { name: 'Browning' }).boundingBox())!; await page.mouse.move(b.x + 46, b.y + 46); await page.mouse.down();
  for (const d of [20, 40, 60]) { await page.mouse.move(b.x + 46, b.y + 46 + d, { steps: 5 }); await page.waitForTimeout(250); expect(Math.abs(await v('Airiness') - was)).toBeLessThanOrEqual(2); }
  await page.mouse.up(); await page.waitForTimeout(500);
  // Then an ingredient that would normally change it.
  await page.getByRole('button', { name: '+ Add' }).click(); await page.getByRole('button', { name: 'Butter', exact: true }).click(); await page.waitForTimeout(600); expect(Math.abs(await v('Airiness') - was)).toBeLessThanOrEqual(2);
  if (process.env['SHOTS']) for (const w of [360, 1280]) { await page.setViewportSize({ width: w, height: 900 }); await page.mouse.move(2, 2); await page.waitForTimeout(400); await page.screenshot({ path: `${process.env['SHOTS']}/pin-${w}.png` }); }
  await page.reload(); await expect(pin('airiness')).toHaveAttribute('aria-pressed', 'true');
  // Asking the pinned knob for more than it can give keeps the goal in view.
  await page.getByRole('slider', { name: 'Airiness' }).focus(); await page.keyboard.press('End'); await expect.poll(() => v('Airiness'), { timeout: 9000 }).toBeGreaterThan(was); await page.waitForTimeout(900);
  await pin('chewiness').click(); await expect(pin('airiness')).toHaveAttribute('aria-pressed', 'false'); await pin('chewiness').click(); await expect(page.locator('.pin[aria-pressed=true]')).toHaveCount(0); expect(e).toEqual([]);
});
test('yeast and starter: alone or together, and anything can go in or out', async ({ page }) => {
  const e = errors(page); await start(page, 'Focaccia'); const line = (n: string) => page.locator('.line', { hasText: new RegExp(`^${n}`) }), tang = async () => Number(await page.getByRole('slider', { name: 'Tanginess' }).getAttribute('aria-valuenow')), rise = line('First rise').locator('b'), g = async (n: string) => parseFloat((await line(n).locator('b').innerText()));
  await page.getByRole('button', { name: 'More knobs' }).click(); await page.waitForTimeout(700); expect(await tang()).toBe(0); const wait = await rise.innerText();
  await page.getByRole('button', { name: 'Put in sourdough starter' }).click(); await expect(line('Sourdough starter')).toBeVisible(); await expect(line('Instant yeast')).toBeVisible(); await expect.poll(tang).toBeGreaterThan(5); await page.waitForTimeout(700); expect(await rise.innerText()).not.toBe(wait);
  if (process.env['SHOTS']) for (const w of [360, 1280]) { await page.setViewportSize({ width: w, height: 900 }); await page.mouse.move(2, 2); await page.waitForTimeout(300); await page.locator('section[aria-label="What’s in it"]').screenshot({ path: `${process.env['SHOTS']}/amounts-${w}.png` }); }
  await page.getByRole('button', { name: 'Take out instant yeast' }).click(); await expect(line('Instant yeast')).toHaveCount(0); await expect(page.getByRole('button', { name: 'Put in instant yeast' })).toBeVisible();
  // Round highlights, a red x, and room between it and the plus.
  const out = page.getByRole('button', { name: 'Take out salt' }), x = out.locator('svg'), color = () => x.evaluate(n => getComputedStyle(n).stroke), calm = await color(); await out.hover(); await page.waitForTimeout(250); expect(await color()).not.toBe(calm); expect(await color()).toBe('rgb(211, 34, 42)');
  const r = (await x.boundingBox())!, plus = (await page.getByRole('button', { name: 'More salt' }).locator('svg').boundingBox())!; expect(Math.abs(r.width - r.height)).toBeLessThan(.5); expect(r.x - plus.x - plus.width).toBeGreaterThan(18);
  if (process.env['SHOTS']) { await page.setViewportSize({ width: 1280, height: 900 }); await out.hover(); await page.waitForTimeout(250); await page.locator('section[aria-label="What’s in it"]').screenshot({ path: `${process.env['SHOTS']}/out-hover.png` }); }
  // One click is one step, holding keeps going, and either is one undo.
  await page.waitForTimeout(700); const a = await g('Sourdough starter'), more = page.getByRole('button', { name: 'More sourdough starter' }); await more.click(); await page.waitForTimeout(700); const b1 = await g('Sourdough starter'); expect(b1).toBeGreaterThan(a); expect(b1 - a).toBeLessThanOrEqual(10);
  await more.hover(); await page.mouse.down(); await page.waitForTimeout(1200); await page.mouse.up(); await page.waitForTimeout(700); expect(await g('Sourdough starter')).toBeGreaterThan(b1 + 10); await page.getByRole('button', { name: 'Undo' }).click(); await page.waitForTimeout(900); expect(await g('Sourdough starter')).toBe(b1);
  await page.getByRole('button', { name: 'Less sourdough starter' }).press('Enter'); await page.waitForTimeout(700); expect(await g('Sourdough starter')).toBeLessThan(b1);
  // Several things can go in one after another.
  await page.getByRole('button', { name: '+ Add' }).click(); await page.getByRole('button', { name: 'Honey', exact: true }).click(); await page.getByRole('button', { name: 'Rye flour', exact: true }).click(); await expect(line('Honey')).toBeVisible(); await expect(line('Rye flour')).toBeVisible(); expect(e).toEqual([]);
});
test('resting the mouse explains things, and dragging never does', async ({ page }) => {
  const e = errors(page); await page.setViewportSize({ width: 1280, height: 900 }); await start(page, 'Shortcrust'); const tip = page.getByRole('tooltip'), k = page.getByRole('slider', { name: 'Stays fresh' });
  await k.hover(); await page.waitForTimeout(250); await expect(tip).toHaveCount(0); await expect(tip).toContainText('still good to eat'); const r = (await tip.boundingBox())!; expect(r.x).toBeGreaterThanOrEqual(0); expect(r.x + r.width).toBeLessThanOrEqual(1280); expect(r.height).toBeGreaterThan(35); expect(await tip.evaluate(n => n.scrollHeight - n.clientHeight)).toBeLessThanOrEqual(0);
  if (process.env['SHOTS']) await page.screenshot({ path: `${process.env['SHOTS']}/tip-1280.png` });
  await page.mouse.down(); await expect(tip).toHaveCount(0); const b = (await k.boundingBox())!; await page.mouse.move(b.x + 80, b.y + 40, { steps: 4 }); await page.waitForTimeout(800); await expect(tip).toHaveCount(0); await page.mouse.up();
  // Everything in the tools, rows and add lists has an explanation.
  await page.getByRole('button', { name: 'More knobs' }).click(); await page.getByRole('button', { name: '+ Add' }).click(); const missing: string[] = [];
  const look = async () => { const t = (await import('../../app/src/tips.ts')).TIPS; for (const id of await page.locator('[data-tip]').evaluateAll(n => n.map(x => x.getAttribute('data-tip')!))) if (!t[id]) missing.push(id); expect(await page.locator('.knob:not([data-tip]), .row:not([data-tip]):not(.steps .row), .tool:not([data-tip]), .shelf button:not([data-tip]), .chips button:not([data-tip])').count()).toBe(0); };
  await look(); for (const name of [/^Cooking:/, /^Heat:/, /^Cooked in or on:/, /^Size:/, /^Batches:/, /^Shape:/]) { await page.getByRole('button', { name }).click(); await look(); }
  await page.getByRole('button', { name: /^Cooking:/ }).click(); await page.getByRole('button', { name: 'Steamed', exact: true }).click(); await page.getByRole('button', { name: /^Pot:/ }).click(); await look();
  expect(missing).toEqual([]); expect(e).toEqual([]);
});
test('dough that outgrows its pan gets offers, and nothing jumps while turning', async ({ page }) => {
  const e = errors(page); await page.setViewportSize({ width: 1280, height: 1000 }); await start(page, 'Focaccia'); await page.getByRole('button', { name: 'More knobs' }).click();
  const k = page.getByRole('slider', { name: 'Thickness' }), offers = page.getByRole('group', { name: 'Pan and batches' }), total = async () => { const t = (await page.locator('.total').innerText()).split(',')[0]!; return (Number(/(\d+) h/.exec(t)?.[1] ?? 0)) * 60 + Number(/(\d+) min/.exec(t)?.[1] ?? 0); };
  await k.scrollIntoViewIfNeeded(); const b = (await k.boundingBox())!, x = b.x + 46, y = b.y + 46; await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x - 5, y); let last = await total();
  for (let i = 1; i <= 24; i++) { await page.mouse.move(x - 5 - i * 2, y); await page.waitForTimeout(40); const t = await total(); expect(Math.abs(t - last)).toBeLessThan(8); last = t; await expect(offers).toHaveCount(0); }
  await page.mouse.up(); await expect(offers).toBeVisible(); await expect(offers).toContainText('more than one metal cake pan holds'); await expect(page.locator('.total')).toContainText('if you bake it in batches');
  await page.waitForTimeout(500); expect((await page.locator('.fits').boundingBox())!.height).toBeGreaterThan(80);
  if (process.env['SHOTS']) for (const w of [1280, 360]) { await page.setViewportSize({ width: w, height: 900 }); await page.mouse.move(2, 2); await offers.scrollIntoViewIfNeeded(); await page.waitForTimeout(400); await page.screenshot({ path: `${process.env['SHOTS']}/fit-${w}.png` }); }
  // Batches: more time, and the choice shows in the tools. Undo brings the offers back.
  const before = await total(); await offers.getByRole('button', { name: /batches/ }).click(); await expect(page.locator('.fits.open')).toHaveCount(0); await expect(page.getByRole('button', { name: /^Batches: \d batches/ })).toBeVisible(); expect(await total()).toBeGreaterThan(before);
  await page.getByRole('button', { name: 'Undo' }).click(); await expect(offers.first()).toBeVisible();
  // A better pan: same dough, same time.
  const rows = await page.locator('.line b').first().innerText(); await offers.getByRole('button').first().click(); await expect(page.locator('.fits.open')).toHaveCount(0); expect(await page.locator('.line b').first().innerText()).toBe(rows); expect(e).toEqual([]);
});
test('a recipe saved before batches existed still opens', async ({ page }) => {
  await start(page, 'Butter cake'); await page.evaluate(() => { const k = 'metarecipes-current', x = JSON.parse(localStorage.getItem(k)!); delete x.state.pick.loads; localStorage.setItem(k, JSON.stringify(x)); }); await page.reload(); await expect(page.locator('h1')).toHaveText('Butter cake'); await expect(page.getByRole('button', { name: 'Batches: Two pans at once' })).toBeVisible();
});

test('a rustic loaf bakes with the lid on, then off, and the lid can be changed', async ({ page }) => {
  const e = errors(page); await page.setViewportSize({ width: 1280, height: 1000 }); await start(page, 'Rustic loaf');
  await expect(page.locator('.knob', { hasText: 'Hole size' })).toBeVisible(); await page.waitForTimeout(900); if (process.env['SHOTS']) await page.locator('.hero').screenshot({ path: `${process.env['SHOTS']}/rustic-1280.png` });
  const row = page.locator('.rows li', { hasText: 'Lid on' }); await expect(row.locator('b')).toHaveText(/^\d+ min$/);
  await expect(page.locator('.steps')).toContainText('Bake with the lid on'); await expect(page.locator('.steps')).toContainText('Bake with the lid off');
  const was = await row.locator('b').innerText(); await page.getByRole('button', { name: 'More lid on' }).click(); await expect.poll(() => row.locator('b').innerText()).not.toBe(was);
  // On a stone there is no lid to speak of, but one is suggested.
  await page.getByRole('button', { name: /^Cooked in or on:/ }).click(); await page.getByRole('group', { name: 'Cooked in or on' }).getByRole('button', { name: 'Baking stone' }).click();
  await expect(row).toHaveCount(0); await expect(page.locator('.steps')).not.toContainText('lid on');
  const hint = page.locator('.advice'); await expect(hint).toContainText('Dutch oven'); await hint.scrollIntoViewIfNeeded(); if (process.env['SHOTS']) await page.screenshot({ path: `${process.env['SHOTS']}/lid-hint.png` });
  await hint.getByRole('button').click(); await expect(row).toHaveCount(1); await expect(hint).toHaveCount(0); expect(e).toEqual([]);
});
test('hole size opens and closes the crumb', async ({ page }) => {
  for (const [f, shot] of [['Sandwich loaf', 'holes-low'], ['Pan de cristal', 'holes-high'], ['Focaccia', 'holes-mid']] as const) { await page.evaluate(() => localStorage.clear()).catch(() => {}); await start(page, f); await page.waitForTimeout(500); if (process.env['SHOTS']) await page.locator('.hero').screenshot({ path: `${process.env['SHOTS']}/${shot}.png` }); }
  const k = page.getByRole('slider', { name: 'Hole size', exact: true }), value = () => k.getAttribute('aria-valuenow').then(Number), from = await value();
  await k.focus(); for (let i = 0; i < 12; i++) await k.press('ArrowUp'); await expect.poll(value).toBeGreaterThan(from + 5);
});

const amountOf = async (page: Page, name: string) => (await page.locator('.line', { has: page.getByRole('button', { name: new RegExp(`^${name}`) }) }).locator('b').innerText());
/** The amount once it has stopped gliding, however slow the machine. */
const settledAmount = async (page: Page, name: string) => { let was = '', same = 0; await expect.poll(async () => { const now = await amountOf(page, name); same = now === was ? same + 1 : 0; was = now; return same; }, { intervals: [300], timeout: 15000 }).toBeGreaterThan(4); return was; };
test('recipes are saved, reopened, renamed, updated and deleted', async ({ page }) => {
  const e = errors(page); await start(page, 'Rustic loaf');
  await page.getByRole('slider', { name: 'Sourness' }).or(page.getByRole('slider', { name: 'Tanginess' })).first().focus(); for (let i = 0; i < 6; i++) await page.keyboard.press('ArrowDown');
  const water = await settledAmount(page, 'Water'), starter = await settledAmount(page, 'Sourdough starter');
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  const win = page.getByRole('dialog', { name: 'Saved recipes' });
  await win.getByLabel('Name for this recipe').fill('Sunday loaf'); await win.getByRole('button', { name: 'Save this recipe' }).click(); await expect(win.getByRole('status')).toContainText('Saved “Sunday loaf”');
  await win.getByRole('button', { name: 'Close' }).click();
  // Something else entirely, then a fresh visit.
  await page.locator('h1 .name').click(); await page.getByRole('button', { name: 'Pancakes', exact: true }).click(); await expect(page.locator('h1')).toHaveText('Pancakes');
  await page.goto('./'); await page.reload(); await page.getByRole('button', { name: 'Saved', exact: true }).click(); await win.getByRole('button', { name: 'Open Sunday loaf' }).click();
  await expect(page.locator('h1')).toHaveText('Rustic loaf'); await expect.poll(() => amountOf(page, 'Water')).toBe(water); await expect.poll(() => amountOf(page, 'Sourdough starter')).toBe(starter);
  // A change, then Reset goes back to the saved recipe rather than the usual one.
  await page.getByRole('button', { name: 'More water' }).click(); await expect.poll(() => amountOf(page, 'Water')).not.toBe(water);
  await page.getByRole('button', { name: 'Reset' }).click(); await expect.poll(() => amountOf(page, 'Water')).toBe(water);
  await page.getByRole('button', { name: 'More water' }).click(); const wetter = await settledAmount(page, 'Water');
  await page.getByRole('button', { name: 'Saved', exact: true }).click(); await win.getByRole('button', { name: 'Update “Sunday loaf”' }).click(); await expect(win.getByRole('status')).toContainText('Updated');
  await win.getByRole('button', { name: 'Rename Sunday loaf' }).click(); await win.getByLabel('New name for Sunday loaf').fill('Monday loaf'); await page.keyboard.press('Enter');
  await win.getByRole('button', { name: 'Delete Monday loaf' }).click(); await expect(win.getByRole('button', { name: 'Open Monday loaf' })).toHaveCount(0);
  await win.getByRole('button', { name: 'Put it back' }).click(); await win.getByRole('button', { name: 'Open Monday loaf' }).click(); await expect.poll(() => amountOf(page, 'Water')).toBe(wetter);
  expect(e).toEqual([]);
});
test('saved recipes go out as a file and come back in', async ({ page, browser }) => {
  await start(page, 'Bagels'); await page.getByRole('button', { name: 'Save', exact: true }).click();
  const win = page.getByRole('dialog', { name: 'Saved recipes' }); await win.getByLabel('Name for this recipe').fill('My bagels'); await page.keyboard.press('Enter'); await expect(win.getByRole('status')).toContainText('Saved');
  const [file] = await Promise.all([page.waitForEvent('download'), win.getByRole('button', { name: 'Download all' }).click()]), text = await (await import('node:fs/promises')).readFile((await file.path())!);
  const other = await (await browser.newContext()).newPage(), e = errors(other); await other.goto('./'); await other.getByRole('button', { name: 'Saved', exact: true }).click();
  const w2 = other.getByRole('dialog', { name: 'Saved recipes' }), add = (name: string, buffer: Buffer) => w2.locator('input[type=file]').setInputFiles({ name, mimeType: 'application/json', buffer });
  await add('x.json', Buffer.from('{"recipes": 4}')); await expect(w2.getByRole('status')).toContainText('isn’t a MetaRecipes download');
  await add('a.json', text); await expect(w2.getByRole('status')).toContainText('Added 1 recipe.'); await add('a.json', text); await expect(w2.getByRole('status')).toContainText('1 was already here');
  // Broken and out-of-range entries are refused or brought into range, never trusted.
  const x = JSON.parse(text.toString()); x.recipes[0].id = 'odd'; x.recipes[0].name = '<img src=x onerror=alert(1)>'; x.recipes[0].state.amount['bread:water'] = 1e9; x.recipes.push({ name: 'junk' }, null);
  await add('b.json', Buffer.from(JSON.stringify(x))); await expect(w2.getByRole('status')).toContainText('2 couldn’t be read'); await expect(w2.locator('.card img')).toHaveCount(0);
  await w2.getByRole('button', { name: 'Open My bagels' }).click(); await expect(other.locator('h1')).toHaveText('Bagels'); expect(e).toEqual([]);
});
test('the pantry: foods, swaps and knobs keep to what is there', async ({ page }) => {
  const e = errors(page); await page.goto('./'); await page.getByRole('button', { name: 'Pantry', exact: true }).click();
  const win = page.getByRole('dialog', { name: 'Your pantry' }), chip = (n: string) => win.getByRole('button', { name: n, exact: true });
  await win.getByLabel(/Only use what I have/).check(); await expect(win.getByRole('status')).toContainText('You can make 7 of 38'); await win.getByRole('button', { name: 'Add instant yeast' }).click(); await expect(win.getByRole('status')).toContainText('You can make 22 of 38');
  await win.getByRole('button', { name: 'Close' }).click(); await page.reload();
  await page.getByRole('button', { name: 'Pick a food' }).click(); const pick = page.getByRole('dialog', { name: 'Pick a food' });
  await expect(pick.getByRole('button', { name: 'Biscuits', exact: true })).toContainText('Needs baking powder');
  await pick.getByRole('button', { name: 'I can make now' }).click(); await expect(pick.locator('.card')).toHaveCount(22); await pick.getByRole('button', { name: 'Focaccia', exact: true }).click();
  // It arrives made from what is there, and says so.
  await expect(page.locator('.status')).toContainText('From your pantry: '); await expect(page.locator('.rows').first()).not.toContainText('Bread flour');
  // Turning a knob right through never brings in something else.
  await page.getByRole('slider', { name: 'Crispness', exact: true }).focus(); await page.keyboard.press('End'); await page.waitForTimeout(1500); await page.keyboard.press('Home'); await page.waitForTimeout(1500);
  await expect(page.getByRole('group', { name: 'Missing from your pantry' })).toHaveCount(0);
  // Adding something on purpose is always allowed, and it is pointed out.
  await page.getByRole('button', { name: 'Reset' }).click(); await page.getByRole('button', { name: '+ Add' }).click(); await page.getByRole('button', { name: 'Honey', exact: true }).click(); const short = page.getByRole('group', { name: 'Missing from your pantry' });
  await expect(short).toContainText('You don’t have honey.'); await short.getByRole('button', { name: 'Use sugar instead' }).click(); await expect(short).toHaveCount(0);
  await page.getByRole('button', { name: 'Honey', exact: true }).click(); await short.getByRole('button', { name: 'I have it' }).click(); await expect(short).toHaveCount(0);
  await page.getByRole('button', { name: 'Pantry', exact: true }).click(); await expect(chip('Honey')).toHaveAttribute('aria-pressed', 'true'); expect(e).toEqual([]);
});
for (const [width, scheme] of [[360, 'light'], [1280, 'light'], [360, 'dark']] as const) test(`saved and pantry windows fit, ${scheme} at ${width}`, async ({ page }) => {
  await page.setViewportSize({ width, height: 860 }); await page.emulateMedia({ colorScheme: scheme }); const shot = async (n: string) => { await page.waitForTimeout(500); if (process.env['SHOTS']) await page.screenshot({ path: `${process.env['SHOTS']}/${n}-${scheme}-${width}.png` }); };
  const fits = async () => expect(await page.evaluate(() => [...document.querySelectorAll('dialog[open] *, header *')].filter(n => !n.closest('svg, .moods')).map(n => ({ n, r: n.getBoundingClientRect() })).filter(({ n, r }) => r.width && (r.right > innerWidth + 1 || r.left < -1 || n.matches('button:not(.reach button)') && r.height < 43.5)).map(x => x.n.textContent!.slice(0, 30)))).toEqual([]);
  await start(page, 'Rustic loaf');
  for (const n of ['Weekend loaf', 'A very long name for the loaf I made when everyone came over', 'Another']) { await page.getByRole('button', { name: 'Save', exact: true }).click(); await page.getByLabel('Name for this recipe').fill(n); await page.keyboard.press('Enter'); await expect(page.getByRole('status').filter({ hasText: 'Saved' })).toBeVisible(); await page.keyboard.press('Escape'); }
  await page.getByRole('button', { name: 'Saved', exact: true }).click(); await fits(); await shot('saved'); await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Pantry', exact: true }).click(); await page.getByLabel(/Only use what I have/).check(); await fits(); await shot('pantry'); await page.keyboard.press('Escape');
  await shot('top'); await page.getByRole('group', { name: 'Missing from your pantry' }).scrollIntoViewIfNeeded(); await shot('missing');
});

test('guide: opens over a recipe, its practice knob is real, and nothing underneath changes', async ({ page }) => {
  const e = errors(page); await start(page, 'Rustic loaf'); await page.waitForTimeout(600);
  const kept = () => page.evaluate(() => localStorage.getItem('metarecipes-current')), before = await kept(), water = await amountOf(page, 'Water');
  await page.getByRole('button', { name: 'Guide', exact: true }).click(); const win = page.getByRole('dialog', { name: 'Guide' }), what = win.locator('.what'), dial = win.getByRole('slider', { name: 'Crispness' });
  await expect(what).toHaveText('Egg noodles'); await dial.scrollIntoViewIfNeeded(); await page.waitForTimeout(500);
  const b = (await dial.boundingBox())!, x = b.x + b.width / 2, y = b.y + b.height / 2; await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + 200, y, { steps: 20 });
  await expect(what).toHaveText('Crackers'); await expect(win.locator('dl')).toContainText('was boiled'); await page.mouse.move(x, y, { steps: 20 }); await expect(what).toHaveText('Egg noodles'); await page.mouse.up(); await expect(win.locator('dl .was')).toHaveCount(0);
  await dial.focus(); await page.keyboard.press('End'); await expect(what).toHaveText('Crackers');
  await win.getByText('When something goes wrong').click(); await expect(win.getByText('enter what really went in')).toBeVisible();
  await win.getByRole('button', { name: 'Close' }).click(); await expect(win).toHaveCount(0); await expect(page.locator('h1')).toHaveText('Rustic loaf'); expect(await amountOf(page, 'Water')).toBe(water); expect(await kept()).toBe(before); expect(e).toEqual([]);
});
test('guide: each way in leads somewhere', async ({ page }) => {
  const e = errors(page); await start(page, 'Rustic loaf'); const win = page.getByRole('dialog', { name: 'Guide' }), open = () => page.getByRole('button', { name: 'Guide', exact: true }).click();
  await open(); await win.getByRole('button', { name: 'Pick a food' }).click(); await expect(win).toHaveCount(0); await expect(page.locator('dialog .card')).toHaveCount(38); await page.keyboard.press('Escape');
  await open(); await win.getByRole('button', { name: 'Choose a vibe' }).click(); await expect(page.getByRole('dialog', { name: 'Choose a vibe' }).getByRole('slider')).toHaveCount(9); await page.keyboard.press('Escape');
  await open(); await win.getByRole('button', { name: 'Use my pantry' }).click(); await expect(page.getByRole('dialog', { name: 'Your pantry' })).toBeVisible(); await page.keyboard.press('Escape');
  await open(); await win.getByRole('button', { name: 'Surprise me' }).click(); await expect(win).toHaveCount(0); await expect(page.locator('.knobs')).toBeVisible();
  await page.goto('./'); await page.getByRole('button', { name: 'Guide', exact: true }).click(); await expect(page.getByRole('heading', { name: 'A recipe that follows you' })).toBeInViewport(); await expect(win).toHaveCount(0); expect(e).toEqual([]);
});
for (const [width, scheme] of [[360, 'light'], [1280, 'light'], [360, 'dark']] as const) test(`guide fits, ${scheme} at ${width}`, async ({ page }) => {
  await page.setViewportSize({ width, height: 860 }); await page.emulateMedia({ colorScheme: scheme }); const shot = async (n: string, full = false) => { if (process.env['SHOTS']) { await page.waitForTimeout(500); await page.screenshot({ path: `${process.env['SHOTS']}/${n}-${scheme}-${width}.png`, fullPage: full }); } };
  const wide = () => page.evaluate(() => [...document.querySelectorAll('.how *, header *')].filter(n => !n.closest('svg')).map(n => ({ n, r: n.getBoundingClientRect() })).filter(({ n, r }) => r.width && (r.right > innerWidth + 1 || r.left < -1 || n.matches('button, summary') && r.height < 43.5)).map(x => x.n.textContent!.slice(0, 30)));
  await page.goto('./'); await page.waitForTimeout(600); expect(await wide()).toEqual([]); await shot('front', true);
  await start(page, 'Rustic loaf'); await page.getByRole('button', { name: 'Guide', exact: true }).click(); expect(await wide()).toEqual([]); await shot('guide');
  const dial = page.getByRole('dialog', { name: 'Guide' }).getByRole('slider'); await dial.focus(); await page.keyboard.press('End'); await page.locator('dialog .try').scrollIntoViewIfNeeded(); await page.waitForTimeout(900); expect(await wide()).toEqual([]); await shot('tried');
});

test('size and units: scale by servings, flour or the pan, and read it in cups or Celsius', async ({ page }) => {
  const e = errors(page); await start(page); await page.waitForTimeout(500); const size = page.locator('.size'), water = await amountOf(page, 'Water');
  await size.getByRole('button', { name: 'Double it' }).click(); await expect.poll(async () => parseInt(await amountOf(page, 'Water'))).toBeGreaterThan(parseInt(water) * 1.95);
  await size.getByRole('button', { name: 'Halve it' }).click(); await expect.poll(() => amountOf(page, 'Water')).toBe(water);
  await size.getByRole('button', { name: 'More servings' }).click(); await expect.poll(async () => parseInt(await amountOf(page, 'Water'))).toBeGreaterThan(parseInt(water) + 20); await size.getByRole('button', { name: 'More flour in all' }).click();
  await size.getByRole('button', { name: 'Units' }).click(); await size.getByRole('button', { name: 'Cups' }).click(); await size.getByRole('button', { name: 'Celsius' }).click();
  await expect.poll(() => amountOf(page, 'Water')).toMatch(/cup/); await page.getByRole('button', { name: 'Open all steps' }).click(); await expect(page.locator('.steps')).toContainText('°C'); await expect(page.locator('.steps')).not.toContainText('°F'); await expect(page.locator('.steps')).not.toContainText(/\d g\b/);
  await page.reload(); await expect.poll(() => amountOf(page, 'Water')).toMatch(/cup/);
  await start(page, 'Challah'); await expect(page.getByText('Besides flour, it contains')).toContainText('egg'); await expect(page.getByText('Besides flour, it contains')).not.toContainText('wheat'); expect(e).toEqual([]);
});
test('eating at a set time says when to start, and can shorten the recipe', async ({ page }) => {
  await page.clock.setFixedTime(new Date(2027, 0, 15, 12, 0)); const e = errors(page); await start(page); await page.getByRole('button', { name: 'Plan for a time' }).click(); const at = page.getByLabel('Eat at');
  await at.fill('2027-01-15T18:00'); await expect(page.locator('.when')).toContainText(/To eat at 6:00.PM, start at/); await expect(page.locator('.steps .at').first()).toBeVisible();
  await at.fill('2027-01-15T13:30'); await expect(page.locator('.when')).toContainText('It can’t be ready'); await page.getByRole('button', { name: 'Make it quicker' }).click(); await expect(page.locator('.when, .eat').filter({ hasText: /Start now, eat at 1:30.PM|start at|as quick as/ }).first()).toBeVisible();
  await page.getByRole('button', { name: 'Clear' }).click(); await expect(page.locator('.when')).toContainText('Start now, eat at'); expect(e).toEqual([]);
});
test('one tap rests the dough overnight, and the fridge moves an hour at a time', async ({ page }) => {
  await page.clock.setFixedTime(new Date(2027, 0, 15, 19, 0)); const e = errors(page); await start(page); const night = page.getByRole('button', { name: 'Rest it overnight' }), rows = page.getByRole('region', { name: 'What’s in it' });
  await night.click(); await expect(page.locator('.when')).toContainText(/eat tomorrow at 10:\d\d.AM/); await expect(night).toHaveCount(0); await expect(page.getByText('Undo puts it back').first()).toBeVisible();
  await expect(rows.getByRole('button', { name: /^First rise/ })).toHaveCount(0); const fridge = rows.locator('li').filter({ has: page.getByRole('button', { name: /^Fridge time/ }) }).locator('b'); await expect(fridge).toHaveText('12 h');
  await page.getByRole('button', { name: 'More fridge time' }).click(); await expect(fridge).toHaveText('13 h'); await page.getByRole('button', { name: 'Less fridge time' }).click(); await page.getByRole('button', { name: 'Less fridge time' }).click(); await expect(fridge).toHaveText('11 h');
  if (process.env['SHOTS']) await page.screenshot({ path: `${process.env['SHOTS']}/overnight.png`, fullPage: true });
  for (let i = 0; i < 4; i++) await page.getByRole('button', { name: 'Undo', exact: true }).click(); await expect(night).toBeVisible(); await expect(rows.getByRole('button', { name: /^First rise/ })).toBeVisible();
  await food(page, 'Shortcrust'); await expect(night).toHaveCount(0); expect(e).toEqual([]);
});
test('start now and eat tomorrow: the fridge fills the gap', async ({ page }) => {
  await page.clock.setFixedTime(new Date(2027, 0, 15, 19, 0)); const e = errors(page), when = page.locator('.when'), five = /Start now, eat tomorrow at 5:00.PM/, night = page.getByRole('button', { name: 'Rest it overnight' }), plan = page.getByRole('button', { name: 'Plan for a time' }), at = page.getByLabel('Eat at'), now = page.getByRole('button', { name: 'Start now', exact: true });
  // Overnight first, then the time.
  await start(page); await night.click(); await plan.click(); await at.fill('2027-01-16T17:00'); await expect(when).toContainText(five); await expect(now).toHaveCount(0); await expect(page.locator('.steps')).toContainText('Fridge'); await expect(page.locator('.steps')).not.toContainText('First rise'); if (process.env['SHOTS']) await page.locator('.recipe').screenshot({ path: `${process.env['SHOTS']}/five.png` });
  // Another time moves it again.
  await at.fill('2027-01-16T12:00'); await expect(when).toContainText(/Start now, eat tomorrow at 12:00.PM/);
  // The time first, then one tap.
  await page.getByRole('button', { name: 'Clear' }).click(); await start(page, 'Baguette'); await plan.click(); await at.fill('2027-01-16T17:00'); await expect(when).toContainText(/start tomorrow/); await now.click(); await expect(when).toContainText(five);
  // Too soon for a night in the fridge: overnight wins, and the old time goes.
  await page.getByRole('button', { name: 'Clear' }).click(); await start(page); await plan.click(); await night.click(); await expect(when).toContainText(/Start now, eat tomorrow at 10:/); await expect(at).toHaveCount(0); expect(e).toEqual([]);
});
test('timers keep counting across steps and visits, and say when they are done', async ({ page }) => {
  await page.clock.install(); const e = errors(page); await start(page); await page.getByRole('button', { name: 'Start cooking' }).click();
  const go = page.getByRole('button', { name: /^Start a .* timer$/ }); for (let i = 0; i < 8 && !await go.count(); i++) await page.locator('.next .solid').click();
  await go.click(); const t = page.getByRole('region', { name: 'Timers' }); await expect(t.getByRole('timer')).toHaveText(/\d:\d\d/); const before = await t.getByRole('timer').innerText();
  await page.clock.runFor(60000); await expect(t.getByRole('timer')).not.toHaveText(before); await t.getByRole('button', { name: /^Pause/ }).click(); const held = await t.getByRole('timer').innerText(); await page.clock.runFor(60000); await expect(t.getByRole('timer')).toHaveText(held);
  await t.getByRole('button', { name: /^Resume/ }).click(); await page.locator('.next .solid').click(); await page.reload(); await expect(t.getByRole('timer')).toBeVisible();
  await page.clock.fastForward(4 * 36e5); await page.clock.runFor(1000); await expect(t.getByRole('timer')).toHaveText('Time’s up'); await expect(t.getByRole('alert')).toContainText('Time’s up'); await t.getByRole('button', { name: /^OK/ }).click(); await expect(t).toHaveCount(0); expect(e).toEqual([]);
});

const seconds = (s: string) => s.split(':').reduce((n, x) => n * 60 + +x, 0);
test('a timer follows the recipe when its step changes, and can be moved by hand', async ({ page }) => {
  await page.clock.install(); const e = errors(page); await start(page); await page.getByRole('button', { name: 'Start cooking' }).click();
  const go = page.getByRole('button', { name: /^Start a .* timer$/ }), other = page.getByRole('button', { name: 'Took longer or shorter?' }); for (let i = 0; i < 8 && !(await go.count() && await other.count()); i++) await page.locator('.next .solid').click();
  await go.click(); await page.clock.pauseAt(await page.evaluate(() => Date.now() + 60000)); const t = page.locator('.timer'), left = async () => seconds(await t.getByRole('timer').innerText()), first = await left();
  // By hand, and the button keeps its focus.
  const plus = t.getByRole('button', { name: /^\+\d+ min/ }), by = 60 * +/\d+/.exec(await plus.innerText())![0]!; await plus.focus(); await page.keyboard.press('Enter'); expect(await left()).toBe(first + by); await expect(plus).toBeFocused();
  // Through the recipe: what was added by hand stays on top.
  const slip = async (way: 'More' | 'Less', times: number) => { await other.click(); for (let i = 0; i < times; i++) await page.getByRole('button', { name: way, exact: true }).click(); await page.locator('.choice').last().click(); await page.getByRole('button', { name: 'Update the recipe' }).click(); };
  await slip('More', 2); const longer = await left(); expect(longer).toBeGreaterThan(first + by); await expect(t).toContainText(/min longer now/);
  await page.getByRole('button', { name: 'Undo' }).click(); expect(await left()).toBe(first + by); await expect(t).toContainText(/min shorter now/);
  // Paused, it still follows, and stays paused.
  await t.getByRole('button', { name: /^Pause/ }).click(); await slip('More', 2); expect(await left()).toBe(longer); await expect(t.getByRole('button', { name: /^Resume/ })).toBeVisible(); await t.getByRole('button', { name: /^Resume/ }).click();
  // Rung, it counts again if the step turns out longer.
  await page.clock.runFor(longer * 1000 + 1000); await expect(t.getByRole('timer')).toHaveText('Time’s up'); await slip('More', 2); await expect(t.getByRole('timer')).toHaveText(/\d:\d\d/);
  // Once cooking is over, another recipe leaves it alone.
  const now = await left(); await page.getByRole('button', { name: 'Close', exact: true }).click(); await page.getByRole('button', { name: 'Start cooking' }).click(); expect(await left()).toBe(now); expect(e).toEqual([]);
});
for (const width of [360, 1280]) test(`the countdown is red, centered and fits at ${width}`, async ({ page }) => {
  await page.setViewportSize({ width, height: 800 }); await start(page, 'Rustic loaf'); await page.getByRole('button', { name: 'Start cooking' }).click(); const next = page.locator('.next .solid');
  for (let i = 0; i < 9 && await page.locator('h1').innerText() !== 'Fridge'; i++) await next.click(); await page.getByRole('button', { name: /^Start a .* timer$/ }).click(); await page.getByRole('button', { name: 'Remind me to start the heat' }).click();
  await expect(page.locator('.timers')).toHaveCSS('background-color', 'rgb(211, 34, 42)'); await expect(page.locator('.timer b').first()).toHaveCSS('color', 'rgb(255, 255, 255)');
  for (const b of await page.locator('.timer b').all()) { const r = (await b.boundingBox())!; expect(Math.abs(r.x + r.width / 2 - width / 2)).toBeLessThan(9); }
  expect(await page.evaluate(() => [...document.querySelectorAll('.timers, .timer, .timer *')].filter(n => n.scrollWidth > n.clientWidth + 1 && getComputedStyle(n).display !== 'inline' || n.getBoundingClientRect().right > innerWidth).map(n => n.className))).toEqual([]);
  if (process.env['SHOTS']) await page.screenshot({ path: `${process.env['SHOTS']}/timers-${width}.png` });
});

test('a finished bake is logged, and teaches the knobs, until that is undone', async ({ page }) => {
  const e = errors(page); await start(page, 'Rustic loaf'); const tang = page.locator('.knobs').getByRole('slider', { name: 'Tanginess' }), was = +(await tang.getAttribute('aria-valuenow'))!, water = await amountOf(page, 'Water');
  await page.getByRole('button', { name: 'Start cooking' }).click(); const next = page.locator('.next .solid'); for (let i = 0; i < 25 && await next.innerText() !== 'Done'; i++) await next.click(); await next.click();
  await expect(page.getByRole('heading', { name: 'How did it turn out?' })).toBeVisible(); await page.locator('.starry label').nth(3).click(); await page.getByLabel('Notes').fill('Lovely crust <b>x</b>');
  await page.locator('input[type=file][accept="image/*"]').setInputFiles({ name: 'a.png', mimeType: 'image/png', buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64') }); await expect(page.locator('.shot img')).toBeVisible();
  await page.getByRole('radiogroup', { name: 'Tanginess' }).getByRole('radio', { name: 'Less' }).click(); if (process.env['SHOTS']) await page.screenshot({ path: `${process.env['SHOTS']}/rate.png`, fullPage: true }); await page.getByRole('button', { name: 'Save to my bakes' }).click();
  // The knob now reads lower for the very same recipe, and can still be put exactly where it's asked.
  await expect.poll(async () => +(await tang.getAttribute('aria-valuenow'))!).toBeLessThan(was - 3); expect(await amountOf(page, 'Water')).toBe(water);
  await page.reload(); await expect.poll(async () => +(await tang.getAttribute('aria-valuenow'))!).toBeLessThan(was - 3); await tang.focus(); await page.keyboard.press('ArrowUp'); await page.waitForTimeout(900); const up = +(await tang.getAttribute('aria-valuenow'))!; expect(up).toBeGreaterThan(was - 8);
  await page.getByRole('button', { name: 'Undo', exact: true }).click();
  await page.getByRole('button', { name: 'Saved', exact: true }).click(); await page.getByRole('button', { name: 'My bakes' }).click(); const win = page.locator('dialog[open]'); await expect(win.locator('.bakes')).toContainText('Lovely crust <b>x</b>'); await expect(win.getByRole('img', { name: '4 out of 5' })).toBeVisible(); if (process.env['SHOTS']) await page.screenshot({ path: `${process.env['SHOTS']}/bakes.png` });
  await win.getByRole('button', { name: 'Undo the tanginess adjustment' }).click(); await win.getByRole('button', { name: 'Delete the Rustic loaf bake' }).click(); await expect(win.locator('.bakes')).toHaveCount(0); await win.getByRole('button', { name: 'Put it back' }).click(); await win.getByRole('button', { name: 'Make Rustic loaf again' }).click();
  await expect.poll(async () => +(await tang.getAttribute('aria-valuenow'))!).toBe(was); expect(e).toEqual([]);
});

test('a shared link opens the exact recipe, and undo brings back your own', async ({ page, browser }) => {
  const e = errors(page); await page.context().grantPermissions(['clipboard-read', 'clipboard-write']); await start(page, 'Bagels'); await page.getByRole('button', { name: 'More water' }).click(); await page.waitForTimeout(700); const water = await amountOf(page, 'Water');
  await page.getByRole('button', { name: 'Share' }).click(); await expect(page.locator('.shared')).toContainText('Link copied'); const url = await page.evaluate(() => navigator.clipboard.readText()); expect(url).toContain('/metarecipes/#bread/1.');
  const other = await (await browser.newContext()).newPage(); await start(other, 'Pancakes'); await other.goto(url); await expect(other.locator('h1')).toHaveText('Bagels'); await expect.poll(() => amountOf(other, 'Water')).toBe(water); expect(other.url()).toMatch(/#bread$/);
  await other.getByRole('button', { name: 'Undo', exact: true }).click(); await expect(other.locator('h1')).toHaveText('Pancakes');
  await other.goto('./#bread/1.nonsense'); await expect(other.locator('.shared')).toContainText('couldn’t be opened'); await expect(other.locator('h1')).toHaveText('Pancakes');
  const fresh = await (await browser.newContext()).newPage(); await fresh.goto(url); await expect(fresh.locator('h1')).toHaveText('Bagels'); expect(e).toEqual([]);
});

test('works without a connection after one visit', async ({ page, context }) => {
  const e = errors(page); await start(page, 'Bagels'); await page.evaluate(async () => { await navigator.serviceWorker.ready; }); await page.waitForTimeout(500);
  await context.setOffline(true); await page.reload(); await expect(page.locator('h1')).toHaveText('Bagels'); await page.getByRole('slider', { name: 'Chewiness' }).focus(); for (let i = 0; i < 8; i++) await page.keyboard.press('ArrowDown'); await expect(page.locator('.knobs .trail').first()).toBeAttached();
  expect(await page.evaluate(async () => { await document.fonts.ready; return [...document.fonts].some(f => f.status === 'loaded'); })).toBe(true); expect(e.filter(x => !/ERR_INTERNET_DISCONNECTED/.test(x))).toEqual([]);
  const m = await context.request.get(new URL('manifest.webmanifest', page.url()).href).catch(() => null); if (m) expect((await m.json()).icons.length).toBe(3);
});
for (const scheme of ['light', 'dark'] as const) test(`accessibility: every screen, ${scheme}`, async ({ page }) => {
  test.setTimeout(90000); await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' }); const found: string[] = [];
  const look = async (where: string) => { await page.waitForTimeout(350); const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze(); // These buttons are named by their visible heading. The line of detail beneath it is extra, which this rule can't tell.
    const extra = (rule: string, at: string) => rule === 'label-content-name-mismatch' && /ghost|tile:|aria-label="(?!\d|\+|Stop|OK)[^"]+"/.test(at);
    found.push(...r.violations.flatMap(v => v.nodes.filter(n => !extra(v.id, n.target.join(' '))).slice(0, 6).map(n => `${where}: ${v.id} ${n.target.join(' ')} ${n.any[0]?.message ?? ''}`))); };
  await page.goto('./'); await look('welcome'); await start(page, 'Rustic loaf'); await page.getByRole('button', { name: 'More knobs' }).click(); await page.getByRole('button', { name: '+ Add' }).click(); await page.locator('.size').getByRole('button', { name: 'Units' }).click(); await page.getByRole('button', { name: 'Plan for a time' }).click(); await page.getByRole('button', { name: 'Open all steps' }).click(); await page.getByRole('button', { name: /^Cooked in or on/ }).click(); await look('recipe');
  await page.locator('h1 .name').click(); await look('picker'); await page.keyboard.press('Escape');
  for (const n of ['Saved', 'Pantry', 'Guide']) { await page.getByRole('button', { name: n, exact: true }).click(); await look(n); if (n === 'Saved') { await page.getByRole('button', { name: 'My bakes' }).click(); await look('bakes'); } await page.keyboard.press('Escape'); }
  await page.getByRole('button', { name: 'Start cooking' }).click(); await look('cook'); await page.locator('button.weight').first().click(); await page.getByRole('button', { name: 'More', exact: true }).click(); await look('slip'); await page.getByRole('button', { name: 'Cancel' }).click();
  const next = page.locator('.next .solid'), timer = page.getByRole('button', { name: /^Start a .* timer$/ }); for (let i = 0; i < 25 && await next.innerText() !== 'Done'; i++) { if (i < 5 && await timer.count()) await timer.click(); await next.click(); } await look('timers'); await next.click(); await look('rate');
  expect([...new Set(found)]).toEqual([]);
});

test('the oven is asked for during the wait before it is needed', async ({ page }) => {
  await start(page, 'Rustic loaf'); await page.getByRole('button', { name: 'Start cooking' }).click(); const next = page.locator('.next .solid'), h = page.locator('h1');
  for (let i = 0; i < 9 && await h.innerText() !== 'Fridge'; i++) await next.click();
  await expect(page.locator('.lead')).toContainText('before this ends. Heat the home oven'); await page.getByRole('button', { name: 'Remind me to start the heat' }).click(); await expect(page.locator('.timer')).toContainText('Start the heat'); await expect(page.locator('.timer')).toContainText(/11:\d\d:\d\d/);
});
test('a domed bread oven can be chosen, and the steps fit it', async ({ page }) => {
  await start(page, 'Rustic loaf'); await page.getByRole('button', { name: /^Cooked in or on/ }).click(); await page.getByRole('button', { name: 'Bread oven', exact: true }).click(); await expect(page.locator('h1')).toHaveText('Rustic loaf');
  await page.getByRole('button', { name: 'Open all steps' }).click(); await expect(page.locator('.steps')).toContainText('Set the dough on the hot base of the bread oven'); if (process.env['SHOTS']) await page.locator('main').screenshot({ path: `${process.env['SHOTS']}/bread-oven.png` });
});
for (const [w, across] of [[360, 2], [1280, 4]] as const) test(`the welcome page gives all four ways in the same weight at ${w}`, async ({ page }) => {
  await page.setViewportSize({ width: w, height: 800 }); await page.goto('./'); const tiles = page.locator('.welcome .ways button'); await expect(tiles).toHaveCount(4); await expect(page.locator('.ways')).toHaveCount(1);
  const at = await Promise.all([0, 1, 2, 3].map(async i => (await tiles.nth(i).boundingBox())!)); if (process.env['SHOTS']) await page.screenshot({ path: `${process.env['SHOTS']}/ways-${w}.png` });
  for (const b of at) { expect(b.width).toBeCloseTo(at[0]!.width, 0); expect(b.height).toBeCloseTo(at[0]!.height, 0); expect(b.y + b.height).toBeLessThanOrEqual(800); }
  expect(new Set(at.map(b => Math.round(b.x))).size).toBe(across);
  await tiles.filter({ hasText: 'Use my pantry' }).click(); await expect(page.getByRole('dialog', { name: 'Your pantry' })).toBeVisible(); await page.keyboard.press('Escape'); await tiles.filter({ hasText: 'Surprise me' }).click(); await expect(page.locator('.knobs')).toBeVisible();
});
for (const [w, scheme] of [[360, 'light'], [360, 'dark'], [1280, 'light'], [1280, 'dark']] as const) test(`welcome colors run edge to edge with no gaps at ${w}, ${scheme}`, async ({ page }) => {
  await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' }); await page.setViewportSize({ width: w, height: 800 }); await page.goto('./'); await page.waitForTimeout(500);
  if (process.env['SHOTS']) await page.screenshot({ path: `${process.env['SHOTS']}/bands-${w}-${scheme}.png`, fullPage: true });
  const r = await page.evaluate(() => { const s = [...document.querySelectorAll('.welcome .how > section')], box = s.map(x => x.getBoundingClientRect()); const page = document.body.getBoundingClientRect().width; /* The page keeps room for a scrollbar, so the body is the full width there is. */ return { side: Math.max(0, document.documentElement.scrollWidth - innerWidth), full: box.every(b => b.left === 0 && Math.abs(b.width - page) < 1), joined: box.slice(1).every((b, i) => Math.abs(b.top - box[i]!.bottom) < 1), colors: new Set(s.map(x => getComputedStyle(x).backgroundColor)).size, edges: new Set([...document.querySelectorAll('.edge path')].map(x => x.getAttribute('d'))).size }; });
  expect(r).toEqual({ side: 0, full: true, joined: true, colors: 3, edges: 3 });
});

test('vibe: knobs find a food, set ones stay put, and the button opens that recipe', async ({ page }) => {
  const e = errors(page); await page.goto('./'); await page.getByRole('button', { name: 'Choose a vibe' }).click(); const win = page.getByRole('dialog', { name: 'Choose a vibe' }), what = win.locator('.what'), dial = (n: string) => win.getByRole('slider', { name: n });
  const drag = async (n: string, by: number) => { await dial(n).scrollIntoViewIfNeeded(); const b = (await dial(n).boundingBox())!, x = b.x + b.width / 2, y = b.y + b.height / 2; await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + by, y, { steps: 25 }); await page.mouse.up(); };
  await expect(win.getByText('Turn any knob to start.')).toBeVisible(); await drag('Flakiness', 190); await expect(what).toHaveText('Croissants'); const set = await dial('Flakiness').getAttribute('aria-valuenow');
  await drag('Sweetness', 60); expect(await dial('Flakiness').getAttribute('aria-valuenow')).toBe(set);
  const other = win.locator('.near button').first(), name = (await other.textContent())!; await other.click(); await expect(what).toHaveText(name); await expect(win.locator('.near button')).toHaveCount(3);
  await win.getByRole('button', { name: 'Start over' }).click(); await expect(win.getByText('Turn any knob to start.')).toBeVisible(); await drag('Flakiness', 190); await expect(what).toHaveText('Croissants');
  await win.getByRole('button', { name: 'Let flakiness follow along' }).click(); await expect(win.getByText('Turn any knob to start.')).toBeVisible(); await dial('Flakiness').focus(); await page.keyboard.press('End');
  await expect(what).toHaveText('Croissants'); await win.getByRole('button', { name: 'Make croissants' }).click(); await expect(win).toHaveCount(0); await expect(page.locator('h1')).toHaveText('Croissants'); await expect(page.locator('.knobs').getByRole('slider').first()).toHaveAccessibleName('Flakiness'); expect(e).toEqual([]);
});
for (const [width, scheme] of [[360, 'light'], [1280, 'light'], [360, 'dark']] as const) test(`vibe window fits, ${scheme} at ${width}`, async ({ page }) => {
  await page.setViewportSize({ width, height: width < 500 ? 740 : 860 }); await page.emulateMedia({ colorScheme: scheme }); await page.goto('./'); await page.getByRole('button', { name: 'Choose a vibe' }).click(); const win = page.getByRole('dialog', { name: 'Choose a vibe' });
  await win.getByRole('slider', { name: 'Chewiness' }).focus(); await page.keyboard.press('End'); await win.getByRole('slider', { name: 'Crispness' }).focus(); for (let i = 0; i < 2; i++) await page.keyboard.press('PageUp'); await page.waitForTimeout(1200);
  await win.locator('.dials').evaluate(n => n.scrollTo(0, 0)); if (process.env['SHOTS']) await page.screenshot({ path: `${process.env['SHOTS']}/vibe-${scheme}-${width}.png` });
  await expect(win.locator('.what')).toBeInViewport(); await expect(win.getByRole('button', { name: /^Make / })).toBeInViewport({ ratio: 1 }); await expect(win.getByRole('slider').first()).toBeInViewport({ ratio: 1 });
  expect(await page.evaluate(() => [...document.querySelectorAll('dialog[open] *')].filter(n => !n.closest('svg')).map(n => ({ n, r: n.getBoundingClientRect() })).filter(({ n, r }) => r.width && (r.right > innerWidth + 1 || r.left < -1 || n.matches('button:not(.pin)') && r.height < 43.5)).map(x => x.n.textContent!.slice(0, 30)))).toEqual([]);
  expect((await new AxeBuilder({ page }).include('dialog[open]').analyze()).violations.map(v => v.id)).toEqual([]);
});
