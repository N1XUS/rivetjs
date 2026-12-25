// Digits that roll to what a component renders. The component writes its text as always, in one binding; the change is seen there and the
// roll begins once the page is written, before the browser draws. So it needs no state and no effect: a page whose numbers never change
// ships nothing. Anything but plain text (elements, a component) is rendered as it is and does not roll.
import { isInView } from "@rivetjs/cdk/gestures";
import { rollNumber } from "@rivetjs/cdk/text-transition";
import type { Content } from "@rivetjs/runtime/jsx-runtime";
import { isSlot, slotText } from "@rivetjs/runtime/slot";

interface RolledText {
  /** `ref` of the element that holds the text alone. */
  on(element: Element): void;
  /** What to render in it: call it in the binding. `value` is the number behind the text, where there is one: more rolls up, less down. */
  show(content: unknown, value?: number): Content;
}

interface RolledTextOptions {
  /** Milliseconds until it rolls, for numbers that change one after the other. */
  delay?: number | ((element: Element) => number);
  /** Digits change at once. */
  isStill?: boolean;
}

const isWord = (value: unknown): boolean => typeof value === "string" || typeof value === "number";
const isNothing = (value: unknown): boolean => value === null || value === undefined || typeof value === "boolean";

/** Plain text of content, or undefined when there is more to it. */
function plainText(content: unknown): string | undefined {
  const value = slotText(content);
  if (isWord(value)) return String(value);
  if (typeof value === "function" && !isSlot(value)) return plainText((value as () => unknown)());
  if (!Array.isArray(value)) return undefined;
  let text = "";
  for (const part of value) {
    const word = isNothing(part) ? "" : plainText(part);
    if (word === undefined) return undefined;
    text += word;
  }
  return text;
}

/** `12,4 %` as well as `12.4%`; three digits behind a sign are thousands. */
const decimalOf = (text: string): string => /([.,٫])\p{Nd}{1,2}(?!\p{Nd})/u.exec(text)?.[1] ?? ".";

export function rolledText({ delay, isStill }: RolledTextOptions = {}): RolledText {
  let element: HTMLElement | undefined;
  let shown: string | undefined;
  let number: number | undefined;
  let before: { text: string; number: number | undefined } | undefined;

  const roll = (): void => {
    const { text, number: previousValue } = before!;
    before = undefined;
    const node = element && [...element.childNodes].find((child): child is Text => child.nodeType === 3 && !!(child as Text).data);
    // Changed back, or out of sight.
    if (!node || shown === undefined || text === shown || !isInView(element!)) return;
    // The page has written the new text. The roll wants to do that itself.
    node.data = text;
    rollNumber(element!, shown, {
      value: number,
      previousValue,
      decimal: decimalOf(shown),
      delay: typeof delay === "function" ? delay(element!) : delay,
      motion: "step",
    });
  };

  return {
    on(node) {
      element = node as HTMLElement;
      // A page that wakes up: what the server wrote is there.
      if (node.isConnected) shown = node.textContent || undefined;
    },
    show(content, value) {
      const rendered = isSlot(content) ? content() : content;
      const text = plainText(rendered);
      if (typeof document === "undefined") return (text ?? rendered) as Content;
      if (!isStill && text !== undefined && shown !== undefined && text !== shown && !before) {
        before = { text: shown, number };
        queueMicrotask(roll);
      }
      shown = text;
      number = value;
      return (text ?? rendered) as Content;
    },
  };
}
