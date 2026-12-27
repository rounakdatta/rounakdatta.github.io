// Page weight, measured the way a phone pays for it. The preview server gzips text as Pages does, so
// what is counted here is what is sent.
import { test, expect, devices } from '@playwright/test';
import { builtPages, readWholePage } from './site';

const KB = 1024;
const MB = 1024 * KB;

/** First view is what loads before any scrolling; whole page is after reading to the end. */
const BUDGETS: [RegExp, { firstView: number; whole: number }][] = [
  // One page of maps. Before a scroll a phone loads the page (28 places, five years of days), the
  // text font, and the first three maps: Chrome fetches lazy images ~1,250px ahead, and a map is
  // ~47 KB at the size a phone draws it. The handwriting waits until the calendar comes near.
  [/^\/fitness\/$/, { firstView: 420 * KB, whole: 4 * MB }],
  // The page opens on the polaroids: a phone's first view is the first 14 to 18 of the 33 (Chrome's
  // lazy reach on 4G), 25-50 KB each at the size a phone draws them, and the fonts: 507 KB once the
  // Lyric photo moved up into it (Nov 2026). As much as the prints alone were allowed. The prints of
  // the other set cost nothing here.
  [/^\/photos\/$/, { firstView: 550 * KB, whole: 1.5 * MB }],
  // Opened on the prints instead, Chrome's lazy reach takes in the first four albums' opening two
  // prints each (an album is about 590px tall on a phone): 1,075 KB with the fonts once the trips
  // of 2025-26 hung in visiting order (Nov 2026). Most prints are ~100 KB on a phone, a busy one 265 KB.
  // The places behind them come to 63 KB for the first three, and 1,127 KB in all (Dec 2026).
  [/^\/photos\/#by-me$/, { firstView: 1200 * KB, whole: 3 * MB }],
  // A note may open with a photo across the column: one AVIF of 150–170 KB, plus the fonts.
  [/^\/notes\/.+/, { firstView: 400 * KB, whole: 3 * MB }],
  [/./, { firstView: 250 * KB, whole: 1 * MB }],
];

// A phone in every respect, screen included: the project's desktop profile kept a 1920px screen
// behind the 390px window, and Chrome fetched a note's first photo at desktop size before
// fetching it again at phone size (874 KB where a phone pays 341 KB).
test.use({
  viewport: { width: 390, height: 844 },
  screen: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
  deviceScaleFactor: 2,
  userAgent: devices['Pixel 7'].userAgent,
});

// The photos page opens on one of two sets, each paid for in its own way.
for (const path of [...builtPages().map(([path]) => path), '/photos/#by-me']) {
  const budget = BUDGETS.find(([pattern]) => pattern.test(path))![1];

  test(`${path} stays within its weight budget on a phone`, async ({ page }) => {
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Network.enable');
    await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
    let bytes = 0;
    const offsite: string[] = [];
    const urls = new Map<string, string>();
    const sizes = new Map<string, number>();
    cdp.on('Network.loadingFinished', (e) => {
      bytes += e.encodedDataLength;
      sizes.set(e.requestId, e.encodedDataLength);
    });
    cdp.on('Network.requestWillBeSent', (e) => {
      urls.set(e.requestId, e.request.url);
      if (!e.request.url.startsWith('http://127.0.0.1') && !e.request.url.startsWith('data:')) offsite.push(e.request.url);
    });

    await page.goto(path, { waitUntil: 'networkidle' });
    // What loads before a scroll depends on the connection Chrome believes it has (playwright.config.ts).
    // Check the premise, so a wrong browser fails here and not as a page that seems heavy.
    expect(await page.evaluate(() => (navigator as { connection?: { effectiveType?: string } }).connection?.effectiveType), 'the test browser should believe it is on 4G').toBe('4g');
    const firstView = bytes;
    // When a page is over, say what made it heavy rather than just by how much.
    const heaviest = [...sizes].sort((a, b) => b[1] - a[1]).slice(0, 4)
      .map(([id, n]) => `${Math.round(n / KB)} KB ${urls.get(id)?.split('/').pop()?.slice(0, 50)}`).join(', ');
    await readWholePage(page);
    const whole = bytes;

    const kb = (n: number) => `${Math.round(n / KB)} KB`;
    expect(firstView, `first view ${kb(firstView)}: ${heaviest}`).toBeLessThanOrEqual(budget.firstView);
    expect(whole, `whole page ${kb(whole)}`).toBeLessThanOrEqual(budget.whole);
    // Fonts, maps and scripts are all self-hosted: a third-party request is a regression, and a privacy leak.
    expect(offsite, 'requests to other sites').toEqual([]);
  });
}
