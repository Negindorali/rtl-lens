import { findClippedText } from './rules/clipped-text.js';
import { findHorizontalOverflow } from './rules/horizontal-overflow.js';
import { findPhysicalCss } from './rules/physical-css.js';
import { readStylesheets } from './stylesheets.js';
import type { AuditOptions, AuditReport, RuleId } from './types.js';

export const ALL_RULES: readonly RuleId[] = [
  'horizontal-overflow',
  'clipped-text',
  'physical-css',
];

/** Checks the page as it is rendered right now. Does not modify it. */
export function audit(document: Document, options: AuditOptions = {}): AuditReport {
  const { sourceDirection = 'ltr', rules = ALL_RULES } = options;
  const report: AuditReport = { issues: [], unreadableStylesheets: [] };

  if (rules.includes('horizontal-overflow')) {
    report.issues.push(...findHorizontalOverflow(document));
  }
  if (rules.includes('clipped-text')) {
    report.issues.push(...findClippedText(document));
  }
  if (rules.includes('physical-css')) {
    const { blocks, unreadable } = readStylesheets(document);
    report.issues.push(...findPhysicalCss(document, blocks, sourceDirection));
    report.unreadableStylesheets.push(...unreadable);
  }
  return report;
}
