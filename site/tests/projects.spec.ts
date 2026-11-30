// The projects page: a matrix of projects, each a square logo, its name, one line, and where to find it.
import { test, expect } from '@playwright/test';

test('every project is a cell: a square logo, its name, one line and a link, two to a row', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/projects/');
  const cells = await page.locator('.matrix .cell').evaluateAll((els) =>
    els.map((el) => {
      const logo = el.querySelector('.logo')!.getBoundingClientRect();
      return {
        name: el.querySelector('h2')!.textContent!.trim(),
        x: Math.round(el.getBoundingClientRect().x),
        logo: [logo.width, logo.height],
        corners: getComputedStyle(el.querySelector('.logo')!).borderTopLeftRadius,
        line: el.querySelector('.line')?.textContent?.trim() ?? '',
        links: el.querySelectorAll('.links a').length,
      };
    }),
  );
  expect(cells.length).toBeGreaterThan(5);
  for (const c of cells) {
    expect(c.logo, c.name).toEqual([56, 56]);
    expect(c.corners, `${c.name}'s logo is square-cornered`).toBe('0px');
    expect(c.line.length, `${c.name} has one short line`).toBeGreaterThan(0);
    expect(c.line.length, `${c.name}'s line is one line's worth`).toBeLessThan(60);
    expect(c.links, c.name).toBeGreaterThan(0);
  }
  expect(new Set(cells.map((c) => c.x)).size, 'two columns').toBe(2);
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

  test('the matrix is one column', async ({ page }) => {
    await page.goto('/projects/');
    const xs = await page.locator('.matrix .cell').evaluateAll((els) => new Set(els.map((e) => Math.round(e.getBoundingClientRect().x))).size);
    expect(xs).toBe(1);
  });
});
