import { fileURLToPath } from 'node:url';
import { expect, test, type Page } from '@playwright/test';
import type * as RtlLensApi from 'rtl-lens';

declare const RtlLens: typeof RtlLensApi;

const bundle = fileURLToPath(import.meta.resolve('rtl-lens/global'));

async function load(page: Page, body: string, head = ''): Promise<void> {
  await page.setContent(
    `<!doctype html><html><head>${head}</head><body>${body}</body></html>`,
  );
  await page.addScriptTag({ path: bundle });
}

const runAudit = (page: Page, options: RtlLensApi.AuditOptions = {}) =>
  page.evaluate((auditOptions) => {
    const { issues, unreadableStylesheets } = RtlLens.audit(document, auditOptions);
    return {
      unreadableStylesheets,
      issues: issues.map(({ elements, ...issue }) => ({
        ...issue,
        ids: elements.map(({ id }) => id),
      })),
    };
  }, options);

const suggestionsFor = async (page: Page) =>
  (await runAudit(page, { rules: ['physical-css'] })).issues.map((i) => i.suggestion);

test.describe('physical-css', () => {
  test('reports the selector, the elements and a fix', async ({ page }) => {
    await load(
      page,
      '<p id="a" class="x">A</p>',
      '<style>.x { margin-left: 8px }</style>',
    );
    expect((await runAudit(page)).issues).toEqual([
      {
        ruleId: 'physical-css',
        message: '"margin-left: 8px" does not mirror with the page direction',
        suggestion: 'margin-inline-start: 8px',
        source: { selector: '.x', stylesheet: null },
        ids: ['a'],
      },
    ]);
  });

  test('expands shorthands and ignores symmetric ones', async ({ page }) => {
    await load(
      page,
      '<p class="x">A</p>',
      `<style>.x {
        margin: 0 auto; padding: 0 4px 0 8px; border: 1px solid red; border-radius: 4px;
      }</style>`,
    );
    expect(await suggestionsFor(page)).toEqual([
      'padding-inline-start: 8px',
      'padding-inline-end: 4px',
    ]);
  });

  test('reports a one-sided border once', async ({ page }) => {
    await load(
      page,
      '<p class="x">A</p>',
      '<style>.x { border-left: 1px solid red }</style>',
    );
    expect(await suggestionsFor(page)).toEqual(['border-inline-start: 1px solid red']);
  });

  test('reads media queries, nesting, pseudo-elements and states', async ({ page }) => {
    await load(
      page,
      '<div class="x"><b class="y">A</b></div>',
      `<style>
        @media (min-width: 1px) { .x { margin-left: 1px } }
        .x { .y { margin-left: 2px } @media (min-width: 1px) { margin-left: 3px } }
        .x::before { margin-left: 4px }
        .x:hover { margin-left: 5px }
        @keyframes k { from { margin-left: 6px } }
      </style>`,
    );
    expect((await suggestionsFor(page)).sort()).toEqual(
      [1, 2, 3, 4, 5].map((n) => `margin-inline-start: ${n}px`),
    );
  });

  test('ignores unused, direction-aware and LTR-only CSS', async ({ page }) => {
    await load(
      page,
      '<p class="x">A</p><pre dir="ltr"><i class="code">A</i></pre>',
      `<style>
        .unused { margin-left: 1px }
        [dir] .x { margin-left: 1px }
        .code { margin-left: 1px }
      </style>`,
    );
    expect(await suggestionsFor(page)).toEqual([]);
  });

  test('reads style attributes', async ({ page }) => {
    await load(page, '<p style="text-align: right">A</p>');
    expect(await suggestionsFor(page)).toEqual(['text-align: end']);
  });

  test('lists stylesheets it cannot read', async ({ page }) => {
    await page.route('https://cdn.example/x.css', (route) =>
      route.fulfill({ contentType: 'text/css', body: '.x { margin-left: 1px }' }),
    );
    await load(page, '', '<link rel="stylesheet" href="https://cdn.example/x.css">');
    expect((await runAudit(page)).unreadableStylesheets).toEqual([
      'https://cdn.example/x.css',
    ]);
  });
});

test.describe('horizontal-overflow', () => {
  const wide = (width: number) =>
    `<div id="outer" style="width:${width}px"><div id="inner" style="width:${width}px">A</div></div>`;

  for (const direction of ['ltr', 'rtl'] as const) {
    test(`reports the innermost element in ${direction}`, async ({ page }) => {
      await load(page, wide(1500), '<style>body { margin: 0 }</style>');
      await page.evaluate((dir) => RtlLens.setDirection(document, dir), direction);
      expect((await runAudit(page)).issues).toEqual([
        {
          ruleId: 'horizontal-overflow',
          message: 'Extends 500px past the page edge',
          ids: ['inner'],
        },
      ]);
    });
  }

  test('ignores content inside a scroll container', async ({ page }) => {
    await load(page, `<div style="overflow-x: auto">${wide(1500)}</div>`);
    expect((await runAudit(page)).issues).toEqual([]);
  });
});

test.describe('clipped-text', () => {
  test('ignores an ellipsis but reports a hard cut', async ({ page }) => {
    const box = 'width: 50px; overflow: hidden; white-space: nowrap';
    await load(
      page,
      `<p id="cut" style="${box}">A long line of text</p>
       <p id="ellipsis" style="${box}; text-overflow: ellipsis">A long line of text</p>`,
    );
    const { issues } = await runAudit(page);
    expect(issues.map(({ ruleId, ids }) => ({ ruleId, ids }))).toEqual([
      { ruleId: 'clipped-text', ids: ['cut'] },
    ]);
  });
});

test('direction and text changes can be undone', async ({ page }) => {
  await load(page, '<p>Hello</p><code>const a = 1</code>');
  const html = () => page.evaluate(() => document.documentElement.outerHTML);
  const before = await html();

  await page.evaluate(() => {
    const restoreDirection = RtlLens.setDirection(document, 'rtl');
    const restoreText = RtlLens.replaceText(document, 'persian');
    Object.assign(window, { restore: () => [restoreText(), restoreDirection()] });
  });
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(page.locator('p')).toHaveText(/\p{Script=Arabic}/u);
  await expect(page.locator('code')).toHaveText('const a = 1');

  await page.evaluate(() => (window as unknown as { restore(): void }).restore());
  expect(await html()).toBe(before);
});
