// Focus that code moves. Safari draws a focus ring on whatever a script focuses after a tap, because a tap focuses nothing and it
// then takes the script for a keyboard. Here the last thing the person used decides.
import { isEditable } from "./touch.ts";

/** `true` after a pointer, `false` after a key. Unknown until the first one that is seen. */
const last = new WeakMap<Document, boolean>();
const watched = new WeakSet<Document>();
/** What the last pointer pressed, until a key. */
const pressed = new WeakMap<Document, HTMLElement | null>();

const controlOf = (target: EventTarget | null | undefined): HTMLElement | null =>
  target instanceof Element ? target.closest<HTMLElement>("button, a[href], input, select, textarea, summary, [tabindex]") : null;

/** Starts to remember what the person uses. Every gesture calls it when it is attached; once per document. */
export const watchInput = (document: Document): void => {
  if (watched.has(document)) return;
  watched.add(document);
  const how = { capture: true, passive: true };
  document.addEventListener(
    "pointerdown",
    (event) => {
      last.set(document, true);
      pressed.set(document, controlOf(event.target));
    },
    how,
  );
  document.addEventListener(
    "keydown",
    () => {
      last.set(document, false);
      pressed.delete(document);
    },
    how,
  );
};

/** The person is using a finger or a mouse right now, not the keyboard. */
export const usesPointer = (document: Document): boolean => {
  const known = last.get(document);
  if (known !== undefined) return known;
  // The very first use of the page: what is being handled right now, and without that the kind of device.
  const event = document.defaultView?.event;
  if (event instanceof KeyboardEvent) return false;
  if (event instanceof MouseEvent) return event.detail > 0 || event.type !== "click";
  // A press that woke a slow page is handled after its event is over. Only a key leaves a ring on what is focused.
  if (!document.activeElement?.matches(":focus-visible")) return true;
  return typeof matchMedia === "function" && matchMedia("(pointer: coarse)").matches;
};

/** What the person is on: the focused element, and in Safari, where a tap focuses nothing, what was pressed last. */
export const holderOf = (document: Document): HTMLElement | null => {
  const active = document.activeElement as HTMLElement | null;
  if (active && active !== document.body) return active;
  const held = pressed.has(document) ? pressed.get(document) : controlOf(document.defaultView?.event?.target);
  return held?.isConnected ? held : null;
};

/** Focuses without scrolling, and without a ring when the person used a finger or a mouse. A text field keeps its ring, as everywhere. */
export const moveFocus = (element: HTMLElement | null | undefined): void => {
  if (!element) return;
  watchInput(element.ownerDocument);
  const how: FocusOptions & { focusVisible?: boolean } = { preventScroll: true };
  if (usesPointer(element.ownerDocument) && !isEditable(element)) how.focusVisible = false;
  element.focus(how);
};
