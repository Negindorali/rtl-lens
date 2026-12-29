const MAX_BOXES = 200;

const STYLES = `
  .box {
    position: fixed;
    box-sizing: border-box;
    border: 2px solid #e5484d;
    border-radius: 2px;
    background: rgb(229 72 77 / 12%);
  }
`;

/** Draws boxes over elements, in a shadow root so page styles cannot interfere. */
export class Highlighter {
  readonly #host = document.createElement('rtl-lens-highlights');
  readonly #layer: ShadowRoot;
  #boxes: { element: Element; box: HTMLElement }[] = [];
  #frame = 0;

  constructor() {
    this.#host.style.cssText =
      'all: initial; position: fixed; inset: 0; z-index: 2147483647; pointer-events: none; overflow: clip;';
    this.#layer = this.#host.attachShadow({ mode: 'open' });
  }

  show(elements: Iterable<Element>): void {
    this.clear();
    const style = document.createElement('style');
    style.textContent = STYLES;

    this.#boxes = [...new Set(elements)].slice(0, MAX_BOXES).map((element) => {
      const box = document.createElement('div');
      box.className = 'box';
      return { element, box };
    });
    if (this.#boxes.length === 0) return;

    this.#layer.replaceChildren(style, ...this.#boxes.map(({ box }) => box));
    // Outside <body>, so page scripts and layouts that manage it are not affected.
    document.documentElement.append(this.#host);
    this.#track();
  }

  clear(): void {
    cancelAnimationFrame(this.#frame);
    this.#boxes = [];
    this.#host.remove();
  }

  /** Follows elements every frame: they can move for many reasons besides scrolling. */
  #track = (): void => {
    const rects = this.#boxes.map(({ element }) => element.getBoundingClientRect());
    this.#boxes.forEach(({ box }, index) => {
      const rect = rects[index];
      if (!rect) return;
      box.hidden = rect.width === 0 && rect.height === 0;
      box.style.left = `${rect.left}px`;
      box.style.top = `${rect.top}px`;
      box.style.width = `${rect.width}px`;
      box.style.height = `${rect.height}px`;
    });
    this.#frame = requestAnimationFrame(this.#track);
  };
}
