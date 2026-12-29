import { isFocusVisible } from "../interactions/focus-visible.tsx";
import { currentOrigin } from "./flight-origin.ts";
import type { LightboxState } from "./state.ts";

/** Remembers what opened the lightbox, so that focus and small picture are right when it closes. Call it before the focus goes in. */
export function createOpener(overlay: HTMLElement, state: LightboxState) {
  // Safari focuses no button that a finger or a mouse pressed: then the page has it.
  const { activeElement, body } = overlay.ownerDocument;
  const opener = activeElement === body ? null : activeElement;
  const first = opener && currentOrigin(state);
  const isFromPicture = !!opener && !!first && (opener.contains(first) || first.contains(opener));
  /** A button without the picture opened it ("View all"): the focus goes back there, not to a small picture. */
  const isFromElsewhere = !!opener && !isFromPicture;

  return {
    /** Shows the small picture of the current slide and focuses it, if one of them opened the lightbox. */
    comeBack(isClosing: () => boolean): void {
      const origin = currentOrigin(state);
      if (!origin) return;
      origin.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "instant" });
      const holder = origin.closest<HTMLElement>("button, a[href], [tabindex]");
      if (!holder || isFromElsewhere) return;
      // After the dialog has let go of it, before it is sent where it came from.
      queueMicrotask(() => {
        const { ownerDocument: page } = holder;
        if (!isClosing() || page.activeElement !== page.body) return;
        holder.focus({ preventScroll: true, focusVisible: isFocusVisible() } as FocusOptions);
      });
    },
  };
}
