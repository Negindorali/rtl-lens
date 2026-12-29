import { describe, expect, it } from 'vitest';
import {
  findPhysicalDeclarations,
  type StyleReader,
} from '../src/physical-declarations.js';

const style = (declarations: Record<string, string>): StyleReader => ({
  getPropertyValue: (name) => declarations[name] ?? '',
});

const suggestions = (...args: Parameters<typeof findPhysicalDeclarations>) =>
  findPhysicalDeclarations(...args).map(({ suggestion }) => suggestion);

describe('findPhysicalDeclarations', () => {
  it.each([
    [{ 'margin-left': '8px' }, 'margin-inline-start: 8px'],
    [{ 'padding-right': '1rem' }, 'padding-inline-end: 1rem'],
    [{ left: '0px' }, 'inset-inline-start: 0px'],
    [{ 'border-top-left-radius': '4px' }, 'border-start-start-radius: 4px'],
    [{ 'border-bottom-right-radius': '4px' }, 'border-end-end-radius: 4px'],
    [{ 'text-align': 'left' }, 'text-align: start'],
    [{ float: 'right' }, 'float: inline-end'],
  ])('suggests a logical replacement for %o', (declarations, expected) => {
    expect(suggestions(style(declarations))).toEqual([expected]);
  });

  it('treats left as the end side when the page was designed in RTL', () => {
    const declarations = style({ 'margin-left': '8px', 'text-align': 'right' });
    expect(suggestions(declarations, 'rtl')).toEqual([
      'margin-inline-end: 8px',
      'text-align: start',
    ]);
  });

  it('reports both sides when they differ', () => {
    expect(suggestions(style({ 'margin-left': '8px', 'margin-right': '4px' }))).toEqual([
      'margin-inline-start: 8px',
      'margin-inline-end: 4px',
    ]);
  });

  it.each([
    [{ 'margin-left': 'auto', 'margin-right': 'auto' }],
    [{ left: '0px', right: '0px' }],
    [{ left: '50%' }],
    [{ right: 'auto' }],
    [{ 'text-align': 'center' }],
    [{ 'margin-inline-start': '8px' }],
  ])('ignores %o, which mirrors correctly', (declarations) => {
    expect(suggestions(style(declarations))).toEqual([]);
  });

  it('reports a border once instead of once per longhand', () => {
    const declarations = style({
      'border-left': '1px solid red',
      'border-left-width': '1px',
      'border-left-style': 'solid',
      'border-left-color': 'red',
    });
    expect(suggestions(declarations)).toEqual(['border-inline-start: 1px solid red']);
  });

  it('falls back to border longhands', () => {
    expect(suggestions(style({ 'border-left-width': '3px' }))).toEqual([
      'border-inline-start-width: 3px',
    ]);
  });
});
