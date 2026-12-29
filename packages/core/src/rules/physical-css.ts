import {
  findPhysicalDeclarations,
  type PhysicalDeclaration,
} from '../physical-declarations.js';
import { isDirectionAware, queryStyledElements } from '../selectors.js';
import type { StyleBlock } from '../stylesheets.js';
import type { CssSource, Direction, Issue } from '../types.js';

/** Finds CSS that is tied to left/right and in use on the page. */
export function findPhysicalCss(
  document: Document,
  blocks: readonly StyleBlock[],
  sourceDirection: Direction,
): Issue[] {
  return [
    ...findInStylesheets(document, blocks, sourceDirection),
    ...findInStyleAttributes(document, sourceDirection),
  ];
}

function findInStylesheets(
  document: Document,
  blocks: readonly StyleBlock[],
  sourceDirection: Direction,
): Issue[] {
  return blocks.flatMap(({ selector, style, stylesheet }) => {
    if (isDirectionAware(selector)) return [];

    const declarations = findPhysicalDeclarations(style, sourceDirection);
    if (declarations.length === 0) return [];

    const elements = queryStyledElements(document, selector).filter(followsPageDirection);
    if (elements.length === 0) return [];

    return declarations.map((declaration) =>
      toIssue(declaration, elements, { selector, stylesheet }),
    );
  });
}

function findInStyleAttributes(document: Document, sourceDirection: Direction): Issue[] {
  return [...document.querySelectorAll<HTMLElement>('[style]')]
    .filter(followsPageDirection)
    .flatMap((element) =>
      findPhysicalDeclarations(element.style, sourceDirection).map((declaration) =>
        toIssue(declaration, [element], { selector: null, stylesheet: null }),
      ),
    );
}

function toIssue(
  { property, value, suggestion }: PhysicalDeclaration,
  elements: Element[],
  source: CssSource,
): Issue {
  return {
    ruleId: 'physical-css',
    message: `"${property}: ${value}" does not mirror with the page direction`,
    elements,
    suggestion,
    source,
  };
}

/** False inside regions with their own `dir`, such as a code block in an RTL page. */
function followsPageDirection(element: Element): boolean {
  const owner = element.closest('[dir]');
  const { documentElement, body } = element.ownerDocument;
  return owner === null || owner === documentElement || owner === body;
}
