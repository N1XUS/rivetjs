import type { EndIndex, GraphParts, PriceParts } from "./parts.ts";
import type { SliderKeys } from "./slider-keys.ts";
import type { PriceRangeOptions } from "./types.ts";
import type { Typing } from "./typing.ts";

const TYPES = ["keydown", "input", "focusin", "focusout"];

/** What the events of the page are for. */
interface EventTargets {
  /** The handles, for keys and screen readers. */
  sliderKeys: SliderKeys;
  /** The fields with the typed prices. */
  typing: Typing;
  /** Opens both ends, after the form was reset. */
  clear: () => void;
}

/** Listens on the root, and sends each event to the slider or the field it came from. */
export function listenToPage(
  parts: PriceParts,
  { root, sliders }: GraphParts,
  options: PriceRangeOptions,
  { clear, sliderKeys, typing }: EventTargets,
) {
  const document = root.ownerDocument;
  let seen: Event | undefined;

  /** Handles an event on a native slider. */
  const onSlider = (end: EndIndex, event: Event): void => {
    if (event.type === "keydown") sliderKeys.press(end, event as KeyboardEvent);
    else if (event.type === "input") sliderKeys.slide(end);
  };

  /** Handles an event on a field with a price. */
  const onField = (end: EndIndex, event: Event): void => {
    const field = event.target as HTMLInputElement;
    if (event.type === "keydown") typing.press(end, event as KeyboardEvent);
    else if (event.type === "input") typing.input(end, field);
    else if (event.type === "focusin") typing.focus(end, field);
    else if (event.type === "focusout") typing.leave();
  };

  /** Handles an event once, also when the page hands us one that our listener gets too. */
  const handle = (event: Event): void => {
    if (event === seen) return;
    seen = event;
    if (options.isDisabled || (event.type === "keydown" && event.defaultPrevented)) return;
    const target = event.target as HTMLInputElement;
    const slider = sliders.indexOf(target);
    if (slider >= 0) return onSlider(slider as EndIndex, event);
    const field = parts.fields.indexOf(target);
    if (field >= 0) onField(field as EndIndex, event);
  };

  /** Opens both ends when the form around them was reset, after the form has done it. */
  const onReset = (event: Event): void => {
    if (parts.formInputs.some((input) => input && input.form === event.target)) setTimeout(clear);
  };

  for (const type of TYPES) root.addEventListener(type, handle);
  document.addEventListener("reset", onReset);
  return {
    handle,

    /** Takes all listeners off the page again. */
    destroy(): void {
      for (const type of TYPES) root.removeEventListener(type, handle);
      document.removeEventListener("reset", onReset);
    },
  };
}
