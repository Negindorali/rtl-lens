import { describe, expect, it } from 'vitest';
import { isDirectionAware, resolveNestedSelector } from '../src/selectors.js';

describe('isDirectionAware', () => {
  it.each(['[dir="rtl"] .card', '[dir] a', '.a:dir(rtl)', '.rtl .card'])(
    'accepts %s',
    (selector) => expect(isDirectionAware(selector)).toBe(true),
  );

  it.each(['.card', '[direction]', '.rtl-card', '.director'])('rejects %s', (selector) =>
    expect(isDirectionAware(selector)).toBe(false),
  );
});

describe('resolveNestedSelector', () => {
  it('keeps top-level selectors', () => {
    expect(resolveNestedSelector('.a', null)).toBe('.a');
  });

  it('replaces the nesting selector', () => {
    expect(resolveNestedSelector('&.b', '.a, .c')).toBe(':is(.a, .c).b');
  });

  it('treats a selector without & as a descendant', () => {
    expect(resolveNestedSelector('.b, .c', '.a')).toBe(':is(.a) :is(.b, .c)');
  });
});
