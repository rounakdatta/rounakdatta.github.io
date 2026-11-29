// The projects page: every project's logo sits in the same rounded tile, so very different logos
// (app icons, drawings made for white paper, flat marks) read as one shelf.
import { test, expect, type Page } from '@playwright/test';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import { DIST, readWholePage } from './site';

const LOGOS = join(import.meta.dirname, '..', 'src', 'assets', 'images', 'projects');

/** The source file a built logo was made from: `homelab_logo.DUlx….webp` came from `homelab_logo.png`. */
function sourceOf(builtUrl: string) {
  const built = builtUrl.split('/').pop()!;
  const found = readdirSync(LOGOS).filter((name) => built.startsWith(`${name.slice(0, name.lastIndexOf('.'))}.`));
  // Two sources with one name would make this a guess that differs by machine.
  if (found.length !== 1) throw new Error(`${found.length} sources for ${built}: ${found.join(', ')}`);
  return join(LOGOS, found[0]);
}

/** Each project row's tile, as drawn: its kind, box, corners, paper, and the logo it loaded. */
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
        src: img?.currentSrc,
        natural: img && img.complete ? [img.naturalWidth, img.naturalHeight] : [0, 0],
        fit: img && getComputedStyle(img).objectFit,
        // Where the picture itself is drawn in the tile: inside the img's padding, fitted whole (contain).
        drawn: (() => {
          if (!tile || !img || !img.naturalWidth) return null;
          const t = tile.getBoundingClientRect(), b = img.getBoundingClientRect(), s = getComputedStyle(img);
          const x = b.x - t.x + parseFloat(s.paddingLeft), y = b.y - t.y + parseFloat(s.paddingTop);
          const w = b.width - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight);
          const h = b.height - parseFloat(s.paddingTop) - parseFloat(s.paddingBottom);
          const scale = Math.min(w / img.naturalWidth, h / img.naturalHeight);
          const dw = img.naturalWidth * scale, dh = img.naturalHeight * scale;
          return { x: x + (w - dw) / 2, y: y + (h - dh) / 2, w: dw, h: dh };
        })(),
      };
    }),
  );
}

/** A computed colour's channels: rgb(), rgba() or color(srgb …), with alpha (1 when not given). */
function channels(css: string) {
  const n = (css.match(/[\d.]+/g) ?? []).map(Number);
  const scale = css.startsWith('color(') ? 1 : 255;
  return { r: n[0] / scale, g: n[1] / scale, b: n[2] / scale, alpha: n[3] ?? 1 };
}

