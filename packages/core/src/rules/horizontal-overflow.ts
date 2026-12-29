import type { Issue } from '../types.js';

/** Sub-pixel layout can put an edge slightly outside the viewport. */
const TOLERANCE = 1;

/** Finds the elements that make the whole page scroll sideways. */
export function findHorizontalOverflow(document: Document): Issue[] {
  const view = document.defaultView;
  const { documentElement: html, body } = document;
  if (!view || !body || html.scrollWidth <= html.clientWidth + TOLERANCE) return [];

  // Content can only be scrolled to on the "end" side, so only that side matters.
  const isRtl = view.getComputedStyle(html).direction === 'rtl';
  const viewport = html.getBoundingClientRect();
  const startEdge = isRtl ? viewport.right : viewport.left;
  const overflowOf = (element: Element): number => {
    const rect = element.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return 0;
    const extent = isRtl ? startEdge - rect.left : rect.right - startEdge;
    return Math.round(extent - html.clientWidth);
  };

  const overflowing = new Set(
    [...body.querySelectorAll('*')].filter(
      (element) => overflowOf(element) > TOLERANCE && !isClipped(element, view),
    ),
  );

  // A parent often overflows only because of its child. Report the innermost one.
  return [...overflowing]
    .filter((element) => ![...element.children].some((child) => overflowing.has(child)))
    .map((element) => ({
      ruleId: 'horizontal-overflow',
      message: `Extends ${overflowOf(element)}px past the page edge`,
      elements: [element],
    }));
}

function isClipped(element: Element, view: Window): boolean {
  const { body } = element.ownerDocument;
  let ancestor = element.parentElement;
  // Overflow on <body> propagates to the viewport instead of clipping.
  while (ancestor && ancestor !== body) {
    if (view.getComputedStyle(ancestor).overflowX !== 'visible') return true;
    ancestor = ancestor.parentElement;
  }
  return false;
}
