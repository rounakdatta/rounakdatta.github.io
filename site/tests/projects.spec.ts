// The projects page: a matrix of plates, each a small ink drawing of what its project does, with the
// project's own square logo, its name, one line, and where it lives.
import { test, expect } from '@playwright/test';

test('every project is a plate and its caption: a drawing, a square logo, its name, one line and a link, two to a row', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/projects/');
  const cells = await page.locator('.matrix .cell').evaluateAll((els) =>
    els.map((el) => {
      const art = el.querySelector('.art')?.getBoundingClientRect();
      const logo = el.querySelector('.logo')!;
      const box = logo.getBoundingClientRect();
      return {
        name: el.querySelector('h2')!.textContent!.trim(),
        x: Math.round(el.getBoundingClientRect().x),
        art: art ? art.width / art.height : 0,
        drawn: el.querySelectorAll('.art svg *').length,
        logo: [box.width, box.height],
        corners: getComputedStyle(logo).borderTopLeftRadius,
        line: el.querySelector('.line')?.textContent?.trim() ?? '',
        links: el.querySelectorAll('.links a').length,
      };
    }),
  );
  expect(cells.length).toBeGreaterThan(5);
  for (const c of cells) {
    expect(c.art, `${c.name}'s plate is 16:9`).toBeCloseTo(16 / 9, 1);
    expect(c.drawn, `${c.name}'s plate is drawn`).toBeGreaterThan(5);
    expect(c.logo, c.name).toEqual([24, 24]);
    expect(c.corners, `${c.name}'s logo is square-cornered`).toBe('0px');
    expect(c.line.length, `${c.name} has one short line`).toBeGreaterThan(0);
    expect(c.line.length, `${c.name}'s line is one line's worth`).toBeLessThan(60);
    expect(c.links, c.name).toBeGreaterThan(0);
  }
  expect(new Set(cells.map((c) => c.x)).size, 'two columns').toBe(2);
});

test('a plate acts out its project while its cell is hovered, and rests again after', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/projects/');
  const cell = page.locator('.matrix .cell').nth(3);
  await cell.scrollIntoViewIfNeeded();
  // Its arrival plays once and settles back to rest before the hand comes.
  await expect(cell.locator('.art')).not.toHaveAttribute('data-play', '', { timeout: 6000 });
  await cell.hover();
  await expect(cell.locator('.art')).toHaveAttribute('data-play', '');
  await page.mouse.move(5, 5);
  await expect(cell.locator('.art')).not.toHaveAttribute('data-play', '');
});

test.describe('asked for less motion', () => {
  test.use({ reducedMotion: 'reduce', viewport: { width: 1440, height: 900 } });

  test('every plate shows its ending, and nothing moves', async ({ page }) => {
    await page.goto('/projects/');
    const plates = page.locator('.matrix .art');
    for (const plate of await plates.all()) await expect(plate).toHaveAttribute('data-play', '');
    const moving = await page.evaluate(() => document.getAnimations().filter((a) => (a.effect as KeyframeEffect).target?.closest?.('.art')).length);
    expect(moving).toBe(0);
  });
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

  test('the matrix is one column, and a plate scrolled into view keeps its ending', async ({ page }) => {
    await page.goto('/projects/');
    const xs = await page.locator('.matrix .cell').evaluateAll((els) => new Set(els.map((e) => Math.round(e.getBoundingClientRect().x))).size);
    expect(xs).toBe(1);
    const plate = page.locator('.matrix .art').nth(2);
    await plate.scrollIntoViewIfNeeded();
    await expect(plate).toHaveAttribute('data-play', '');
    await page.waitForTimeout(3000);
    await expect(plate).toHaveAttribute('data-play', '');
  });
});
