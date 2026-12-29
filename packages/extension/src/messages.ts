import type { Direction, PseudoTextMode, RuleId } from 'rtl-lens';

export type TextMode = 'original' | PseudoTextMode;

/** What the popup can ask the content script to do. */
export type Request =
  | { type: 'inspect' }
  | { type: 'set-direction'; direction: Direction }
  | { type: 'set-text'; mode: TextMode }
  | { type: 'set-highlight'; enabled: boolean }
  | { type: 'focus-issue'; index: number }
  | { type: 'reset' };

/** The state of the page, sent back after every request. */
export interface PageState {
  direction: Direction;
  textMode: TextMode;
  highlight: boolean;
  issues: IssueSummary[];
  unreadableStylesheets: number;
}

/** An `Issue` without its DOM references, which cannot be sent between contexts. */
export interface IssueSummary {
  ruleId: RuleId;
  message: string;
  location: string;
  elementCount: number;
  suggestion?: string;
}
