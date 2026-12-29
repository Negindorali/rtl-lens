import { Inspector } from './inspector.js';
import type { PageState, Request } from './messages.js';

declare global {
  var rtlLensInspector: Inspector | undefined;
}

// The popup injects this file each time it opens. Keep the first instance, because
// it knows how to undo the changes already made to the page.
if (!globalThis.rtlLensInspector) {
  const inspector = new Inspector();
  globalThis.rtlLensInspector = inspector;

  chrome.runtime.onMessage.addListener(
    (request: Request, _sender, sendResponse: (state: PageState) => void) => {
      sendResponse(inspector.handle(request));
    },
  );
}
