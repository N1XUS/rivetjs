import { Icon } from "@rivetjs/kit/icon";
import { bindRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { Minus, TrendingUp } from "lucide";

import type { TrendChipVariants } from "../../../styles/src/components/trend-chip/index.ts";
import { trendChipVariants } from "../../../styles/src/components/trend-chip/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import { rolledText } from "../../utils/rolled-text.ts";

/** Which way a figure went, or that it stayed as it was. */
type TrendDirection = "up" | "down" | "neutral";

/** Props of the chip: the way of the change and how it looks. */
interface TrendChipProps
  extends Omit<JSX.IntrinsicElements["span"], "class">, Omit<TrendChipVariants, "tone"> {
  /** Way of the change, which turns the arrow and sets the color. @default "neutral" */
  trend?: TrendDirection;
  /** Lower is better: `down` reads as positive (green), `up` as negative. */
  isInverted?: boolean;
  /** Leaves the arrow out, so that only the value stands there. */
  hideIcon?: boolean;
  /**
   * The arrow swings and digits roll to a new value. Read once, when the chip is made.
   * @default true
   */
  isAnimated?: boolean;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Picks the color: good news for a rise, bad news for a fall, or the other way round. */
const toneOf = (trend: TrendDirection, isInverted: boolean): NonNullable<TrendChipVariants["tone"]> => {
  if (trend === "neutral") return "neutral";
  const isRise = trend === "up";
  return isRise === isInverted ? "negative" : "positive";
};

/** Milliseconds that a chip in a `Kpi` waits for the number. `kpi.css` lets the arrow wait as long. */
const AFTER_NUMBER = 60;
/** How long the digits wait: only in a `Kpi`, where the number goes first. */
const delayOf = (element: Element): number => (element.closest("[data-slot=kpi-trend]") ? AFTER_NUMBER : 0);

/** A small chip that says how a figure changed: an arrow, a color and the value. */
const TrendChipRoot = (props: TrendChipProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "children",
    "class",
    "trend",
    "isInverted",
    "hideIcon",
    "isAnimated",
    "size",
    "variant",
  ]);
  /** The way of the change, `neutral` when nothing is given. A figure that changes may turn around. */
  const trend = (): TrendDirection => local.trend ?? "neutral";
  /** The classes of all parts for the current look and direction. */
  const slots = () =>
    trendChipVariants({
      size: local.size,
      tone: toneOf(trend(), local.isInverted === true),
      variant: local.variant,
    });
  const isStill = local.isAnimated === false;
  const value = rolledText({ delay: delayOf, isStill });
  return (
    <span
      class={slots().base({ class: local.class })}
      data-slot="trend-chip"
      data-trend={trend()}
      data-animated={isStill ? "false" : undefined}
      {...rest}
    >
      {local.hideIcon ? null : (
        <Icon icon={trend() === "neutral" ? Minus : TrendingUp} size={14} class={slots().icon()} />
      )}
      <span class={slots().value()} ref={value.on}>
        {value.show(local.children)}
      </span>
    </span>
  );
};

/** The classes of the parts, which are the same for every look of the chip. */
const SLOTS = trendChipVariants();

/** Props of a plain part: the attributes of a `span`. */
interface TrendChipPartProps extends Omit<JSX.IntrinsicElements["span"], "class"> {
  /** What stands in the part, a text or an icon. */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Makes a plain part: a `span` with the class of its slot and your attributes. */
const part =
  (slot: "prefix" | "suffix" | "indicator", dataSlot: string) =>
  (props: TrendChipPartProps): JSX.Element => {
    const [local, rest] = splitLive(props, ["children", "class"]);
    return (
      <span class={composeSlotClassName(SLOTS[slot], local.class)} data-slot={dataSlot} {...rest}>
        {local.children}
      </span>
    );
  };

/** Props of the number beside a prefix or suffix. */
interface TrendChipValueProps extends TrendChipPartProps {
  /**
   * Digits roll to a new value. Read once, when the chip is made.
   * @default true
   */
  isAnimated?: boolean;
}

/** The number of a chip that also has a prefix or a suffix, so that its digits roll. */
const TrendChipValue = (props: TrendChipValueProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "isAnimated", "ref"]);
  const value = rolledText({ delay: delayOf, isStill: local.isAnimated === false });
  return (
    <span
      class={composeSlotClassName(SLOTS.value, local.class)}
      data-slot="trend-chip-value"
      {...rest}
      ref={(element) => (value.on(element), bindRef(element, local.ref as never))}
    >
      {value.show(local.children)}
    </span>
  );
};

/** Text before the value, such as a sign or a currency. */
const TrendChipPrefix = part("prefix", "trend-chip-prefix");
/** Text after the value, such as "vs last week". */
const TrendChipSuffix = part("suffix", "trend-chip-suffix");
/** An icon of yours in place of the arrow, which CSS hides while this one is there. */
const TrendChipIndicator = (props: TrendChipPartProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  return (
    <span
      class={composeSlotClassName(SLOTS.indicator, local.class)}
      data-slot="trend-chip-indicator"
      aria-hidden="true"
      {...rest}
    >
      {local.children}
    </span>
  );
};

export { TrendChipRoot, TrendChipValue, TrendChipPrefix, TrendChipSuffix, TrendChipIndicator };
export type { TrendChipProps, TrendChipPartProps, TrendChipValueProps, TrendDirection };