/** Relative luminance, 0 (black) to 1 (white). */
function luminance(css: string) {
  const { r, g, b } = channels(css);
  const lin = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

/** A tile as it was drawn on screen, in CSS pixels, so boxes measured in CSS pixels land on the right pixels. */
async function photograph(page: Page, selector: string, i: number) {
  const shot = await page.locator(`${selector} >> nth=${i}`).screenshot({ scale: 'css' });
  const { data, info } = await sharp(shot).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  return { width: info.width, height: info.height, px: (x: number, y: number) => { const at = (y * info.width + x) * info.channels; return [data[at], data[at + 1], data[at + 2]]; } };
}

/**
 * The shelf as drawn on this screen, checked tile by tile: the same size and shape as every other tile, cut
 * round, the logo whole (in the file and on screen) and visible. Returns how much of each tile is its logo.
 */
async function shelfHolds(page: Page, size: number) {
  await page.goto('/projects/');
  await readWholePage(page);
  const shelf = await tiles(page);
  expect(shelf.length).toBeGreaterThan(8);
  const around = channels(await page.evaluate(() => getComputedStyle(document.body).backgroundColor));
  const shares = new Map<string, number>();
  for (const [i, t] of shelf.entries()) {
    expect(t.natural[0], `${t.title}'s logo loaded`).toBeGreaterThan(0);
    expect([t.width, t.height], t.title).toEqual([size, size]);
    // An app icon's own corners are 23-24%: a squarer tile would show their transparent corners.
    expect(t.radius, t.title).toBe('25%');
    // Nothing is cut to fit, neither in the file nor on screen: an icon fills its tile (it is square), and
    // everything else is fitted whole. (A non-square drawing was once cropped square, losing the homelab
    // whale's tail; `cover` in the CSS would do the same to the picture without touching the file.)
    expect(t.fit, `${t.title} is fitted ${t.style === 'icon' ? 'edge to edge' : 'whole'}`).toBe(t.style === 'icon' ? 'cover' : 'contain');
    // The file suits the style it was given: an icon is square (anything else would be cropped to fill),
    // a mark is an SVG, and an SVG that restyles itself for the night is a mark (on a drawing's light tile
    // its night ink would be light on light).
    const svg = /\.svg(\?|$)/.test(t.src!);
    if (t.style === 'icon') expect(t.natural[0], `${t.title}, an icon, is square`).toBe(t.natural[1]);
    if (t.style === 'mark') expect(svg, `${t.title}, a mark, is an SVG`).toBe(true);
    if (svg && /prefers-color-scheme/.test(readFileSync(join(DIST, new URL(t.src!).pathname), 'utf8')))
      expect(t.style, `${t.title} restyles itself for the night`).toBe('mark');
    if (!svg) {
      const { width, height } = await sharp(sourceOf(t.src!)).metadata();
      expect(t.natural[0] / t.natural[1], `${t.title}'s logo keeps its shape`).toBeCloseTo(width! / height!, 1);
    }
    const shot = await photograph(page, '.repo .tile', i);
    // Cut round: outside the corners' curve, the page shows, even where a square icon fills the tile.
    for (const [x, y] of [[1, 1], [shot.width - 2, 1], [1, shot.height - 2], [shot.width - 2, shot.height - 2]]) {
      const px = shot.px(x, y);
      expect(Math.max(...px.map((c, k) => Math.abs(c - [around.r, around.g, around.b][k] * 255))), `${t.title}'s corner at ${x},${y} is the page`).toBeLessThanOrEqual(8);
    }
    // Seen: part of the tile, away from its rim (corners and hairline), is not the tile's bare paper. A logo
    // that failed to show (hidden, transparent, never painted, or dark on a dark tile) leaves only paper.
    const paper = channels(t.paper!), P = [paper.r * 255, paper.g * 255, paper.b * 255];
    const rim = Math.round((size * 8) / 112);
    let drawn = 0, all = 0;
    for (let y = rim; y < shot.height - rim; y++)
      for (let x = rim; x < shot.width - rim; x++, all++) if (shot.px(x, y).some((c, k) => Math.abs(c - P[k]) > 30)) drawn++;
    expect(drawn / all, `${t.title}: part of its tile is the logo`).toBeGreaterThan(0.03);
    shares.set(t.title, drawn / all);
  }
  return shares;
}

test('every logo shows whole and can be seen, in a tile the same size and shape as all the others', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await shelfHolds(page, 112);
});

test('a tile goes where the first link goes, the site else the code, and the keyboard and screen readers skip it', async ({ page }) => {
  await page.goto('/projects/');
  const rows = await page.locator('.repo').evaluateAll((rows) =>
    rows.map((row) => {
      const link = (label: string) => [...row.querySelectorAll<HTMLAnchorElement>('.links a')].find((a) => a.textContent!.trim() === label)?.getAttribute('href');
      const tile = row.querySelector('.tile')!;
      return {
        title: row.querySelector('h2')!.firstChild!.textContent!.trim(),
        expected: link('Website') ?? link('Code') ?? null,
        tag: tile.tagName,
        href: tile.getAttribute('href'),
        tabindex: tile.getAttribute('tabindex'),
        hidden: tile.getAttribute('aria-hidden'),
      };
    }),
  );
  expect(rows.length).toBeGreaterThan(8);
  for (const row of rows) {
    // A project with nowhere to go keeps a tile that goes nowhere either.
    expect([row.tag, row.href], row.title).toEqual(row.expected ? ['A', row.expected] : ['SPAN', null]);
    // The same place is one tab away in words, so the tile would only be a second stop saying nothing.
    expect(row.hidden, row.title).toBe('true');
    if (row.expected) expect(row.tabindex, row.title).toBe('-1');
  }
});

