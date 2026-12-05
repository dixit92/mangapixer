import { test, expect, Page, Locator } from '@playwright/test';

import { expectFitsScreen } from './layout';
import { login, readerPrefs, routeFakeItem } from './reader-fixture';

/**
 * Reader: a page image that fails to load (1.55.0, visual audit V15). The reader used to show the browser's broken-image icon and the
 * alt text "Page" (paged and double page) - now the failed page shows its own error state: an icon, "Page N could not be loaded."
 * and Retry, which asks for that one page image again. Paged, double page and the vertical strip; keyboard and touch; on a phone the
 * state fits the screen and Retry is a 40 px target; in the strip the failed page keeps its box, so the pages below do not move.
 *
 * Same rig as the other reader specs: the SPA and sign-in are real, the item is a synthetic one answered by `page.route`
 * (`reader-fixture.ts`). One page's image request is aborted (a network error) until the test lets it through.
 */
const ID = 'e2epageerror';
const PAGE_W = 300;
const PAGE_H = 420;

test.use({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1 });

test.afterEach(async ({ page }) => {
  await page.evaluate(() => localStorage.clear()).catch(() => undefined);
});

/** Opens the synthetic archive in `mode` with page `failKey`'s image failing; returns a switch that lets it load again. */
async function openWithFailingPage(page: Page, mode: string, failKey: string): Promise<{ heal: () => void; requests: () => number }> {
  await readerPrefs(page, { upscaler: 'smooth', animation: 'none' });
  await routeFakeItem(page, { id: ID, pageCount: 6, pageWidth: PAGE_W, pageHeight: PAGE_H, readerMode: mode, spreadStarts: [] });
  let failing = true;
  let count = 0;
  // Registered after routeFakeItem, so it is asked first; `fallback` hands a healed request to the fake item's own answer.
  await page.route(`**/api/v1/items/${ID}/pages/**`, async (r) => {
    const key = decodeURIComponent(new URL(r.request().url()).pathname.split('/').pop() ?? '');
    if (key !== failKey) return r.fallback();
    count++;
    if (failing) return r.abort('failed');
    return r.fallback();
  });
  await login(page);
  await page.goto(`/reader/${ID}`);
  return { heal: () => { failing = false; }, requests: () => count };
}

function errorState(page: Page): Locator {
  return page.getByTestId('page-image-error');
}

test('paged: a page that fails shows an error state with Retry, and Retry loads it', async ({ page }) => {
  const { heal, requests } = await openWithFailingPage(page, 'PagedLtr', 'p0');
  const state = errorState(page);
  await expect(state).toBeVisible();
  await expect(state).toContainText('Page 1 could not be loaded.');
  // No broken image (and no alt text "Page") in its place.
  await expect(page.locator('.spread-row:not(.outgoing) img')).toHaveCount(0);

  const before = requests();
  heal();
  await state.getByRole('button', { name: 'Retry page 1' }).click();
  await expect(state).toHaveCount(0);
  const img = page.locator('.spread-row:not(.outgoing) img[alt="Page"]');
  await expect(img).toHaveCount(1);
  await expect.poll(() => img.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth)).toBe(PAGE_W);
  expect(requests(), 'Retry asks for the page image again').toBeGreaterThan(before);
});

test('paged: Retry is reachable with the keyboard, and the page keys still turn pages', async ({ page }) => {
  const { heal } = await openWithFailingPage(page, 'PagedLtr', 'p1');
  await expect(page.locator('.reader-toolbar .page-info')).toHaveText('1 / 6');
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('.reader-toolbar .page-info')).toHaveText('2 / 6');
  const retry = errorState(page).getByRole('button', { name: 'Retry page 2' });
  await expect(retry).toBeVisible();
  await retry.focus();
  await expect(retry).toBeFocused();
  heal();
  await page.keyboard.press('Enter');
  await expect(errorState(page)).toHaveCount(0);
  await expect(page.locator('.reader-toolbar .page-info')).toHaveText('2 / 6');
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('.reader-toolbar .page-info')).toHaveText('3 / 6');
});

test('double page: only the failed page of the spread shows the error state; its partner stays', async ({ page }) => {
  const { heal } = await openWithFailingPage(page, 'DoubleSpread', 'p1');
  const state = errorState(page);
  await expect(state).toHaveCount(1);
  await expect(state).toContainText('Page 2 could not be loaded.');
  const partner = page.locator('.spread-row:not(.outgoing) img[alt="Page"]');
  await expect(partner).toHaveCount(1);
  await expect.poll(() => partner.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth)).toBe(PAGE_W);
  // The two halves sit side by side.
  const a = (await partner.boundingBox())!;
  const b = (await state.boundingBox())!;
  expect(a.x + a.width).toBeLessThanOrEqual(b.x + 1);

  heal();
  await state.getByRole('button', { name: 'Retry page 2' }).click();
  await expect(state).toHaveCount(0);
  await expect(page.locator('.spread-row:not(.outgoing) img[alt="Page"]')).toHaveCount(2);
});

