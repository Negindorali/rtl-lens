import {
  audit,
  getDirection,
  replaceText,
  setDirection,
  type Direction,
  type Issue,
  type Restore,
} from 'rtl-lens';
import { Highlighter } from './highlighter.js';
import type { IssueSummary, PageState, Request, TextMode } from './messages.js';

/** Owns every change the extension makes to the page. */
export class Inspector {
  readonly #sourceDirection: Direction = getDirection(document);
  readonly #highlighter = new Highlighter();
  #restoreDirection: Restore | undefined;
  #restoreText: Restore | undefined;
  #textMode: TextMode = 'original';
  #highlight = false;
  #issues: Issue[] = [];

  handle(request: Request): PageState {
    switch (request.type) {
      case 'inspect':
        break;
      case 'set-direction':
        this.#setDirection(request.direction);
        break;
      case 'set-text':
        this.#setText(request.mode);
        break;
      case 'set-highlight':
        this.#highlight = request.enabled;
        break;
      case 'reset':
        this.#setDirection(this.#sourceDirection);
        this.#setText('original');
        this.#highlight = false;
        break;
      case 'focus-issue': {
        // Uses the list the popup is showing, so it has to run before a new audit.
        const elements = this.#issues[request.index]?.elements ?? [];
        const state = this.#inspect();
        elements[0]?.scrollIntoView({ block: 'center', inline: 'nearest' });
        this.#highlighter.show(elements);
        return state;
      }
    }
    return this.#inspect();
  }

  #inspect(): PageState {
    this.#highlighter.clear();
    const report = audit(document, { sourceDirection: this.#sourceDirection });
    this.#issues = report.issues;
    if (this.#highlight) {
      this.#highlighter.show(this.#issues.flatMap(({ elements }) => elements));
    }
    return {
      direction: getDirection(document),
      textMode: this.#textMode,
      highlight: this.#highlight,
      issues: this.#issues.map(summarize),
      unreadableStylesheets: report.unreadableStylesheets.length,
    };
  }

  #setDirection(direction: Direction): void {
    this.#restoreDirection?.();
    this.#restoreDirection =
      direction === this.#sourceDirection ? undefined : setDirection(document, direction);
  }

  #setText(mode: TextMode): void {
    this.#restoreText?.();
    this.#restoreText = mode === 'original' ? undefined : replaceText(document, mode);
    this.#textMode = mode;
  }
}

function summarize({
  ruleId,
  message,
  elements,
  source,
  suggestion,
}: Issue): IssueSummary {
  const [first] = elements;
  return {
    ruleId,
    message,
    location: source?.selector ?? (first ? describeElement(first) : ''),
    elementCount: elements.length,
    ...(suggestion !== undefined && { suggestion }),
  };
}

function describeElement(element: Element): string {
  const id = element.id ? `#${element.id}` : '';
  const classes = [...element.classList].map((name) => `.${name}`).join('');
  return element.localName + id + classes;
}