test('a drawing made on white paper shows no white box inside its tile', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/projects/');
  await readWholePage(page);
  const drawings = (await tiles(page)).filter((t) => t.style === 'drawing');
  // Whether the file the browser drew is opaque: having an alpha channel is not the same as using it, and a
  // build that flattened transparency (to black, say) would leave a box the source never had.
  const opaque = await Promise.all(drawings.map(async (t) => (await sharp(join(DIST, new URL(t.src!).pathname)).stats()).isOpaque));
  // At least one must have a backdrop of its own (dotfiles does), or the backdrop check proves nothing.
  expect(opaque, 'a drawing with a backdrop of its own').toContain(true);
  for (const [i, t] of drawings.entries()) {
    // By day too the tile is paper: a dark tile would hide the multiplied drawing and pass the checks below.
    expect(luminance(t.paper!), `${t.title}'s tile is paper-light by day`).toBeGreaterThan(0.7);
    const shot = await photograph(page, '.tile[data-style="drawing"]', i);
    const paper = channels(t.paper!), P = [paper.r * 255, paper.g * 255, paper.b * 255];
    const { x, y, w, h } = t.drawn!;
    let lighter = 0;
    const colours = new Map<string, number>();
    for (let row = Math.ceil(y) + 2; row < Math.floor(y + h) - 2; row++)
      for (let col = Math.ceil(x) + 2; col < Math.floor(x + w) - 2; col++) {
        const px = shot.px(col, row);
        if (px.some((c, k) => c > P[k] + 3)) lighter++;
        const key = px.map((c) => c >> 2).join();
        colours.set(key, (colours.get(key) ?? 0) + 1);
      }
    // Multiplied onto the tile, nothing in a drawing can be lighter than the tile's paper: its white becomes
    // the paper. Pasted on top instead, a white backdrop is lighter everywhere it shows.
    expect(lighter, `${t.title}: pixels lighter than the tile's paper`).toBe(0);
    // A drawing with a backdrop of its own: that backdrop becomes the paper exactly, so the paper is what most
    // of the picture is. A grey backdrop (dotfiles' JPEG before its levels were lifted) multiplied to a darker
    // box. (A transparent drawing has no backdrop to test, and may well be mostly ink; that it shows at all is
    // the test above.)
    if (opaque[i]) {
      const commonest = [...colours].sort((a, b) => b[1] - a[1])[0][0].split(',').map(Number);
      expect(Math.max(...commonest.map((c, k) => Math.abs(c - (P[k] >> 2)))), `${t.title}: its backdrop is the tile's paper`).toBeLessThanOrEqual(1);
    }
  }
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });

  test('every logo shows whole and can be seen, in the same smaller tile', async ({ page }) => {
    await shelfHolds(page, 52);
  });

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

  // A dark icon that is fine on daylight paper can vanish into a dark tile; a mark whose night styles stop
  // applying keeps its daylight colours, and loses the parts drawn in ink (gsecs its line, CorrectLy its text).
  test('every logo can still be seen, and a mark shows as much of itself as by day', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.emulateMedia({ colorScheme: 'light' });
    const day = await shelfHolds(page, 112);
    await page.emulateMedia({ colorScheme: 'dark' });
    const night = await shelfHolds(page, 112);
    const marks = (await tiles(page)).filter((t) => t.style === 'mark');
    expect(marks.length).toBeGreaterThan(0);
    // Both ways: a mark that loses its ink by day (and keeps it at night) is as broken as the reverse.
    for (const { title } of marks) {
      const [d, n] = [day.get(title)!, night.get(title)!];
      expect(Math.min(d, n) / Math.max(d, n), `${title} at night against by day`).toBeGreaterThan(0.8);
    }
  });

  test('a drawing made for white paper keeps a light tile, and a mark’s tile follows the page', async ({ page }) => {
    await page.goto('/projects/');
    const shelf = await tiles(page);
    const drawings = shelf.filter((t) => t.style === 'drawing');
    const marks = shelf.filter((t) => t.style === 'mark');
    // Both kinds are on the page, or this proves nothing.
    expect(drawings.length).toBeGreaterThan(0);
    expect(marks.length).toBeGreaterThan(0);
    for (const t of [...drawings, ...marks]) expect(channels(t.paper!).alpha, `${t.title}'s tile has paper`).toBe(1);
    for (const t of drawings) expect(luminance(t.paper!), `${t.title}'s tile`).toBeGreaterThan(0.7);
    for (const t of marks) expect(luminance(t.paper!), `${t.title}'s tile`).toBeLessThan(0.05);
  });
});
