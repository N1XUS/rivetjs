// AnimatedNumber: a formatted number whose digits roll to the next value. Spec: docs/design/specs/2026-12-23-voice-components-design.md.
// - Formatting = NumberValue's `formatNumberValue` (same props, same text). The server prints the final number.
// - Motion = `@rivetjs/cdk/text-transition` `rollNumber`: it owns the text node after the first render, so the node is bound to
//   the first value only (`first`, part of the server record: a resumed page rolls from what the server printed).
// - `data-negative` reads the live number: that read is what wakes this part of a resumed page when the value changes. Nothing
//   runs before that.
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

const SLOTS = animatedNumberVariants();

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

interface AnimatedNumberRootProps extends NumberValueFormatProps, Omit<JSX.IntrinsicElements["span"], "class" | "children" | "style" | "prefix"> {
  /** `"step"` goes straight to the next digit, `"turn"` passes the digits in between. @default "step" */
  motion?: "turn" | "step";
  /** Milliseconds before it moves, so that numbers that change together go one after the other. @default 0 */
  delay?: number;
  /** Milliseconds from one changed digit to the next, left to right. @default 0 */
  stagger?: number;
  /** Text before the number. It does not move. */
  prefix?: Content;
  /** Text after the number. It does not move. */
  suffix?: Content;
  class?: string;
}

const decimalOf = (locale: string): string =>
  cachedIntl(Intl.NumberFormat, locale, {})
    .formatToParts(0.5)
    .find((part) => part.type === "decimal")?.value ?? ".";

const AnimatedNumberRoot = (props: AnimatedNumberRootProps): JSX.Element => {
  const [local, others] = splitLive(props, ["class", "delay", "motion", "prefix", "stagger", "suffix"]);
  const [format, rest] = splitLive(others, FORMAT_KEYS);
  const locale = useLocale().locale;
  const numberOf = (): number => (typeof format.value === "function" ? format.value() : format.value);
  const first = signal(untrack(numberOf));
  const element = createRef<HTMLSpanElement>();
  /** The number on screen: it tells up from down. */
  let shown: number | undefined;
  clientEffect(
    () => {
      const text = formatNumberValue(format, locale);
      const value = numberOf();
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
    <span {...rest} class={composeSlotClassName(SLOTS.base, local.class)} data-negative={numberOf() < 0 ? "true" : undefined} data-slot="animated-number">
      {local.prefix !== undefined ? (
        <span class={SLOTS.prefix()} data-slot="animated-number-prefix">
          {local.prefix}
        </span>
      ) : null}
      <span ref={element} class={SLOTS.value()} data-slot="animated-number-value">
        {untrack(() => formatNumberValue({ ...format, value: first() }, locale))}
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
