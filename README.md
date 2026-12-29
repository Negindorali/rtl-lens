# RTL Lens

See any page right-to-left, and find what breaks.

- Switch a page to RTL with one click.
- Swap its text for Persian, or for longer text, to stress the layout.
- Get a list of problems, highlighted on the page, with the CSS to use instead.

## Packages

| Package                                    | What it is                                                        |
| ------------------------------------------ | ----------------------------------------------------------------- |
| [`rtl-lens`](packages/core)                | The audit library, for tests and your own tools. Published on npm |
| [`rtl-lens-extension`](packages/extension) | The Chrome extension, in English and Persian                      |

## Install the extension from source

Requires Node.js 22 or later.

```sh
npm install
npm run build
```

Then open `chrome://extensions`, turn on **Developer mode**, choose **Load unpacked** and select `packages/extension/dist`.

The extension only has access to a tab after you click its icon there, and sends no data anywhere.

## Development

```sh
npm run build       # required before typecheck and test:e2e
npm run lint
npm run typecheck
npm test            # unit tests
npx playwright install chromium
npm run test:e2e    # the library and the extension in a real browser
```

## License

[MIT](LICENSE)
