import { cp, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium, expect, test as base, type Page } from '@playwright/test';

const SITE = 'http://site.test/';
const HTML = `<!doctype html>
  <style>.x { margin-left: 8px }</style>
  <h1 class="x">Hello</h1>`;

const dist = fileURLToPath(new URL('../packages/extension/dist', import.meta.url));

/** A page with the popup open next to it. */
const test = base.extend<{ site: Page; popup: Page }>({
  // eslint-disable-next-line no-empty-pattern -- Playwright requires a destructured argument.
  context: async ({}, use, testInfo) => {
    // `activeTab` needs a click on the toolbar, which tests cannot do. Test a copy
    // of the extension that has permission for the test site instead.
    const extension = testInfo.outputPath('extension');
    await cp(dist, extension, { recursive: true });
    const manifestPath = `${extension}/manifest.json`;
    const manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
    await writeFile(
      manifestPath,
      JSON.stringify({ ...manifest, host_permissions: [`${SITE}*`] }),
    );

    const context = await chromium.launchPersistentContext('', {
      channel: 'chromium',
      args: [`--disable-extensions-except=${extension}`, `--load-extension=${extension}`],
    });
    await use(context);
    await context.close();
  },
  site: async ({ context }, use) => {
    await context.route(SITE, (route) =>
      route.fulfill({ contentType: 'text/html', body: HTML }),
    );
    const page = await context.newPage();
    await page.goto(SITE);
    await use(page);
  },
  popup: async ({ context, site }, use) => {
    const popup = await context.newPage();
    // The popup is a tab here, so point it at the site rather than at itself.
    await popup.addInitScript((url) => {
      const query = chrome.tabs.query.bind(chrome.tabs);
      Object.assign(chrome.tabs, { query: () => query({ url }) });
    }, site.url());
    await popup.goto(`chrome-extension://${await extensionId(popup)}/popup.html`);
    await use(popup);
  },
});

async function extensionId(page: Page): Promise<string> {
  await page.goto('chrome://extensions');
  const id = await page.locator('extensions-item').first().getAttribute('id');
  if (!id) throw new Error('The extension is not loaded');
  return id;
}

test('lists issues and highlights the selected one', async ({ site, popup }) => {
  const issue = popup.getByRole('button', { name: 'margin-inline-start: 8px' });
  await expect(issue).toContainText('.x');
  await issue.click();
  await expect(site.locator('rtl-lens-highlights .box')).toHaveCount(1);
});

test('changes the page and resets it', async ({ site, popup }) => {
  await popup.getByText('RTL', { exact: true }).click();
  await popup.getByText('Persian').click();
  await popup.getByText('Highlight issues').click();
  await expect(site.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(site.locator('h1')).toHaveText(/\p{Script=Arabic}/u);
  await expect(site.locator('rtl-lens-highlights')).toBeAttached();

  // Reopening the popup keeps the state, so the page can still be restored.
  await popup.reload();
  await expect(popup.getByRole('radio', { name: 'Persian' })).toBeChecked();

  await popup.getByRole('button', { name: 'Reset page' }).click();
  await expect(site.locator('html')).not.toHaveAttribute('dir');
  await expect(site.locator('h1')).toHaveText('Hello');
  await expect(site.locator('rtl-lens-highlights')).not.toBeAttached();
});

test('explains when a page cannot be inspected', async ({ site, popup }) => {
  await site.close();
  await popup.reload();
  await expect(popup.getByRole('status')).toContainText('cannot be inspected');
});
