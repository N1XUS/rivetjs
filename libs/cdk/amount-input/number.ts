import { reducesMotion, springValue } from "../gestures/index.tsx";
import { decimalSign, formatTyped } from "../money/index.tsx";
import { rollNumber, stopNumberRoll } from "../text-transition/index.tsx";
import type { AmountParts } from "./parts.ts";
import type { TypedAmount } from "./typed-amount.ts";
import type { AmountInputOptions } from "./types.ts";

const FIT = { stiffness: 300, damping: 28 };
const NEXT_DIGIT = 18;
const SHAKE = [0, -7, 6, -4, 3, -1, 0];

/** Draws the number and makes it smaller when it does not fit. */
export function createNumber(parts: AmountParts, amount: TypedAmount, options: AmountInputOptions) {
  let { fit } = parts;
  const scale = springValue(1, {
    precision: 0.004,
    pose: (now) => (fit ? [[fit, { transform: now === 1 ? "none" : `scale(${now})` }]] : []),
  });

  /** Rolls the digits to the typed amount, or puts them there at once. */
  const writeText = (number: HTMLElement, isAnimated: boolean): void => {
    const text = formatTyped(amount.text, options);
    const decimal = decimalSign(options.locale);
    if (isAnimated) {
      const roll = { motion: "step", align: "start", stagger: NEXT_DIGIT, decimal } as const;
      return rollNumber(number, text, { ...roll, value: amount.value });
    }
    stopNumberRoll(number);
    if (number.textContent !== text) number.textContent = text;
  };

  /** Writes the typed text into the field, unless it stands there already. */
  const writeField = (): void => {
    const { field } = parts;
    const typed = amount.text.replace(".", decimalSign(options.locale));
    if (field && field.value !== typed) field.value = typed;
  };

  /** Makes the number fit into its space, at once or with a spring. */
  const refit = (isAnimated: boolean): void => {
    ({ fit } = parts);
    if (isAnimated) scale.to(fittingScale(parts), FIT);
    else scale.set(fittingScale(parts));
  };

  return {
    refit,

    /** Shows the typed amount in the number and in the field. */
    draw(isAnimated: boolean): void {
      const { number } = parts;
      if (number) writeText(number, isAnimated);
      refit(isAnimated);
      writeField();
    },

    /** Shakes the number, so that a refused key is seen. */
    shake(): void {
      if (reducesMotion()) return;
      const frames = SHAKE.map((x) => ({ translate: `${x}px` })) as Keyframe[];
      parts.fit?.animate?.(frames, { duration: 340, easing: "ease-out" });
    },

    /** Stops the digits and the scale where they are. */
    destroy(): void {
      scale.stop();
      if (parts.number) stopNumberRoll(parts.number);
    },
  };
}

/** The scale at which the number just fits into its space, never above its own size. */
const fittingScale = ({ value, number, fit }: AmountParts): number =>
  value ? Math.min(1, value.clientWidth / (textWidth(number, fit) || 1)) : 1;

/** Measures the text at its full size. The page may be zoomed or scaled around it. */
function textWidth(number: HTMLElement | null, fit: HTMLElement | null): number {
  if (!number || !fit) return 0;
  const range = number.ownerDocument.createRange();
  range.selectNodeContents(number.firstChild ?? number);
  const seenScale = fit.getBoundingClientRect().width / (fit.offsetWidth || 1) || 1;
  return range.getBoundingClientRect().width / seenScale;
}