test('vertical strip: the failed page keeps its box (nothing below moves) and Retry loads it', async ({ page }) => {
  const { heal } = await openWithFailingPage(page, 'VerticalWebtoon', 'p0');
  const strip = page.locator('.reader-viewport.webtoon img.webtoon-page');
  await expect(strip).toHaveCount(6);
  const state = errorState(page);
  await expect(state).toHaveCount(1);
  await expect(state).toContainText('Page 1 could not be loaded.');
  // The page below the failed one sits where the reserved box put it.
  const failed = strip.nth(0);
  const next = strip.nth(1);
  const top = await next.evaluate((el) => el.offsetTop);
  const box = await failed.evaluate((el) => el.parentElement!.getBoundingClientRect().height);
  expect(box, 'the failed page keeps its reserved height').toBeGreaterThan(100);

  heal();
  await state.getByRole('button', { name: 'Retry page 1' }).click();
  await expect(state).toHaveCount(0);
  await expect.poll(() => failed.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth)).toBe(PAGE_W);
  expect(await next.evaluate((el) => el.offsetTop), 'the next page did not move').toBe(top);
});

/**
 * A page that fails again after Retry (1.55.0 follow-up, owner-approved): the state adds a second line ("The file may be damaged.")
 * and keeps Retry; the first failure shows no such line. The page's route aborts every time (it never heals).
 */
const FAILED_AGAIN = 'The file may be damaged.';

for (const [mode, failKey, pageNo] of [['PagedLtr', 'p0', 1], ['DoubleSpread', 'p1', 2], ['VerticalWebtoon', 'p0', 1]] as const) {
  test(`${mode}: a page that fails again after Retry adds the "may be damaged" line and keeps Retry`, async ({ page }) => {
    const { requests } = await openWithFailingPage(page, mode, failKey);
    const state = errorState(page);
    await expect(state).toHaveCount(1);
    await expect(state).toContainText(`Page ${pageNo} could not be loaded.`);
    await expect(state.getByTestId('page-image-error-hint')).toHaveCount(0);
    await expect(state).not.toContainText(FAILED_AGAIN);

    const before = requests();
    await state.getByRole('button', { name: `Retry page ${pageNo}` }).click();
    await expect.poll(() => requests(), 'Retry asked for the page again').toBeGreaterThan(before);
    const again = errorState(page);
    await expect(again).toHaveCount(1);
    await expect(again.getByTestId('page-image-error-hint')).toHaveText(FAILED_AGAIN);
    await expect(again.getByRole('button', { name: `Retry page ${pageNo}` })).toBeVisible();
  });
}

for (const width of [360, 390]) {
  test.describe(`phone ${width} px (touch)`, () => {
    test.use({ viewport: { width, height: 800 }, hasTouch: true, isMobile: true });

    for (const mode of ['PagedLtr', 'VerticalWebtoon']) {
      test(`${mode}: the error state fits the screen and Retry is a 40 px target that a tap reaches`, async ({ page }) => {
        const { heal } = await openWithFailingPage(page, mode, 'p0');
        const state = errorState(page);
        await expect(state).toBeVisible();
        const retry = state.getByRole('button', { name: 'Retry page 1' });
        await expect(retry).toBeVisible();
        const box = (await retry.boundingBox())!;
        expect(box.width, 'Retry width').toBeGreaterThanOrEqual(40);
        expect(box.height, 'Retry height').toBeGreaterThanOrEqual(40);
        // The tap lands on Retry itself (not on a page-turn zone above it).
        const hit = await page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.closest('button')?.textContent?.trim() ?? null,
          [box.x + box.width / 2, box.y + box.height / 2]);
        expect(hit).toContain('Retry');
        await expectFitsScreen(page, `the reader's failed-page state at ${width} px (${mode})`);
        heal();
        await retry.tap();
        await expect(state).toHaveCount(0);
      });

      test(`${mode}: the "failed again" state fits the screen and its Retry is still a 40 px target`, async ({ page }) => {
        await openWithFailingPage(page, mode, 'p0');
        await errorState(page).getByRole('button', { name: 'Retry page 1' }).tap();
        const state = errorState(page);
        await expect(state.getByTestId('page-image-error-hint')).toHaveText(FAILED_AGAIN);
        const box = (await state.getByRole('button', { name: 'Retry page 1' }).boundingBox())!;
        expect(box.width, 'Retry width').toBeGreaterThanOrEqual(40);
        expect(box.height, 'Retry height').toBeGreaterThanOrEqual(40);
        await expectFitsScreen(page, `the reader's "failed again" state at ${width} px (${mode})`);
      });
    }
  });
}
