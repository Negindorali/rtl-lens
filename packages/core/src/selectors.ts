const DIRECTION_AWARE = /\[dir\b|:dir\(|\.(?:rtl|ltr)(?![\w-])/i;

const PSEUDO_ELEMENT =
  /::[\w-]+(?:\([^)]*\))?|:(?:before|after|first-line|first-letter)\b/gi;

const INTERACTION_STATE =
  /:(?:hover|active|focus-visible|focus-within|focus|visited|target)(?![\w-])/gi;

/** Whether a selector already targets one direction, as in `[dir="rtl"] .card`. */
export function isDirectionAware(selector: string): boolean {
  return DIRECTION_AWARE.test(selector);
}

/** Turns a nested rule's selector into one that works on its own. */
export function resolveNestedSelector(selector: string, parent: string | null): string {
  if (parent === null) return selector;
  const scope = `:is(${parent})`;
  return selector.includes('&')
    ? selector.replaceAll('&', scope)
    : `${scope} :is(${selector})`;
}

/**
 * Finds the elements a rule can style, including through pseudo-elements and
 * states such as `:hover` that `querySelectorAll` would not match right now.
 */
export function queryStyledElements(root: ParentNode, selector: string): Element[] {
  const queryable = selector
    .replace(PSEUDO_ELEMENT, '')
    .replace(INTERACTION_STATE, '')
    .trim();
  try {
    return [...root.querySelectorAll(queryable || '*')];
  } catch {
    // Stripping can leave an invalid selector, e.g. `:not(:hover)` -> `:not()`.
    return queryOrEmpty(root, selector);
  }
}

function queryOrEmpty(root: ParentNode, selector: string): Element[] {
  try {
    return [...root.querySelectorAll(selector)];
  } catch {
    return [];
  }
}
