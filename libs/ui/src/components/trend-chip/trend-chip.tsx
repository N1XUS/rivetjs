// Rivet addition (NOT a HeroUI port: HeroUI v3.2.6 has no trend chip). Feature set inspired by commercial UI kits' public TrendChip
// docs (direction of a change with an icon and a colour; sizes, variants, prefix / suffix, custom indicator); independent
// implementation, Rivet-authored styles.
// - `trend` up / down / neutral picks the lucide icon (`TrendingUp` / `TrendingDown` / `Minus`); the colour follows whether
//   the change is good: up = positive (success) unless `isInverted` (lower is better, e.g. churn or latency).
// - Parts: `.Prefix` / `.Suffix` (text around the value), `.Indicator` (your own icon in place of the default one: CSS
//   `:has()` hides the default icon when an indicator is present, so the root needs no child inspection).
// - Motion (docs/design/specs/2026-12-24-numbers-design.md): the arrow swings (one icon, CSS turns it over), the colour follows, digits of
//   plain text roll. Next to other parts the number is `.Value`.
// - Pure markup: no state, no script while nothing changes.
import { Icon } from "@rivetjs/kit/icon";
import { bindRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { Minus, TrendingUp } from "lucide";

import type { TrendChipVariants } from "../../../styles/src/components/trend-chip/index.ts";
import { trendChipVariants } from "../../../styles/src/components/trend-chip/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import { rolledText } from "../../utils/rolled-text.ts";

type TrendDirection = "up" | "down" | "neutral";

interface TrendChipProps extends Omit<JSX.IntrinsicElements["span"], "class">, Omit<TrendChipVariants, "tone"> {
  /** Direction of the change. @default "neutral" */
  trend?: TrendDirection;
  /** Lower is better: `down` reads as positive (green), `up` as negative. */
  isInverted?: boolean;
  /** Hide the icon. */
  hideIcon?: boolean;
  /**
   * The arrow swings and digits roll to a new value. Read once at mount.
   * @default true
   */
  isAnimated?: boolean;
  class?: string;
}

const toneOf = (trend: TrendDirection, inverted: boolean): NonNullable<TrendChipVariants["tone"]> =>
  trend === "neutral" ? "neutral" : (trend === "up") !== inverted ? "positive" : "negative";

/** In a `Kpi` the chip follows the number. `kpi.css` lets the arrow wait as long. */
const AFTER_NUMBER = 60;
const delayOf = (element: Element): number => (element.closest("[data-slot=kpi-trend]") ? AFTER_NUMBER : 0);

const TrendChipRoot = (props: TrendChipProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "trend", "isInverted", "hideIcon", "isAnimated", "size", "variant"]);
  // Live: a figure that changes may turn around.
  const trend = (): TrendDirection => local.trend ?? "neutral";
  const slots = () => trendChipVariants({ size: local.size, tone: toneOf(trend(), local.isInverted === true), variant: local.variant });
  const isStill = local.isAnimated === false;
  const value = rolledText({ delay: delayOf, isStill });
  return (
    <span class={slots().base({ class: local.class })} data-slot="trend-chip" data-trend={trend()} data-animated={isStill ? "false" : undefined} {...rest}>
      {local.hideIcon ? null : <Icon icon={trend() === "neutral" ? Minus : TrendingUp} size={14} class={slots().icon()} />}
      <span class={slots().value()} ref={value.on}>
        {value.show(local.children)}
      </span>
    </span>
  );
};

/** One slots object for the parts (their element classes do not depend on the variants). */
const SLOTS = trendChipVariants();

interface TrendChipPartProps extends Omit<JSX.IntrinsicElements["span"], "class"> {
  children?: Content;
  class?: string;
}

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

interface TrendChipValueProps extends TrendChipPartProps {
  /**
   * Digits roll to a new value. Read once at mount.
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

/** Text before the value (a sign, a currency). */
const TrendChipPrefix = part("prefix", "trend-chip-prefix");
/** Text after the value ("vs last week"). */
const TrendChipSuffix = part("suffix", "trend-chip-suffix");
/** Your own direction icon; the default icon hides while one is present. */
const TrendChipIndicator = (props: TrendChipPartProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  return (
    <span class={composeSlotClassName(SLOTS.indicator, local.class)} data-slot="trend-chip-indicator" aria-hidden="true" {...rest}>
      {local.children}
    </span>
  );
};

export { TrendChipRoot, TrendChipValue, TrendChipPrefix, TrendChipSuffix, TrendChipIndicator };
export type { TrendChipProps, TrendChipPartProps, TrendChipValueProps, TrendDirection };
