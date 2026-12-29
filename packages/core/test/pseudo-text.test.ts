import { describe, expect, it } from 'vitest';
import { toPseudoText } from '../src/pseudo-text.js';

describe('toPseudoText', () => {
  it('replaces text with Persian of at least the same length', () => {
    const result = toPseudoText('Save changes', 'persian');
    expect(result).toMatch(/^[\p{Script=Arabic} ]+$/u);
    expect(result.length).toBeGreaterThanOrEqual('Save changes'.length);
  });

  it('extends the original text', () => {
    const result = toPseudoText('Save changes', 'long');
    expect(result).toMatch(/^Save changes \S/);
    expect(result.length).toBeGreaterThanOrEqual('Save changes'.length * 1.6);
  });

  it('keeps surrounding whitespace', () => {
    expect(toPseudoText('\n  Hi ', 'persian')).toMatch(/^\n {2}\S.* $/);
  });

  it.each(['', '  ', '42', '—', '$9.99'])('leaves %j alone', (text) => {
    expect(toPseudoText(text, 'long')).toBe(text);
  });
});
