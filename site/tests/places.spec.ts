// What stands behind the prints: every place in its own light, and a few drawings of what it is known
// for, standing on the prints' top edge.
import { test, expect, type Page } from '@playwright/test';
import { SCREENS, contrast } from './site';

const PRINTS = '/photos/#by-me';

/** Put a place where it is read: the line its drawings stand on, a little above the middle. */
const goTo = (page: Page, k: number) =>
  page.locator('.scene').nth(k).evaluate((scene) => window.scrollTo(0, scene.getBoundingClientRect().bottom + scrollY - innerHeight * 0.45));

/** How many of a place's drawings have really been drawn: one whose name leads nowhere has no size. */
const drawn = (page: Page, k: number) =>
  page.locator('.scene').nth(k).evaluate((scene) => {
    const all = [...scene.querySelectorAll('use')];
    return { of: all.length, there: all.filter((use) => use.getBBox().width > 1).length };
  });

for (const scheme of ['light', 'dark'] as const)
  test(`by ${scheme === 'light' ? 'day' : 'night'} each place has a light of its own, and every word can be read in it`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto(PRINTS);
    // The light as it settles, without waiting for it to.
    await page.addStyleTag({ content: '*, *::before { transition: none !important; }' });
    const lights: string[] = [];
    const places = await page.locator('.album').count();
    expect(places).toBeGreaterThan(5);
    for (let k = 0; k < places; k++) {
      await goTo(page, k);
      const id = await page.locator('.album').nth(k).getAttribute('data-album');
      await expect(page.locator('html')).toHaveAttribute('data-place', id!);
      const { sky, ground, words } = await page.evaluate(() => {
        const sheet = getComputedStyle(document.body, '::before');
        // The faintest words on the page: a print's caption, or anything set in the same ink.
        const words = getComputedStyle(document.querySelector('.strip .caption') ?? document.querySelector('footer')!).color;
        return { sky: sheet.getPropertyValue('--sky'), ground: sheet.getPropertyValue('--ground'), words };
      });
      lights.push(`${sky} ${ground}`);
      for (const light of [sky, ground]) expect(await contrast(page, words, light), id!).toBeGreaterThanOrEqual(4.5);
    }
    expect(new Set(lights).size).toBe(places);
  });

test("a place is met in its own light, and the page opens in its first one's, however tall the screen", async ({ page }) => {
  await page.goto(PRINTS);
  const [first, second] = await page.locator('.album').evaluateAll((albums) => albums.map((album) => (album as HTMLElement).dataset.album!));
  for (const height of [1800, 900]) {
    await page.setViewportSize({ width: 1080, height });
    await page.reload();
    await page.waitForTimeout(400);
    await expect(page.locator('html')).toHaveAttribute('data-place', first);
  }
  // Its drawings just up, their line still low on the screen.
  await page.locator('.scene').nth(1).evaluate((scene) => window.scrollTo(0, scene.getBoundingClientRect().bottom + scrollY - innerHeight * 0.78));
  await expect(page.locator('html')).toHaveAttribute('data-place', second);
});

