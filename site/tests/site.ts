// What the tests know about the built site: which pages exist, and the screens they must work on.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import type { Page } from '@playwright/test';

export const DIST = join(import.meta.dirname, '..', 'dist');
export const SITE = 'https://rounak.taptappers.club';

/** Every built page as [url path, html], excluding redirect stubs (they have no content of their own). */
export function builtPages(): [string, string][] {
  const out: [string, string][] = [];
  const walk = (dir: string) => {
    for (const name of readdirSync(dir)) {
      const full = join(dir, name);
      if (statSync(full).isDirectory()) walk(full);
      else if (name.endsWith('.html')) {
        const html = readFileSync(full, 'utf8');
        if (/http-equiv="refresh"/i.test(html)) continue;
        const rel = relative(DIST, full).split(sep).join('/');
        const path = rel === 'index.html' ? '/' : rel.endsWith('/index.html') ? `/${rel.slice(0, -'index.html'.length)}` : `/${rel}`;
        out.push([path, html]);
      }
    }
  };
  walk(DIST);
  return out.sort(([a], [b]) => a.localeCompare(b));
}

/** The screens every page is held to: two phones, a phone on its side, and a desktop. */
export const SCREENS = [
  { name: 'phone-320', width: 320, height: 640, isMobile: true, deviceScaleFactor: 2 },
  { name: 'phone-390', width: 390, height: 844, isMobile: true, deviceScaleFactor: 2 },
  { name: 'phone-landscape', width: 844, height: 390, isMobile: true, deviceScaleFactor: 2 },
  { name: 'desktop', width: 1440, height: 900, isMobile: false, deviceScaleFactor: 1 },
] as const;

/** Read the page top to bottom a screen at a time, so lazy content loads the way it would for a person. */
export async function readWholePage(page: Page) {
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  const step = page.viewportSize()!.height * 0.8;
  for (let y = 0; y < height; y += step) {
    await page.evaluate((top) => window.scrollTo(0, top), y);
    await page.waitForTimeout(150);
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForLoadState('networkidle');
  // A lazy image that never started loading never decodes either, so each wait is capped.
  await page.evaluate(() =>
    Promise.all([...document.images].map((img) => Promise.race([img.decode().catch(() => {}), new Promise((r) => setTimeout(r, 2500))]))));
}

/** How bright a colour is, as contrast is measured. Painted in the page, so any colour the browser knows will do. */
const luminance = (page: Page, colour: string) =>
  page.evaluate((colour) => {
    const paint = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
    paint.fillStyle = colour;
    paint.fillRect(0, 0, 1, 1);
    const [r, g, b] = [...paint.getImageData(0, 0, 1, 1).data].map((v) => v / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }, colour);

/** The contrast between two colours: 1 for the same one, 21 for black on white. */
export async function contrast(page: Page, a: string, b: string) {
  const [dark, bright] = [await luminance(page, a), await luminance(page, b)].sort((x, y) => x - y);
  return (bright + 0.05) / (dark + 0.05);
}

/** Pull every URL a page refers to: links, sources, srcsets and the preview image. */
export function referencedUrls(html: string): string[] {
  const urls: string[] = [];
  for (const m of html.matchAll(/\s(?:href|src|poster)="([^"]*)"/g)) urls.push(m[1]);
  for (const m of html.matchAll(/\ssrcset="([^"]*)"/g))
    for (const part of m[1].split(',')) urls.push(part.trim().split(/\s+/)[0]);
  for (const m of html.matchAll(/<meta[^>]+property="og:image"[^>]+content="([^"]*)"/g)) urls.push(m[1]);
  return urls.map((u) => u.replaceAll('&amp;', '&')).filter(Boolean);
}
