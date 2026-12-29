import type { Direction, RuleId } from 'rtl-lens';
import type { IssueSummary, PageState, Request, TextMode } from './messages.js';

const RULES: readonly { id: RuleId; label: string }[] = [
  { id: 'horizontal-overflow', label: 'ruleOverflow' },
  { id: 'clipped-text', label: 'ruleClipped' },
  { id: 'physical-css', label: 'rulePhysical' },
];

const t = (key: string, ...substitutions: string[]): string =>
  chrome.i18n.getMessage(key, substitutions);

const controls = getElement('controls', HTMLFormElement);
const results = getElement('results', HTMLElement);
const status = getElement('status', HTMLElement);
const resetButton = getElement('reset', HTMLButtonElement);

void start();

async function start(): Promise<void> {
  localize();
  try {
    const tabId = await injectInspector();
    const send = async (request: Request): Promise<void> => {
      try {
        render(await chrome.tabs.sendMessage<Request, PageState>(tabId, request), send);
      } catch {
        // The tab was closed or navigated away while the popup was open.
        showUnavailable();
      }
    };
    bindControls(send);
    await send({ type: 'inspect' });
  } catch {
    // Browser pages and the Chrome Web Store do not allow extensions.
    showUnavailable();
  }
}

type Send = (request: Request) => Promise<void>;

async function injectInspector(): Promise<number> {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tab?.id === undefined) throw new Error('There is no active tab');
  await chrome.scripting.executeScript({
    target: { tabId: tab.id },
    files: ['content.js'],
  });
  return tab.id;
}

function bindControls(send: Send): void {
  controls.addEventListener('change', ({ target }) => {
    if (!(target instanceof HTMLInputElement)) return;
    switch (target.name) {
      case 'direction':
        return void send({
          type: 'set-direction',
          direction: target.value as Direction,
        });
      case 'text':
        return void send({ type: 'set-text', mode: target.value as TextMode });
      case 'highlight':
        return void send({ type: 'set-highlight', enabled: target.checked });
    }
  });
  resetButton.addEventListener('click', () => void send({ type: 'reset' }));
}

function render(state: PageState, send: Send): void {
  setRadio('direction', state.direction);
  setRadio('text', state.textMode);
  const highlight = controls.elements.namedItem('highlight');
  if (highlight instanceof HTMLInputElement) highlight.checked = state.highlight;

  const indexed = state.issues.map((issue, index) => ({ issue, index }));
  results.replaceChildren(
    ...RULES.flatMap(({ id, label }) => {
      const matches = indexed.filter(({ issue }) => issue.ruleId === id);
      if (matches.length === 0) return [];

      const heading = document.createElement('h2');
      heading.textContent = `${t(label)} (${matches.length})`;
      const list = document.createElement('ul');
      list.append(...matches.map(({ issue, index }) => issueItem(issue, index, send)));
      return [heading, list];
    }),
  );

  showStatus(
    [
      state.issues.length === 0 && t('noIssues'),
      state.unreadableStylesheets > 0 &&
        t('unreadable', String(state.unreadableStylesheets)),
    ]
      .filter(Boolean)
      .join(' '),
  );
}

function issueItem(issue: IssueSummary, index: number, send: Send): HTMLLIElement {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'issue';
  button.title = issue.message;
  button.append(
    textElement('code', issue.location),
    textElement('small', issue.suggestion ? `→ ${issue.suggestion}` : issue.message),
    textElement('small', t('elementCount', String(issue.elementCount)), 'auto'),
  );
  button.addEventListener('click', () => void send({ type: 'focus-issue', index }));

  const item = document.createElement('li');
  item.append(button);
  return item;
}

/** Code and rule messages are always LTR, whatever the popup's language is. */
function textElement(tag: 'code' | 'small', text: string, dir = 'ltr'): HTMLElement {
  const element = document.createElement(tag);
  element.dir = dir;
  element.textContent = text;
  return element;
}

function localize(): void {
  document.documentElement.lang = chrome.i18n.getUILanguage();
  document.documentElement.dir = t('@@bidi_dir');
  for (const element of document.querySelectorAll<HTMLElement>('[data-i18n]')) {
    element.textContent = t(element.dataset['i18n'] ?? '');
  }
}

function setRadio(name: string, value: string): void {
  const group = controls.elements.namedItem(name);
  if (group instanceof RadioNodeList) group.value = value;
}

function showUnavailable(): void {
  controls.hidden = true;
  results.replaceChildren();
  showStatus(t('unavailable'));
}

function showStatus(message: string): void {
  status.textContent = message;
  status.hidden = message === '';
}

function getElement<T extends HTMLElement>(id: string, type: new () => T): T {
  const element = document.getElementById(id);
  if (!(element instanceof type)) throw new Error(`Missing #${id}`);
  return element;
}
