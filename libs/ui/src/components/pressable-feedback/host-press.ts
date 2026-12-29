import type { PressEvent } from "@rivetjs/cdk/interactions/press";

import type { RipplePress } from "./ripple-press.ts";

/** Every way in which an element can say that it is disabled. */
const DISABLED = ":disabled,[aria-disabled=true],[data-disabled=true]";

/**
 * Tells a ripple that stands without a root about the presses of the element around it. Returns how to stop,
 * and stops by itself once the ripple has left that element.
 */
export function followHostPress(ripple: HTMLElement, layer: RipplePress): (() => void) | undefined {
  const host = ripple.parentElement;
  if (!host) return undefined;
  const stopper = new AbortController();
  /** What the host is pressed with now: `"mouse"`, `"touch"`, `"pen"` or `"keyboard"`. */
  let pressedWith: string | undefined;
  /** The element that got the key which is down. */
  let keyTarget: EventTarget | null = null;

  /**
   * On the document and in the capture phase, for the first press of a page: it is played again for listeners
   * that came later, and on the way up a handler of the cdk may have stopped it.
   */
  const listen = (type: string, listener: (event: Event) => void): void =>
    host.ownerDocument.addEventListener(type, listener, { signal: stopper.signal, capture: true });

  /** Whether the ripple still stands in the host. If not, all of this ends. */
  const isStillInHost = (): boolean => {
    if (ripple.isConnected && ripple.parentElement === host) return true;
    stopper.abort();
    return false;
  };

  /** Starts a press at a point of the host. Says `false` when the host cannot be pressed now. */
  const startPress = (pointerType: string, x = 0, y = 0): boolean => {
    if (pressedWith || !isStillInHost() || host.matches(DISABLED)) return false;
    pressedWith = pointerType;
    layer.start(pressOf(host, pointerType, x, y));
    return true;
  };

  /** Ends the press that is going on, if there is one. */
  const endPress = (): void => {
    if (pressedWith && isStillInHost()) layer.end(pressOf(host, pressedWith, 0, 0));
    pressedWith = undefined;
  };

  listen("pointerdown", (event) => {
    const { button, clientX, clientY, pointerType, target } = event as PointerEvent;
    if (button || !host.contains(target as Node)) return;
    const box = host.getBoundingClientRect();
    startPress(pointerType, clientX - box.left, clientY - box.top);
  });
  for (const type of ["pointerup", "pointercancel"])
    listen(type, () => {
      if (pressedWith !== "keyboard") endPress();
    });
  listen("keydown", (event) => {
    const { key, repeat, target } = event as KeyboardEvent;
    if (repeat || !isPressKey(host, target, key) || !startPress("keyboard")) return;
    keyTarget = target;
    if (key === "Enter") endPress();
  });
  // On a page that has just loaded the keyup can be lost. The click that the space bar makes is not.
  for (const type of ["keyup", "focusout", "click"])
    listen(type, (event) => {
      if (event.target === keyTarget && pressedWith === "keyboard") endPress();
    });
  return () => stopper.abort();
}

/** The press in the form that a root gives to its layers, with the point relative to the host. */
const pressOf = (host: Element, pointerType: string, x: number, y: number): PressEvent =>
  ({ pointerType, target: host, x, y }) as unknown as PressEvent;

/**
 * Whether a key presses the host. Space and Enter do when the host has the focus. In a card that can be chosen
 * the hidden checkbox or radio has it, and there only the space bar counts.
 */
function isPressKey(host: Element, target: EventTarget | null, key: string): boolean {
  if (target === host) return key === " " || key === "Enter";
  const input = target as HTMLInputElement | null;
  if (key !== " " || input?.localName !== "input" || input.disabled) return false;
  return (input.type === "checkbox" || input.type === "radio") && host.contains(input);
}
