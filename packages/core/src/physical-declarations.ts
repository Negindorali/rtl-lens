import type { Direction } from './types.js';

/** The part of `CSSStyleDeclaration` that is needed to inspect a rule. */
export type StyleReader = Pick<CSSStyleDeclaration, 'getPropertyValue'>;

export interface PhysicalDeclaration {
  property: string;
  value: string;
  suggestion: string;
}

interface PropertyPair {
  left: string;
  right: string;
  /** Logical names when the design direction is LTR; swapped for RTL. */
  start: string;
  end: string;
  /** Values that look the same in both directions. */
  neutralValues?: readonly string[];
}

const BORDER_PARTS = ['width', 'style', 'color'] as const;

const BORDER: PropertyPair = {
  left: 'border-left',
  right: 'border-right',
  start: 'border-inline-start',
  end: 'border-inline-end',
};

const BORDER_LONGHANDS: readonly PropertyPair[] = BORDER_PARTS.map((part) => ({
  left: `border-left-${part}`,
  right: `border-right-${part}`,
  start: `border-inline-start-${part}`,
  end: `border-inline-end-${part}`,
}));

const PAIRS: readonly PropertyPair[] = [
  ...['margin', 'padding', 'scroll-margin', 'scroll-padding'].map((name) => ({
    left: `${name}-left`,
    right: `${name}-right`,
    start: `${name}-inline-start`,
    end: `${name}-inline-end`,
  })),
  {
    left: 'left',
    right: 'right',
    start: 'inset-inline-start',
    end: 'inset-inline-end',
    // `50%` is nearly always half of a centering trick.
    neutralValues: ['auto', '50%'],
  },
  {
    left: 'border-top-left-radius',
    right: 'border-top-right-radius',
    start: 'border-start-start-radius',
    end: 'border-start-end-radius',
  },
  {
    left: 'border-bottom-left-radius',
    right: 'border-bottom-right-radius',
    start: 'border-end-start-radius',
    end: 'border-end-end-radius',
  },
];

/** Properties whose value, not name, is physical. */
const KEYWORD_PROPERTIES = [
  { property: 'text-align', start: 'start', end: 'end' },
  { property: 'float', start: 'inline-start', end: 'inline-end' },
  { property: 'clear', start: 'inline-start', end: 'inline-end' },
] as const;

/**
 * Finds declarations that will not mirror when the page direction changes.
 * Symmetric ones, such as `margin: 0 auto`, mirror to themselves and are skipped.
 */
export function findPhysicalDeclarations(
  style: StyleReader,
  sourceDirection: Direction = 'ltr',
): PhysicalDeclaration[] {
  const checkPair = (pair: PropertyPair) => inspectPair(style, pair, sourceDirection);

  const border = checkPair(BORDER);
  return [
    ...PAIRS.flatMap(checkPair),
    ...(border.length > 0 ? border : BORDER_LONGHANDS.flatMap(checkPair)),
    ...inspectKeywords(style, sourceDirection),
  ];
}

function inspectPair(
  style: StyleReader,
  pair: PropertyPair,
  sourceDirection: Direction,
): PhysicalDeclaration[] {
  const left = style.getPropertyValue(pair.left);
  const right = style.getPropertyValue(pair.right);
  if (left === right) return [];

  const [leftName, rightName] =
    sourceDirection === 'ltr' ? [pair.start, pair.end] : [pair.end, pair.start];

  return [
    { property: pair.left, value: left, logicalName: leftName },
    { property: pair.right, value: right, logicalName: rightName },
  ]
    .filter(({ value }) => value !== '' && !pair.neutralValues?.includes(value))
    .map(({ property, value, logicalName }) => ({
      property,
      value,
      suggestion: `${logicalName}: ${value}`,
    }));
}

function inspectKeywords(
  style: StyleReader,
  sourceDirection: Direction,
): PhysicalDeclaration[] {
  const startSide = sourceDirection === 'ltr' ? 'left' : 'right';

  return KEYWORD_PROPERTIES.flatMap(({ property, start, end }) => {
    const value = style.getPropertyValue(property);
    if (value !== 'left' && value !== 'right') return [];
    const logicalValue = value === startSide ? start : end;
    return [{ property, value, suggestion: `${property}: ${logicalValue}` }];
  });
}
