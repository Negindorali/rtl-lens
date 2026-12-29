import type { Issue } from '../types.js';

const TOLERANCE = 1;

/** Finds text cut off by its own box, unless it is truncated with an ellipsis. */
export function findClippedText(document: Document): Issue[] {
  const view = document.defaultView;
  if (!view || !document.body) return [];

  return [...document.body.querySelectorAll('*')]
    .filter((element) => hasOwnText(element) && isTextClipped(element, view))
    .map((element) => ({
      ruleId: 'clipped-text',
      message: `Text is cut off by ${element.scrollWidth - element.clientWidth}px`,
      elements: [element],
    }));
}

function hasOwnText(element: Element): boolean {
  return [...element.childNodes].some(
    (node) => node.nodeType === Node.TEXT_NODE && node.nodeValue?.trim(),
  );
}

function isTextClipped(element: Element, view: Window): boolean {
  // Boxes of a pixel or so are the usual "visually hidden" accessibility pattern.
  if (element.clientWidth <= 1 || element.clientHeight <= 1) return false;
  if (element.scrollWidth <= element.clientWidth + TOLERANCE) return false;

  const { overflowX, textOverflow } = view.getComputedStyle(element);
  return (overflowX === 'hidden' || overflowX === 'clip') && textOverflow === 'clip';
}
