// A password that is shown and hidden in its field: the on-demand side of `@rivetjs/cdk/password-reveal`. It is asked for when the page is
// touched for the first time. A press that is faster than it, a first tap on a phone, waits for it for a moment, then shows the letters anyway.
import type { attachPasswordReveal, PasswordReveal } from "@rivetjs/cdk/password-reveal";

let attach: typeof attachPasswordReveal | undefined;
let asked: Promise<unknown> | undefined;
/** How long a press waits, in ms. */
const PATIENCE = 150;
/** What fields wait for. */
const waiting = new WeakMap<HTMLInputElement, boolean>();
const fields = new WeakMap<HTMLInputElement, PasswordReveal>();

export const askPasswordReveal = (): void => {
  asked ??= import("@rivetjs/cdk/password-reveal").then(
    (module) => void (attach = module.attachPasswordReveal),
    () => {},
  );
};

/** The field a button is for: the first one in the nearest element that holds both. */
function fieldOf(button: Element): HTMLInputElement | null {
  for (let place = button.parentElement; place; place = place.parentElement) {
    const input = place.querySelector<HTMLInputElement>("input:not([inert])");
    if (input) return input;
  }
  return null;
}

/** Brings the field of `button` to the state it says. */
export function showPassword(button: HTMLElement, isVisible: boolean, isAnimated: boolean): void {
  const input = fieldOf(button);
  if (!input) return;
  if (!isAnimated || attach || !asked) return change(button, input, isVisible, isAnimated);
  const isFirst = !waiting.has(input);
  waiting.set(input, isVisible);
  if (!isFirst) return;
  void Promise.race([asked, new Promise((resolve) => setTimeout(resolve, PATIENCE))]).then(() => {
    const last = waiting.get(input)!;
    waiting.delete(input);
    if (input.isConnected) change(button, input, last, isAnimated);
  });
}

function change(button: HTMLElement, input: HTMLInputElement, isVisible: boolean, isAnimated: boolean): void {
  let field = fields.get(input);
  if (!field && attach) fields.set(input, (field = attach(input, { isAnimated })));
  if (field) {
    if (isAnimated && field.isVisible !== isVisible) blink(button);
    return field.show(isVisible);
  }
  const type = isVisible ? "text" : "password";
  if (input.type === type) return;
  const { selectionStart, selectionEnd } = input;
  input.type = type;
  if (input.ownerDocument.activeElement === input) input.setSelectionRange(selectionStart, selectionEnd);
}

function blink(button: HTMLElement): void {
  const eye = button.querySelector("[data-password-eye]");
  if (!eye || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  eye.animate([{ transform: "none" }, { transform: "scaleY(.3)", offset: 0.4 }, { transform: "none" }], { duration: 240, easing: "ease-in-out" });
}
