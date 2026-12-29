import { useLocale } from "@rivetjs/cdk/i18n";
import { cachedIntl } from "@rivetjs/cdk/i18n/intl-cache";
import { rollNumber, stopNumberRoll } from "@rivetjs/cdk/text-transition";
import { onCleanup, signal, untrack } from "@rivetjs/reactivity";
import { clientEffect, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { animatedNumberVariants } from "../../../styles/src/components/animated-number/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import { formatNumberValue } from "../number-value/number-value.tsx";
import type { NumberValueFormatProps } from "../number-value/number-value.tsx";

/** The classes of all parts, made once. */
const SLOTS = animatedNumberVariants();

/** The props that say how the number is written. All others go to the `span`. */
const FORMAT_KEYS = [
  "value",
  "style",
  "currency",
  "unit",
  "notation",
  "signDisplay",
  "minimumFractionDigits",
  "maximumFractionDigits",
  "locale",
  "formatOptions",
] as const;

/** Props of a number whose digits roll when it changes. */
interface AnimatedNumberRootProps
  extends
    NumberValueFormatProps,
    Omit<JSX.IntrinsicElements["span"], "class" | "children" | "style" | "prefix"> {
  /**
   * How a digit changes: `"step"` goes straight to the next one, `"turn"` passes the digits in between.
   * @default "step"
   */
  motion?: "turn" | "step";
  /** Milliseconds before it moves, so that numbers that change together go one after the other. @default 0 */
  delay?: number;
  /** Milliseconds from one changed digit to the next, left to right. @default 0 */
  stagger?: number;
  /**
   * Your own text of the value, e.g. a duration "1 h 20 min": only the digits that change roll, up or down with the value. It
   * wins over the format props. Give the same text on the server and in the browser.
   */
  formatText?: (value: number, locale: string) => string;
  /** Text before the number, smaller and quieter than it. It does not move. */
  prefix?: Content;
  /** Text after the number, smaller and quieter than it. It does not move. */
  suffix?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** The sign between whole and fraction in this language, such as the comma in "0,5". */
const decimalOf = (locale: string): string =>
  cachedIntl(Intl.NumberFormat, locale, {})
    .formatToParts(0.5)
    .find((part) => part.type === "decimal")?.value ?? ".";

/** A number whose digits roll to the next value, up when it grows and down when it gets smaller. */
const AnimatedNumberRoot = (props: AnimatedNumberRootProps): JSX.Element => {
  const [local, others] = splitLive(props, [
    "class",
    "delay",
    "formatText",
    "motion",
    "prefix",
    "stagger",
    "suffix",
  ]);
  const [format, rest] = splitLive(others, FORMAT_KEYS);
  const locale = useLocale().locale;
  /** The number as it is now, also when it is live. */
  const numberOf = (): number => (typeof format.value === "function" ? format.value() : format.value);
  /** The number as people read it, by `formatText` or by the format props. */
  const textOf = (value: number): string =>
    local.formatText
      ? local.formatText(value, format.locale ?? locale)
      : formatNumberValue({ ...format, value }, locale);
  const first = signal(untrack(numberOf));
  const element = createRef<HTMLSpanElement>();
  /** The number on screen: it tells up from down. */
  let shown: number | undefined;
  clientEffect(
    () => {
      const value = numberOf();
      const text = local.formatText ? textOf(value) : formatNumberValue(format, locale);
      const node = element();
      if (!node) return;
      untrack(() =>
        rollNumber(node, text, {
          value,
          previousValue: shown ?? first(),
          decimal: decimalOf(format.locale ?? locale),
          motion: local.motion ?? "step",
          delay: local.delay,
          stagger: local.stagger,
        }),
      );
      shown = value;
    },
    { when: "interaction" },
  );
  onCleanup(() => {
    const node = untrack(element);
    if (node) stopNumberRoll(node);
  });
  return (
    <span
      {...rest}
      class={composeSlotClassName(SLOTS.base, local.class)}
      data-negative={numberOf() < 0 ? "true" : undefined}
      data-slot="animated-number"
    >
      {local.prefix !== undefined ? (
        <span class={SLOTS.prefix()} data-slot="animated-number-prefix">
          {local.prefix}
        </span>
      ) : null}
      <span ref={element} class={SLOTS.value()} data-slot="animated-number-value">
        {untrack(() => textOf(first()))}
      </span>
      {local.suffix !== undefined ? (
        <span class={SLOTS.suffix()} data-slot="animated-number-suffix">
          {local.suffix}
        </span>
      ) : null}
    </span>
  );
};

export { AnimatedNumberRoot };
export type { AnimatedNumberRootProps };
