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
  await page.mouse.move(x + 4, y, { steps: 8 }); await page.waitForTimeout(700); expect(await text()).toEqual(was); await page.mouse.up();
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
test('a knob stops at its limit, says what is past it, and the next push goes through', async ({ page }) => {
  const e = errors(page); await start(page, 'Egg noodles'); await page.getByRole('button', { name: 'More knobs' }).click();
  const k = page.getByRole('slider', { name: 'Crispness' }), h = page.locator('h1'), card = page.locator('.beyond'), v = async () => Number(await k.getAttribute('aria-valuenow'));
  const push = async (dy: number, up = true) => { const b = (await k.boundingBox())!; await page.mouse.move(b.x + 46, b.y + 46); await page.mouse.down(); await page.mouse.move(b.x + 46, b.y + 46 + dy, { steps: 10 }); await page.waitForTimeout(500); if (up) await page.mouse.up(); return b; };
  await k.scrollIntoViewIfNeeded(); await push(-90); await expect(card).toContainText('Keep turning for crackers'); await expect(card).toContainText('Baked in a home oven, not boiled'); await expect(h).toHaveText('Egg noodles'); expect(await v()).toBe(0);
  if (process.env['SHOTS']) await page.screenshot({ path: `${process.env['SHOTS']}/doorway-1280.png` });
  // Through, and back out again without letting go.
  const b = await push(-30, false); await expect(h).toHaveText('Crackers'); await expect(card).toHaveCount(0); expect(await v()).toBeGreaterThan(50);
  await page.mouse.move(b.x + 46, b.y + 44, { steps: 8 }); await page.waitForTimeout(300); await expect(h).toHaveText('Egg noodles'); expect(await v()).toBe(0); await page.mouse.up();
  // Through for good, then undone.
  await push(-30); await expect(h).toHaveText('Crackers'); await expect(page.getByRole('status')).toContainText('That made it crackers'); await page.getByRole('button', { name: 'Undo' }).click(); await expect(h).toHaveText('Egg noodles');
  // The card itself is a button, and clicking away puts it down.
  await push(-40); await card.getByRole('button').click(); await expect(h).toHaveText('Crackers'); await page.getByRole('button', { name: 'Undo' }).click(); await push(-40); await page.locator('h2').first().click(); await expect(card).toHaveCount(0); expect(e).toEqual([]);
});
test('doorways work from the keyboard and fit a phone', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 }); await start(page, 'Egg noodles'); const k = page.getByRole('slider', { name: 'Thickness' }), card = page.locator('.beyond');
  await k.focus(); await page.keyboard.press('End'); await expect(card).toContainText('Keep turning for'); const r = (await card.boundingBox())!; expect(r.x).toBeGreaterThanOrEqual(8); expect(r.x + r.width).toBeLessThanOrEqual(352); expect(r.y).toBeGreaterThanOrEqual(0); expect(r.y + r.height).toBeLessThanOrEqual(780);
  if (process.env['SHOTS']) { await page.waitForTimeout(300); await page.screenshot({ path: `${process.env['SHOTS']}/doorway-360.png` }); }
  await page.waitForTimeout(900); await page.keyboard.press('ArrowUp'); await expect(page.locator('h1')).not.toHaveText('Egg noodles'); await expect(k).toBeFocused();
});
test('noodles can go in an oven', async ({ page }) => {
  await start(page, 'Egg noodles'); await page.getByRole('button', { name: /^Cooking: Boiled/ }).click();
  if (process.env['SHOTS']) { await page.waitForTimeout(300); await page.locator('section[aria-label="Heat and tools"]').screenshot({ path: `${process.env['SHOTS']}/cooking.png` }); }
  await page.getByRole('button', { name: 'Baked', exact: true }).click(); await expect(page.locator('h1')).toHaveText('Crackers'); await expect(page.getByRole('button', { name: 'Start cooking' })).toBeVisible(); await page.getByRole('button', { name: 'Undo' }).click();
  await page.getByRole('button', { name: /^Heat under the pot/ }).click(); await page.getByRole('button', { name: 'Convection oven', exact: true }).click(); await expect(page.locator('h1')).toHaveText('Crackers'); await expect(page.getByRole('button', { name: 'Heat: Convection oven' })).toBeVisible();
});
test('a locked amount holds while a knob turns', async ({ page }) => {
  await start(page); const row = page.locator('.rows .row', { hasText: /^Water/ }); await row.click(); await page.getByRole('button', { name: 'Lock' }).click(); const w = await row.locator('b').textContent();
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
  await page.getByRole('button', { name: 'Tangy' }).click(); await expect(page.getByRole('button', { name: 'Rustic loaf' })).toBeVisible(); await expect(page.getByRole('button', { name: 'Pancakes', exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Rustic loaf' }).click(); await expect(page.locator('.knobs')).toBeVisible();
  await page.goBack(); await page.getByRole('button', { name: 'Back to my rustic loaf' }).click(); await expect(page.locator('h1')).toHaveText('Rustic loaf'); expect(e).toEqual([]);
});
test('the name opens every food as a picture', async ({ page }) => {
  await start(page); await page.locator('h1 .name').click(); await expect(page.locator('dialog .card')).toHaveCount(37);
  expect(await page.locator('dialog .card .art g').count()).toBeGreaterThanOrEqual(37);
  if (process.env['SHOTS']) for (const [w, h] of [[360, 780], [1280, 900]] as const) { await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(400); await page.screenshot({ path: `${process.env['SHOTS']}/picker-${w}.png` }); }
  if (process.env['SHOTS']) { await page.addStyleTag({ content: 'dialog{height:3400px!important;position:absolute!important}' }); await page.setViewportSize({ width: 1280, height: 3400 }); await page.waitForTimeout(300); await page.screenshot({ path: `${process.env['SHOTS']}/gallery.png` }); }
  await page.keyboard.press('Escape'); await expect(page.locator('dialog .card')).toHaveCount(0); await expect(page.locator('h1')).toHaveText('Focaccia');
});
test('blending slides from one food to another, and the name follows', async ({ page }) => {
  const e = errors(page); await start(page); await page.getByRole('button', { name: 'Blend with another food' }).click(); await page.getByRole('button', { name: 'Brioche', exact: true }).click();
  const s = page.getByRole('slider', { name: /^Blend from/ }), h = page.locator('h1'); await expect(page.locator('.hero > p')).toContainText('halfway');
  if (process.env['SHOTS']) { await page.waitForTimeout(600); await page.screenshot({ path: `${process.env['SHOTS']}/blend.png`, fullPage: true }); }
  await s.fill('10'); await expect(h).toHaveText('Focaccia'); await expect(page.locator('.hero > p')).toContainText('hint of brioche');
  await s.fill('30'); await expect(page.locator('.hero > p')).toContainText('drifting toward brioche');
  await s.fill('100'); await expect(h).toHaveText('Brioche'); await page.waitForTimeout(500); await expect(page.locator('.rows b').nth(1)).not.toHaveText('');
  for (let v = 0; v <= 100; v += 10) { await s.fill(String(v)); await expect(page.locator('.status .outline')).toHaveCount(0); } expect(e).toEqual([]);
});
test('knobs alone can steer it into another food', async ({ page }) => {
  await start(page, 'Pancakes'); const k = page.getByRole('slider', { name: 'Thickness' }); await k.focus(); await page.keyboard.press('Home'); await expect(page.locator('h1')).toHaveText('Crêpes', { timeout: 6000 });
});
test('oven, vessel and size are in plain sight, and change the recipe', async ({ page }) => {
  await start(page); const thick = page.locator('.row', { hasText: /^Thickness/ }).locator('b'), was = await thick.textContent();
  await page.getByRole('button', { name: /^Size:/ }).click(); await page.getByRole('button', { name: 'Large', exact: true }).click(); await expect(thick).not.toHaveText(was!);
  await page.getByRole('button', { name: /^Cooked in or on:/ }).click(); await expect(page.locator('.shelf button')).toHaveCount(21);
  if (process.env['SHOTS']) { await page.waitForTimeout(300); await page.locator('section[aria-label="Heat and tools"]').screenshot({ path: `${process.env['SHOTS']}/vessels.png` }); }
  await page.getByRole('button', { name: 'Cast iron pan', exact: true }).click(); await page.getByRole('button', { name: /^Heat:/ }).click();
  if (process.env['SHOTS']) { await page.waitForTimeout(300); await page.locator('section[aria-label="Heat and tools"]').screenshot({ path: `${process.env['SHOTS']}/heat.png` }); }
  await page.getByRole('button', { name: 'Convection oven', exact: true }).click(); await page.getByRole('button', { name: 'Open all steps' }).click(); await expect(page.locator('.steps')).toContainText(/convection oven/i);
  const box = async (n: string) => (await page.locator(`section[aria-label="${n}"]`).boundingBox())!; const a = await box('What’s in it'), b = await box('Heat and tools'), c = await box('Recipe');
  expect(a.y + a.height).toBeLessThanOrEqual(b.y + 1); expect(b.y + b.height).toBeLessThanOrEqual(c.y + 1); await expect(page.locator('body')).not.toContainText('Contains wheat');
});
for (const width of [360, 1280]) test(`timeline parts lift and explain themselves at ${width}`, async ({ page }) => {
  await page.setViewportSize({ width, height: 900 }); await start(page); const seg = page.locator('.seg'), n = await seg.count(); await seg.first().scrollIntoViewIfNeeded();
  for (let i = 0; i < n; i++) { await seg.nth(i).hover(); await expect(page.locator('.seg.up')).toHaveCount(1); await page.waitForTimeout(260); const t = (await page.locator('.tip').boundingBox())!; expect(t.x).toBeGreaterThanOrEqual(0); expect(t.x + t.width).toBeLessThanOrEqual(width);
    expect(await seg.nth(i).locator('i').evaluate(x => new DOMMatrix(getComputedStyle(x).transform).m42)).toBeLessThan(-5); }
  const rise = page.getByRole('button', { name: /^First rise, / }); await rise.click(); const was = await rise.getAttribute('aria-label'); await page.locator('.tip input').fill('700'); await expect(rise).not.toHaveAttribute('aria-label', was!);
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
  const was = await v('Airiness'); await pin('airiness').click(); await expect(pin('airiness')).toHaveAttribute('aria-pressed', 'true'); await expect(page.getByRole('status')).toContainText(`Airiness is pinned at ${was}`);
  // Another knob, dragged by mouse, with the pin checked on the way as well as at the end.
  const b = (await page.getByRole('slider', { name: 'Browning' }).boundingBox())!; await page.mouse.move(b.x + 46, b.y + 46); await page.mouse.down();
  for (const d of [20, 40, 60]) { await page.mouse.move(b.x + 46, b.y + 46 + d, { steps: 5 }); await page.waitForTimeout(250); expect(Math.abs(await v('Airiness') - was)).toBeLessThanOrEqual(2); }
  await page.mouse.up(); await page.waitForTimeout(500);
  // Then an ingredient that would normally change it.
  await page.getByRole('button', { name: '+ Add' }).click(); await page.getByRole('button', { name: 'Butter', exact: true }).click(); await page.waitForTimeout(600); expect(Math.abs(await v('Airiness') - was)).toBeLessThanOrEqual(2);
  if (process.env['SHOTS']) for (const w of [360, 1280]) { await page.setViewportSize({ width: w, height: 900 }); await page.mouse.move(2, 2); await page.waitForTimeout(400); await page.screenshot({ path: `${process.env['SHOTS']}/pin-${w}.png` }); }
  await page.reload(); await expect(pin('airiness')).toHaveAttribute('aria-pressed', 'true');
  // Asking the pinned knob for more than it can give keeps the goal in view.
  await page.getByRole('slider', { name: 'Airiness' }).focus(); await page.keyboard.press('End'); await expect(page.locator('.beyond')).toBeVisible({ timeout: 9000 }); expect(await v('Airiness')).toBeGreaterThan(was);
  await pin('chewiness').click(); await expect(pin('airiness')).toHaveAttribute('aria-pressed', 'false'); await pin('chewiness').click(); await expect(page.locator('.pin[aria-pressed=true]')).toHaveCount(0); expect(e).toEqual([]);
});
