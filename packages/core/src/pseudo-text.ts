import type { Restore } from './direction.js';

/** `persian`: Persian filler of similar length. `long`: the same text, about 60% longer. */
export type PseudoTextMode = 'persian' | 'long';

const PERSIAN_WORDS =
  'لورم ایپسوم متن ساختگی با تولید سادگی نامفهوم از صنعت چاپ و استفاده طراحان گرافیک است'.split(
    ' ',
  );

const LONG_TEXT_RATIO = 1.6;

const SKIPPED_ANCESTORS =
  'script, style, noscript, template, textarea, code, pre, svg, [contenteditable]';

export function toPseudoText(text: string, mode: PseudoTextMode): string {
  const content = text.trim();
  // Numbers and punctuation on their own are not translated in practice.
  if (!/\p{L}/u.test(content)) return text;

  const replacement =
    mode === 'persian'
      ? fillWithWords(PERSIAN_WORDS, content.length)
      : lengthen(content, Math.ceil(content.length * LONG_TEXT_RATIO));
  const start = text.indexOf(content);
  return text.slice(0, start) + replacement + text.slice(start + content.length);
}

/** Replaces the page's visible text, to show how the layout copes with other content. */
export function replaceText(document: Document, mode: PseudoTextMode): Restore {
  const replaced: { node: Text; original: string; pseudo: string }[] = [];

  for (const node of textNodes(document)) {
    const pseudo = toPseudoText(node.data, mode);
    if (pseudo === node.data) continue;
    replaced.push({ node, original: node.data, pseudo });
    node.data = pseudo;
  }

  return () => {
    for (const { node, original, pseudo } of replaced) {
      // Leave the node alone if the page has updated it in the meantime.
      if (node.data === pseudo) node.data = original;
    }
  };
}

/** Collected up front, so that editing nodes cannot disturb the walk. */
function textNodes(document: Document): Text[] {
  if (!document.body) return [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const nodes: Text[] = [];
  while (walker.nextNode()) {
    const node = walker.currentNode as Text;
    if (!node.parentElement?.closest(SKIPPED_ANCESTORS)) nodes.push(node);
  }
  return nodes;
}

function lengthen(content: string, targetLength: number): string {
  const extra = fillWithWords(content.split(/\s+/), targetLength - content.length);
  return `${content} ${extra}`;
}

/** Repeats `words` until the result is at least `minLength` long. */
function fillWithWords(words: readonly string[], minLength: number): string {
  let result = '';
  for (let index = 0; result.length < minLength; index++) {
    const word = words[index % words.length] ?? '';
    result += result === '' ? word : ` ${word}`;
  }
  return result;
}
