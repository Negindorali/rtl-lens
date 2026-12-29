# rtl-lens

Find the layout bugs that appear when a page is switched to right-to-left. Runs in the browser, has no dependencies, and is fully typed.

```sh
npm install --save-dev rtl-lens
```

## Usage

```ts
import { audit, setDirection } from 'rtl-lens';

const restore = setDirection(document, 'rtl');
const { issues } = audit(document);
restore();

for (const { ruleId, message, suggestion, elements } of issues) {
  console.log(ruleId, message, suggestion, elements);
}
```

### In a Playwright test

`rtl-lens/global` is a script-tag build that defines `window.RtlLens`.

```ts
import { fileURLToPath } from 'node:url';

test('the home page works in RTL', async ({ page }) => {
  await page.goto('/');
  await page.addScriptTag({
    path: fileURLToPath(import.meta.resolve('rtl-lens/global')),
  });

  const messages = await page.evaluate(() => {
    RtlLens.setDirection(document, 'rtl');
    return RtlLens.audit(document).issues.map((issue) => issue.message);
  });

  expect(messages).toEqual([]);
});
```

In TypeScript, declare the global first: `declare const RtlLens: typeof import('rtl-lens');`

## Rules

| Rule                  | Finds                                                                                                            |
| --------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `physical-css`        | CSS tied to left or right, such as `margin-left` or `text-align: left`, with the logical property to use instead |
| `horizontal-overflow` | Elements that make the whole page scroll sideways                                                                |
| `clipped-text`        | Text cut off by its own box without an ellipsis                                                                  |

`physical-css` only reports CSS that applies to elements on the page. It skips symmetric values (`margin: 0 auto`), selectors that already handle direction (`[dir="rtl"] .card`), and regions with their own `dir`.

## API

- **`audit(document, options?)`** returns `{ issues, unreadableStylesheets }` and does not change the page.
  - `options.rules`: the rules to run. Default: all.
  - `options.sourceDirection`: the direction the page was designed in, `'ltr'` (default) or `'rtl'`.
- **`setDirection(document, direction)`** changes the page direction and returns a function that undoes it.
- **`replaceText(document, mode)`** replaces visible text with Persian filler (`'persian'`) or a longer version of itself (`'long'`), and returns a function that undoes it.
- **`getDirection(document)`** returns the current direction.
- **`toPseudoText(text, mode)`** and **`findPhysicalDeclarations(style, sourceDirection?)`** are the building blocks, usable without a page.

## Limitations

- Browsers do not let scripts read cross-origin stylesheets served without CORS. Their URLs are listed in `unreadableStylesheets`.
- A declaration is reported even if another rule, such as a `[dir="rtl"]` override, corrects it.
- Transforms, background positions and shadows are not checked.
- Shadow DOM and iframes are not searched.

## License

MIT
