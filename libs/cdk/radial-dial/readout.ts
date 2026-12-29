import { placedDigits, type PlacedDigits } from "./digits.ts";
import { dialIndex } from "./scale.ts";
import type { RadialDialOptions } from "./types.ts";

/** What says the value: the number in the middle and the range input. Either may be missing or come later. */
export function createReadout(root: HTMLElement, options: RadialDialOptions) {
  let input: HTMLInputElement | null = null;
  let number: HTMLElement | null = null;
  let digits: PlacedDigits | undefined;
  /** The value as it was last written, also when there is no slider to ask. */
  let written = options.min;

  /** Finds the number on the page and the places of its digits. */
  const readNumber = (): void => {
    const { min, max, step } = options;
    number = root.querySelector<HTMLElement>("[data-dial-number]");
    digits = number ? placedDigits(number, { min, max, step }) : undefined;
  };
  /** Finds the number and the slider, after they were drawn again. */
  const read = (): void => {
    input = root.querySelector("[data-dial-input]");
    readNumber();
  };
  read();
  if (input) written = (input as HTMLInputElement).valueAsNumber;

  return {
    read,
    /** The step the slider is on, or nothing when there is no slider. */
    typedIndex: (): number | undefined => (input ? dialIndex(input.valueAsNumber, options) : undefined),
    /** The step of the slider, or of the last value that was written. */
    index: (): number => dialIndex(input ? input.valueAsNumber : written, options),
    /** Whether an element is the form that the slider belongs to. */
    isInForm: (form: EventTarget | null): boolean => !!input?.form && form === input.form,

    /** Writes a value into the slider and the number. `isCascade`: its digits change one after the other. */
    write(value: number, isUp: boolean, isCascade: boolean): void {
      written = value;
      if (input) {
        input.value = String(value);
        input.setAttribute("aria-valuetext", (options.valueText ?? options.formatValue)(value));
      }
      if (!number?.isConnected) readNumber();
      digits?.show(options.formatValue(value), isUp, isCascade);
    },
    /** Gives the slider the focus after a mouse, so that keys work. No ring under the pointer. */
    focus(): void {
      input?.focus({ preventScroll: true, focusVisible: false } as FocusOptions);
    },
    /** Lets the number grow once, together with the wave. */
    swell(): void {
      const readout = root.querySelector("[data-dial-readout]") ?? number?.parentElement;
      readout?.animate([{ scale: 1 }, { scale: 1.14 }, { scale: 1 }], { duration: 520, easing: "ease-out" });
    },
  };
}
