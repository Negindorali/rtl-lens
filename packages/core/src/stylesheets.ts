import { resolveNestedSelector } from './selectors.js';

export interface StyleBlock {
  selector: string;
  style: CSSStyleDeclaration;
  stylesheet: string | null;
}

export interface StylesheetContents {
  blocks: StyleBlock[];
  unreadable: string[];
}

/**
 * Every style block in the document's stylesheets, including those inside
 * `@media`, `@supports`, `@layer`, `@container`, `@import` and nested rules.
 */
export function readStylesheets(document: Document): StylesheetContents {
  const contents: StylesheetContents = { blocks: [], unreadable: [] };
  for (const sheet of [...document.styleSheets, ...document.adoptedStyleSheets]) {
    readSheet(sheet, contents);
  }
  return contents;
}

function readSheet(sheet: CSSStyleSheet, contents: StylesheetContents): void {
  if (sheet.disabled) return;
  let rules: CSSRuleList;
  try {
    rules = sheet.cssRules;
  } catch {
    // Reading a cross-origin stylesheet served without CORS throws.
    contents.unreadable.push(sheet.href ?? 'unknown');
    return;
  }
  readRules(rules, null, sheet.href, contents);
}

function readRules(
  rules: CSSRuleList,
  parentSelector: string | null,
  stylesheet: string | null,
  contents: StylesheetContents,
): void {
  for (const rule of rules) {
    if ('styleSheet' in rule) {
      const imported = rule.styleSheet as CSSStyleSheet | null;
      if (imported) readSheet(imported, contents);
      continue;
    }
    // Keyframes, @page and @font-face have no selector that matches elements.
    if (isUnselectable(rule)) continue;

    const selector =
      'selectorText' in rule
        ? resolveNestedSelector(rule.selectorText as string, parentSelector)
        : parentSelector;

    if ('style' in rule && selector !== null) {
      contents.blocks.push({
        selector,
        style: rule.style as CSSStyleDeclaration,
        stylesheet,
      });
    }
    if ('cssRules' in rule) {
      readRules(rule.cssRules as CSSRuleList, selector, stylesheet, contents);
    }
  }
}

function isUnselectable(rule: CSSRule): boolean {
  return (
    rule.type === CSSRule.KEYFRAMES_RULE ||
    rule.type === CSSRule.PAGE_RULE ||
    rule.type === CSSRule.FONT_FACE_RULE
  );
}
