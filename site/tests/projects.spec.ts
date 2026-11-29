// The projects page: every project's logo sits in the same rounded tile, so very different logos
// (app icons, drawings made for white paper, flat marks) read as one shelf.
import { test, expect, type Page } from '@playwright/test';
import { readWholePage } from './site';

/** Each project row's tile, as drawn: its box, its corners, its own paper, and whether its logo loaded. */
async function tiles(page: Page) {
  return page.locator('.repo').evaluateAll((rows) =>
    rows.map((row) => {
      const tile = row.querySelector<HTMLElement>('.tile');
      const img = tile?.querySelector('img');
      const box = tile?.getBoundingClientRect();
      return {
        title: row.querySelector('h2')!.firstChild!.textContent!.trim(),
        style: tile?.dataset.style,
        width: box?.width,
        height: box?.height,
        radius: tile && getComputedStyle(tile).borderTopLeftRadius,
        paper: tile && getComputedStyle(tile).backgroundColor,
        loaded: !!img && img.complete && img.naturalWidth > 0,
      };
    }),
  );
}

/** Relative luminance of a computed rgb()/color() colour, 0 (black) to 1 (white). */
function luminance(css: string) {
  const [r, g, b] = (css.match(/[\d.]+/g) ?? []).map(Number);
  const scale = css.startsWith('color(') ? 1 : 255;
  const lin = (c: number) => ((c /= scale) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

test('every project shows its logo, in a tile the same size and shape as all the others', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/projects/');
  await readWholePage(page);
  const shelf = await tiles(page);
  expect(shelf.length).toBeGreaterThan(8);
  for (const tile of shelf) {
    expect(tile.loaded, `${tile.title}'s logo`).toBe(true);
    expect([tile.width, tile.height], tile.title).toEqual([112, 112]);
    expect(tile.radius, tile.title).toBe(shelf[0].radius);
  }
});

test('a tile goes where its first link goes, the site else the code, and the keyboard and screen readers skip it', async ({ page }) => {
  await page.goto('/projects/');
  const rows = await page.locator('.repo').evaluateAll((rows) =>
    rows.map((row) => {
      const link = (label: string) => [...row.querySelectorAll<HTMLAnchorElement>('.links a')].find((a) => a.textContent!.trim() === label)?.getAttribute('href');
      const tile = row.querySelector('.tile')!;
      return {
        title: row.querySelector('h2')!.firstChild!.textContent!.trim(),
        expected: link('Website') ?? link('Code'),
        href: tile.getAttribute('href'),
        tabindex: tile.getAttribute('tabindex'),
        hidden: tile.getAttribute('aria-hidden'),
      };
    }),
  );
  expect(rows.length).toBeGreaterThan(8);
  for (const row of rows) {
    expect(row.expected, `${row.title} has a link to go to`).toBeTruthy();
    expect(row.href, row.title).toBe(row.expected);
    // The same place is one tab away in words, so the tile would only be a second stop saying nothing.
    expect([row.tabindex, row.hidden], row.title).toEqual(['-1', 'true']);
  }
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });

  test('the tile sits beside the title, and the words below run the full width', async ({ page }) => {
    await page.goto('/projects/');
    for (const row of await page.locator('.repo').all()) {
      const [tile, title, words] = await Promise.all([row.locator('.tile'), row.locator('h2'), row.locator('.repo-body')].map((l) => l.boundingBox()));
      const name = await row.locator('h2').textContent();
      // Beside: the title's middle is level with the tile's, and it starts to the tile's right.
      expect(Math.abs(title!.y + title!.height / 2 - (tile!.y + tile!.height / 2)), name!).toBeLessThan(title!.height / 2);
      expect(title!.x, name!).toBeGreaterThan(tile!.x + tile!.width);
      // Below, from the tile's left edge: an icon above the words cost every project a screen of height.
      expect(words!.y, name!).toBeGreaterThan(tile!.y + tile!.height);
      expect(Math.abs(words!.x - tile!.x), name!).toBeLessThan(1);
    }
  });
});

test.describe('at night', () => {
  test.use({ colorScheme: 'dark' });

  test('a drawing made for white paper keeps a light tile, and a mark’s tile follows the page', async ({ page }) => {
    await page.goto('/projects/');
    const shelf = await tiles(page);
    const drawings = shelf.filter((t) => t.style === 'drawing');
    const marks = shelf.filter((t) => t.style === 'mark');
    // Both kinds are on the page, or this proves nothing.
    expect(drawings.length).toBeGreaterThan(0);
    expect(marks.length).toBeGreaterThan(0);
    for (const t of drawings) expect(luminance(t.paper!), `${t.title}'s tile`).toBeGreaterThan(0.7);
    for (const t of marks) expect(luminance(t.paper!), `${t.title}'s tile`).toBeLessThan(0.05);
  });
});
