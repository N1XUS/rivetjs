import type { IconNode } from "@rivetjs/kit/icon";
import type { Signal } from "@rivetjs/reactivity";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import type { RatingVariants } from "../../../styles/src/components/rating/index.ts";

/** What an app passes to `Rating`, to show a value or to let people pick one. */
export interface RatingProps
  extends
    Omit<JSX.IntrinsicElements["div"], "children" | "class" | "onChange">,
    Omit<RatingVariants, "isReadOnly"> {
  /** Current value (0…`maxValue`; fractions render partially filled stars when read-only). Value, accessor or two-way Signal. */
  value?: number | Signal<number> | (() => number);
  /** The value to start with when the component holds it. @default 0 */
  defaultValue?: number;
  /** Called with the picked star (1…`maxValue`). */
  onChange?: (value: number) => void;
  /** How many stars there are to pick from. @default 5 */
  maxValue?: number;
  /** Display only (`role="img"`), no radios. */
  isReadOnly?: boolean;
  /** Keeps people from picking a star, and dims all of them. */
  isDisabled?: boolean;
  /**
   * Stars fill one after the other and hop, an average fills to its new value. Read once at mount.
   * @default true
   */
  isAnimated?: boolean;
  /** Radio group name (form submission). Default: a generated id. */
  name?: string;
  /** Renders the value (one decimal) after the stars. */
  showValue?: boolean;
  /** The lucide icon of every star, or one per star value (1…`maxValue`). @default Star */
  icon?: IconNode | ((value: number) => IconNode);
  /** Custom content of one star (replaces the icon layers; style it from `isActive` / `partialPercent`). */
  renderItem?: (item: RatingItemRenderProps) => Content;
  /** Accessible name of the group / image. Read-only default: "<value> out of <max>". Interactive default: "Rating". */
  "aria-label"?: string;
  /** Added to our classes on the root, and wins over them. */
  class?: string;
}

/** One star as it stands now, for `renderItem` to draw. */
export interface RatingItemRenderProps {
  /** The value this star stands for (1…`maxValue`). */
  value: number;
  /** The rating is at or above this star. */
  isActive: boolean;
  /** Read-only fractional value: this star is partly filled. */
  isPartial: boolean;
  /** How far this star is filled, 0…100. */
  partialPercent: number;
}
