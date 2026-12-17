"use client";

import * as React from "react";

/**
 * While `active`, the browser asks before the page is left: by a link, the
 * back button, a reload or closing the tab. For state that leaving destroys
 * and cannot be got back, such as an open serial connection.
 *
 * Best effort: browsers only ask once the user has interacted with the page,
 * show their own wording, and do not ask for navigation inside the same
 * document. Clean up on `pagehide` as well; never rely on the question.
 */
export function useLeaveGuard(active: boolean): void {
  React.useEffect(() => {
    if (!active) return;
    const ask = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      // Older browsers ask only when this is set to something.
      event.returnValue = "Leave this page?";
    };
    window.addEventListener("beforeunload", ask);
    return () => window.removeEventListener("beforeunload", ask);
  }, [active]);
}