for (const { name, width, height, isMobile, deviceScaleFactor } of [...SCREENS, { name: 'laptop', width: 1024, height: 720, isMobile: false, deviceScaleFactor: 1 }])
  test.describe(name, () => {
    test.use({ viewport: { width, height }, isMobile, hasTouch: isMobile, deviceScaleFactor, reducedMotion: 'reduce' });

    test("every place stands on its prints' top edge, and clear of its name", async ({ page }) => {
      await page.goto(PRINTS);
      const places = await page.locator('.album').evaluateAll((albums) =>
        albums.map((album) => {
          const box = (el: Element) => el.getBoundingClientRect();
          const name = document.createRange();
          name.selectNodeContents(album.querySelector('h3')!);
          const words = name.getBoundingClientRect();
          const things = [...album.querySelectorAll('.scene > .thing')].filter((thing) => box(thing).width);
          const on = things.filter((thing) => {
            const { left, right, top, bottom, width } = box(thing.querySelector('svg')!);
            // Where a drawing goes off into the haze there is nothing to read past.
            const share = (name: string, all: string) => (width * parseFloat(getComputedStyle(thing).getPropertyValue(name) || all)) / 100;
            return left + share('--from', '0') < words.right && left + share('--to', '100') > words.left && right > words.left && top < words.bottom && bottom > words.top;
          });
          return {
            name: album.querySelector('h3')!.textContent,
            line: box(album.querySelector('.photo-link')!).top - box(album.querySelector('.scene')!).bottom,
            tops: new Set([...album.querySelectorAll('.photo-link')].map((print) => Math.round(box(print).top))).size,
            things: things.length,
            on: on.map((thing) => thing.querySelector('use')!.getAttribute('href')),
          };
        }),
      );
      expect(places.length).toBeGreaterThan(5);
      for (const { name, line, tops, things, on } of places) {
        expect(Math.abs(line), `${name}: its line and the prints'`).toBeLessThan(1);
        expect(tops, `${name}: one line for every print`).toBe(1);
        expect(things, `${name}: what stands there`).toBeGreaterThan(0);
        expect(on, `${name}: what stands on its name`).toEqual([]);
      }
    });
  });

test('a place is only drawn once the reader is near it, and then all of it is', async ({ page }) => {
  const asked: string[] = [];
  page.on('request', (request) => request.url().endsWith('.svg') && asked.push(request.url()));
  await page.goto(PRINTS, { waitUntil: 'networkidle' });
  const files = await page.locator('.scene').evaluateAll((scenes) => scenes.map((scene) => new URL((scene as HTMLElement).dataset.drawings!, location.href).href));
  expect(new Set(files).size).toBe(files.length);
  expect(asked).toContain(files[0]);
  expect(asked).not.toContain(files.at(-1));
  for (const k of [0, files.length - 1]) {
    expect((await drawn(page, k)).of).toBeGreaterThan(3);
    await goTo(page, k);
    await expect.poll(async () => (await drawn(page, k)).there).toBeGreaterThan(3);
    const { of, there } = await drawn(page, k);
    expect(there).toBe(of);
  }
  expect(asked).toContain(files.at(-1));
  // Once each: pointing at a file for every drawing asked for it all over again.
  expect(new Set(asked).size).toBe(asked.length);
});

test('things move only in the places on the screen', async ({ page }) => {
  await page.goto(PRINTS);
  const onScreen = () =>
    page.locator('.scene').evaluateAll((scenes) => scenes.map((scene) => scene.getBoundingClientRect()).flatMap(({ top, bottom }, k) => (top < innerHeight && bottom > 0 ? [k] : [])));
  /** The places where something moves, and how many have something that could. */
  const places = () =>
    page.evaluate(() => {
      const scenes = [...document.querySelectorAll('.scene')];
      const of = (a: Animation) => scenes.findIndex((scene) => scene.contains((a.effect as KeyframeEffect).target));
      const all = document.getAnimations().filter((a) => a instanceof CSSAnimation && of(a) >= 0);
      return { moving: [...new Set(all.filter((a) => a.playState === 'running').map(of))].sort(), could: new Set(all.map(of)).size };
    });
  const all = await page.locator('.scene').count();
  // Things on the ground, on the water and on the wing: one that kept going would show at the next.
  for (const k of [0, 1, 3, 5, 0]) {
    await goTo(page, k);
    const seen = await onScreen();
    expect(seen).toContain(k);
    expect(seen.length).toBeLessThan(all / 2);
    await expect.poll(places).toEqual({ moving: seen, could: all });
  }
});

test.describe('for someone who asked for less motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('every place is there, and nothing in it moves', async ({ page }) => {
    await page.goto(PRINTS);
    for (let k = 0; k < (await page.locator('.scene').count()); k++) {
      await goTo(page, k);
      await expect.poll(async () => (await drawn(page, k)).there).toBeGreaterThan(3);
    }
    expect(await page.evaluate(() => document.getAnimations().filter((a) => a instanceof CSSAnimation && (a.effect as KeyframeEffect).target?.closest('.scene')).length)).toBe(0);
  });
});
