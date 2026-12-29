export type Direction = 'ltr' | 'rtl';

export type RuleId = 'physical-css' | 'horizontal-overflow' | 'clipped-text';

export interface Issue {
  ruleId: RuleId;
  /** What is wrong, in English. */
  message: string;
  /** Affected elements, in document order. Never empty. */
  elements: Element[];
  /** Replacement CSS, when there is a direct one. */
  suggestion?: string;
  /** Where the offending CSS lives. Only set by `physical-css`. */
  source?: CssSource;
}

export interface CssSource {
  /** The rule's selector, or `null` for an inline `style` attribute. */
  selector: string | null;
  /** The stylesheet's URL, or `null` for inline CSS. */
  stylesheet: string | null;
}

export interface AuditOptions {
  /**
   * The direction the page was designed in. It decides whether `left` means
   * "start" or "end" in suggestions. Defaults to `ltr`.
   */
  sourceDirection?: Direction;
  /** Rules to run. Defaults to all of them. */
  rules?: readonly RuleId[];
}

export interface AuditReport {
  issues: Issue[];
  /** Cross-origin stylesheets the browser does not let scripts read. */
  unreadableStylesheets: string[];
}
