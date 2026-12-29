import type { Direction } from './types.js';

/** Puts the page back the way it was. */
export type Restore = () => void;

export function getDirection(document: Document): Direction {
  const root = document.body?.hasAttribute('dir')
    ? document.body
    : document.documentElement;
  return document.defaultView?.getComputedStyle(root).direction === 'rtl' ? 'rtl' : 'ltr';
}

/** Sets the page direction, overriding a `dir` on `<body>` if there is one. */
export function setDirection(document: Document, direction: Direction): Restore {
  const targets: HTMLElement[] = [document.documentElement];
  if (document.body?.hasAttribute('dir')) targets.push(document.body);

  const previous = targets.map((element) => element.getAttribute('dir'));
  for (const element of targets) element.setAttribute('dir', direction);

  return () => {
    targets.forEach((element, index) => {
      const value = previous[index] ?? null;
      if (value === null) element.removeAttribute('dir');
      else element.setAttribute('dir', value);
    });
  };
}
