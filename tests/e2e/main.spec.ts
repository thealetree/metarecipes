import { expect, test, type Page } from '@playwright/test';

const SIZES = [[360, 780], [768, 1024], [1280, 900]] as const;
const errors = (page: Page) => { const e: string[] = []; page.on('pageerror', x => e.push(x.message)); page.on('console', m => m.type() === 'error' && e.push(m.text())); return e; };
const food = async (page: Page, name: string) => { await page.getByRole('button', { name: 'Find' }).click(); await page.getByRole('button', { name, exact: true }).click(); };
const FOODS = ['Focaccia', 'Egg noodles', 'Bagels', 'Pancakes', 'Shortcrust'];

for (const [width, height] of SIZES) test(`every food fits at ${width}`, async ({ page }) => {
  const e = errors(page);
  await page.setViewportSize({ width, height }); await page.goto('./');
  for (const f of FOODS) {
    await food(page, f);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(f);
    await page.waitForTimeout(400);
    const bad = await page.evaluate(() => { const W = document.documentElement.clientWidth, out: string[] = [];
      if (document.documentElement.scrollWidth > W) out.push('page scrolls sideways');
      for (const n of document.querySelectorAll('main *, header *')) { if (n.closest('svg')) continue; const r = n.getBoundingClientRect(); if (r.width && (r.right > W + 1 || r.left < -1)) out.push(n.tagName + ' ' + n.textContent!.slice(0, 30)); if (n.matches('button, select, summary, input[type=range]') && r.height && r.height < 43.5) out.push('small ' + n.textContent!.slice(0, 30)); }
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
  await page.goto('./'); const text = () => page.locator('.rows b').allTextContents(), was = await text();
  const b = (await page.getByRole('slider', { name: 'Airiness' }).boundingBox())!, x = b.x + 50, y = b.y + 50;
  await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + 60, y, { steps: 8 }); await page.waitForTimeout(400); expect(await text()).not.toEqual(was);
  // Four pixels are spent telling a drag from a tap.
  await page.mouse.move(x + 4, y, { steps: 8 }); await page.waitForTimeout(700); expect(await text()).toEqual(was); await page.mouse.up();
});
test('works from the keyboard, with undo and redo', async ({ page }) => {
  await page.goto('./'); const k = page.getByRole('slider', { name: 'Airiness' }), v = async () => Number(await k.getAttribute('aria-valuenow')), a = await v();
  await k.focus(); for (let i = 0; i < 6; i++) await page.keyboard.press('ArrowLeft'); await expect.poll(v).toBe(a - 6);
  await page.waitForTimeout(900); await page.getByRole('button', { name: 'Undo' }).press('Enter'); await expect.poll(v).toBe(a);
  await page.getByRole('button', { name: 'Redo' }).press('Enter'); await expect.poll(v).toBe(a - 6);
  await k.focus(); await page.keyboard.press('Enter'); await page.keyboard.type('55'); await page.keyboard.press('Enter'); await expect.poll(v).toBe(55);
});
test('a knob that runs out says why and offers a way on', async ({ page }) => {
  await page.goto('./'); const k = page.getByRole('slider', { name: 'Airiness' }); await k.focus(); await page.keyboard.press('End');
  await expect(page.locator('.stuck')).toBeVisible({ timeout: 9000 }); await page.locator('.stuck .row').first().click();
  await expect(page.locator('.stuck')).toHaveCount(0); expect(Number(await k.getAttribute('aria-valuenow'))).toBeGreaterThan(70);
});
test('a locked amount holds while a knob turns', async ({ page }) => {
  await page.goto('./'); const row = page.locator('.rows .row', { hasText: /^Water/ }); await row.click(); await page.getByRole('button', { name: 'Lock' }).click(); const w = await row.locator('b').textContent();
  const k = page.getByRole('slider', { name: 'Chewiness' }); await k.focus(); for (let i = 0; i < 5; i++) await page.keyboard.press('ArrowRight'); await page.waitForTimeout(1200); expect(await row.locator('b').textContent()).toBe(w);
});
test('heat: an open fire changes the recipe, and an unsafe pan is refused with a fix', async ({ page }) => {
  await page.goto('./'); await page.getByRole('button', { name: /^How it’s made/ }).click(); await page.getByLabel('Heat', { exact: true }).selectOption('campfire'); await expect(page.locator('.status')).toContainText('heat only comes from below');
  // Two things are wrong here: the top won't bake, and the pan can't sit on a flame.
  await page.getByRole('button', { name: 'Flip it halfway instead' }).click(); await page.getByRole('button', { name: 'Use cast iron pan' }).click(); await expect(page.locator('.status .outline')).toHaveCount(0); await page.getByRole('button', { name: 'Open all steps' }).click(); await expect(page.locator('.steps')).toContainText('carbon monoxide');
});
test('a slip while cooking updates the rest, and can be undone', async ({ page }) => {
  await page.goto('./'); await page.getByRole('button', { name: 'Start cooking' }).click(); await page.getByRole('button', { name: /^Water, 284 g/ }).click();
  for (let i = 0; i < 9; i++) await page.getByRole('button', { name: 'More', exact: true }).click(); await expect(page.locator('.choice').first()).toContainText('more all-purpose flour');
  if (process.env['SHOTS']) await page.screenshot({ path: `${process.env['SHOTS']}/slip.png`, fullPage: true });
  await page.getByRole('button', { name: 'Update the recipe' }).click(); await expect(page.getByRole('button', { name: /^Water, 329 g/ })).toBeVisible(); await expect(page.locator('.was').first()).toBeVisible();
  if (process.env['SHOTS']) await page.screenshot({ path: `${process.env['SHOTS']}/cook.png`, fullPage: true });
  await page.reload(); await expect(page.getByRole('button', { name: /^Water, 329 g/ })).toBeVisible();
  await page.getByRole('button', { name: 'Undo' }).click(); await expect(page.getByRole('button', { name: /^Water, 284 g/ })).toBeVisible();
});
for (const [scheme, width] of [['dark', 360], ['light', 1280]] as const) test(`mid-turn, ${scheme} at ${width}`, async ({ page }) => {
  await page.emulateMedia({ colorScheme: scheme }); await page.setViewportSize({ width, height: 900 }); await page.goto('./'); const b = (await page.getByRole('slider', { name: 'Chewiness' }).boundingBox())!;
  await page.mouse.move(b.x + 46, b.y + 46); await page.mouse.down(); await page.mouse.move(b.x - 14, b.y + 46, { steps: 10 }); await page.waitForTimeout(900);
  await expect(page.locator('.knob .trail').nth(1)).toBeVisible(); await expect(page.locator('.steps')).toBeVisible();
  if (process.env['SHOTS']) await page.screenshot({ path: `${process.env['SHOTS']}/turning-${width}.png`, fullPage: true }); await page.mouse.up();
});
test('with reduced motion, connected knobs change at once', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); await page.goto('./'); const k = page.getByRole('slider', { name: 'Richness' }), c = page.getByRole('slider', { name: 'Chewiness' });
  await k.focus(); for (let i = 0; i < 12; i++) await page.keyboard.press('ArrowRight'); await page.waitForTimeout(300);
  expect(await c.locator('text').textContent()).toBe(await c.getAttribute('aria-valuenow'));
});
test('surprise me always gives a recipe that works', async ({ page }) => {
  const e = errors(page); await page.goto('./');
  for (let i = 0; i < 12; i++) { await page.getByRole('button', { name: 'Surprise me' }).click(); await expect(page.getByRole('button', { name: 'Start cooking' })).toBeVisible(); }
  expect(e).toEqual([]);
});
