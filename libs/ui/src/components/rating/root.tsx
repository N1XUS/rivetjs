import { visuallyHidden } from "@rivetjs/cdk/a11y";
import type { Gesture } from "@rivetjs/cdk/gestures";
import { createId } from "@rivetjs/cdk/id";
import { controllable, setControlledValue } from "@rivetjs/cdk/interactions";
import { Icon } from "@rivetjs/kit/icon";
import type { IconNode } from "@rivetjs/kit/icon";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { Star } from "lucide";

import { ratingVariants } from "../../../styles/src/components/rating/index.ts";
import type { RatingVariants } from "../../../styles/src/components/rating/index.ts";
import { splitLive } from "../../utils/live.tsx";
import { playStars } from "./rating-motion.ts";
import { slideStars } from "./slide.ts";
import type { RatingProps } from "./types.ts";

/** Size of the icons in px, for each size of the rating. */
const ICON_SIZES = { sm: 16, md: 20, lg: 28 };

const SLOTS: Record<string, ReturnType<typeof ratingVariants>> = {};
/** Keeps the classes of each size, so that they are put together once. */
const slotsFor = (size: RatingVariants["size"] = "md", isReadOnly = false) =>
  (SLOTS[`${size}|${isReadOnly}`] ??= ratingVariants({ size, isReadOnly }));

/** Stars that show a value, or radios behind stars that let people pick one. */
export const RatingRoot = (props: RatingProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "class",
    "size",
    "value",
    "defaultValue",
    "onChange",
    "maxValue",
    "isReadOnly",
    "isDisabled",
    "isAnimated",
    "name",
    "showValue",
    "icon",
    "renderItem",
    "aria-label",
  ]);
  const isReadOnly = local.isReadOnly === true;
  const max = local.maxValue ?? 5;
  const stars = Array.from({ length: max }, (_, i) => i + 1);
  const isDisabled = local.isDisabled === true;
  const size = local.size ?? "md";
  const slots = slotsFor(size, isReadOnly);
  const baseClass = slots.base({ class: local.class });
  const itemClass = slots.item();
  const starClass = slots.star();
  const windowClass = slots.window();
  const fillClass = slots.fill();
  const valueClass = slots.value();
  const iconSize = ICON_SIZES[size];
  const showValue = local.showValue === true;
  const isAnimated = local.isAnimated !== false;
  const animatedMark = isAnimated ? undefined : "false";
  const disabledMark = isDisabled ? "true" : undefined;
  const label = local["aria-label"];
  const renderItem = local.renderItem;

  /** Finds the icon of one star: yours for all, yours for this one, or a star. */
  const iconOf = (star: number): IconNode => {
    const icon = local.icon ?? Star;
    return typeof icon === "function" ? icon(star) : icon;
  };
  /** Draws one star: your content, or an empty icon with a filled one in a window over it. */
  const layers = (star: number, value: () => number): Content =>
    renderItem ? (
      renderItem({
        value: star,
        isActive: value() >= star,
        isPartial: percentOf(value(), star) > 0 && percentOf(value(), star) < 100,
        partialPercent: percentOf(value(), star),
      })
    ) : (
      <>
        <Icon icon={iconOf(star)} size={iconSize} class={starClass} />
        <span class={windowClass} data-slot="rating-window">
          <Icon icon={iconOf(star)} size={iconSize} class={fillClass} />
        </span>
      </>
    );

  if (isReadOnly) {
    /** Reads the value as given: a display holds no state, so nobody is warned about a missing `onChange`. */
    const shown = (): number => {
      const { value } = local;
      return (typeof value === "function" ? value() : value) ?? local.defaultValue ?? 0;
    };
    return (
      <div
        class={baseClass}
        data-slot="rating"
        role="img"
        aria-label={label ?? `${toTenths(shown())} out of ${max}`}
        data-animated={animatedMark}
        data-disabled={disabledMark}
        {...rest}
      >
        {stars.map((star) => (
          <span
            class={itemClass}
            data-slot="rating-item"
            style={{ "--rating-fill": `${percentOf(shown(), star)}%` }}
          >
            {layers(star, shown)}
          </span>
        ))}
        {showValue ? (
          <span class={valueClass} data-slot="rating-value">
            {toTenths(shown()).toFixed(1)}
          </span>
        ) : null}
      </div>
    );
  }

  const state = controllable(local.value, local.defaultValue ?? 0, local.onChange);
  const name = local.name ?? createId();
  let slide: Gesture | undefined;
  /** Reads which star is picked, 0 for none. */
  const picked = (): number => Math.round(state.value());
  /** Takes the star that was picked, by a press, a key or the end of a slide. */
  const handleChange = (event: Event): void => {
    const input = event.target as HTMLInputElement;
    if (input.type !== "radio" || !input.checked) return;
    const root = event.currentTarget as HTMLElement;
    // After a slide the stars are there already.
    if (isAnimated && !root.hasAttribute("data-dragging")) playStars(root, picked(), Number(input.value));
    setControlledValue(state, Number(input.value));
  };
  /** Starts to watch for a slide, from the first press on. */
  const handlePointerDown = (event: PointerEvent): void => {
    if (isDisabled) return;
    slide ??= slideStars(event.currentTarget as HTMLElement, picked);
    slide.press(event);
  };
  return (
    <div
      class={baseClass}
      data-slot="rating"
      role="radiogroup"
      aria-label={label ?? "Rating"}
      aria-disabled={disabledMark}
      data-animated={animatedMark}
      data-disabled={disabledMark}
      onChange={handleChange}
      onPointerDown={handlePointerDown}
      {...rest}
    >
      {stars.map((star) => (
        <label class={itemClass} data-slot="rating-item">
          <input
            type="radio"
            name={name}
            value={String(star)}
            checked={picked() === star}
            disabled={isDisabled}
            aria-label={`${star} ${star === 1 ? "star" : "stars"}`}
            style={visuallyHidden}
          />
          {layers(star, picked)}
        </label>
      ))}
      {showValue ? (
        <span class={valueClass} data-slot="rating-value">
          {toTenths(state.value()).toFixed(1)}
        </span>
      ) : null}
    </div>
  );
};

/** Works out how far a star is filled at a value, in percent with one decimal. */
const percentOf = (value: number, star: number): number =>
  Math.round(Math.max(0, Math.min(1, value - (star - 1))) * 1000) / 10;

/** Rounds a value to one decimal, as it is said and written. */
const toTenths = (value: number): number => Math.round(value * 10) / 10;
