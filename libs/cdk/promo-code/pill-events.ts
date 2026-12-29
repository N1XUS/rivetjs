import type { PromoParts } from "./parts.ts";

const TYPES = ["focusin", "focusout", "input", "keydown", "click"];
/** Focus that leaves may still land on a button of the pill. */
const LEAVE_DELAY = 120;

/** What the events of the pill can cause. */
interface PillActions {
  /** Makes a code of what was typed or pasted. */
  normalize(text: string): string;
  /** Tells whether a code can be typed right now. */
  isEditing(): boolean;
  /** Opens the closed pill for typing. */
  open(): void;
  /** Closes the pill and forgets what was typed. */
  close(): void;
  /** Asks about the code in the field. */
  apply(): void;
  /** Takes the accepted code away again. */
  remove(): void;
  /** Called after typing, when an old reason no longer fits. */
  onEdit(): void;
}

/** Turns clicks, focus, typing and keys on the pill into actions. */
export function createPillEvents(root: HTMLElement, parts: PromoParts, actions: PillActions) {
  let last: Event | undefined;
  let staysClosed = false;

  /** Finds out which part was pressed and runs its action. */
  const onClick = (target: Element): void => {
    if (parts.applyButton?.contains(target)) actions.apply();
    else if (parts.removeButton?.contains(target)) actions.remove();
    else if (target === parts.input) actions.open();
  };

  /** Closes an empty field when somebody goes on to something else. */
  const onFocusOut = (): void => {
    setTimeout(() => {
      const isLeft = !parts.pill?.contains(root.ownerDocument.activeElement);
      if (actions.isEditing() && !parts.input?.value && isLeft) actions.close();
    }, LEAVE_DELAY);
  };

  /** Turns the text into a code and keeps the caret in its place. */
  const onInput = (input: HTMLInputElement, event: InputEvent): void => {
    if (event.isComposing) return;
    const code = actions.normalize(input.value);
    if (code !== input.value) {
      const caret = actions.normalize(input.value.slice(0, input.selectionStart ?? undefined)).length;
      input.value = code;
      input.setSelectionRange(caret, caret);
    }
    actions.open();
    actions.onEdit();
  };

  /** Asks on Enter and closes on Escape. */
  const onKeyDown = (event: KeyboardEvent): void => {
    if (event.isComposing) return;
    if (event.key === "Enter") {
      // Never sends the form around it.
      event.preventDefault();
      if (actions.isEditing()) actions.apply();
      else actions.open();
    } else if (event.key === "Escape" && actions.isEditing()) {
      event.preventDefault();
      event.stopPropagation();
      actions.close();
    }
  };

  /** Sends an event of the pill to its handler, once, unless the app prevented it. */
  const handle = (event: Event): void => {
    if (event === last) return;
    last = event;
    const target = event.target as Element;
    if (!parts.pill?.contains(target) || event.defaultPrevented) return;
    if (event.type === "click") return onClick(target);
    if (event.type === "focusout") return onFocusOut();

    const { input } = parts;
    if (!input || target !== input) return;
    if (event.type === "input") onInput(input, event as InputEvent);
    else if (event.type === "keydown") onKeyDown(event as KeyboardEvent);
    else if (!staysClosed) actions.open();
  };

  return {
    handle,
    /** Starts listening on the root for all events of the pill. */
    listen: () => TYPES.forEach((type) => root.addEventListener(type, handle)),
    /** Stops listening to the events of the pill. */
    destroy: () => TYPES.forEach((type) => root.removeEventListener(type, handle)),

    /** Moves the focus from code without opening the pill by that. */
    withoutOpening(move: () => void): void {
      staysClosed = true;
      move();
      staysClosed = false;
    },
  };
}
